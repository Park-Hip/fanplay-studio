/**
 * Gameplay checks for Diều Giấy (Paper Kite).
 * Issue #89: the playable skeleton. Issue #90: wind-chime gaps and scoring.
 * Every check is deterministic: `game.advance(ms)` drives Phaser time, no wall-clock waits.
 */
import { expect, test, type GameDriver } from "@fanplay/playables-e2e";

interface PaperKiteState {
  phase: "menu" | "playing" | "over";
  score: number;
  bestScore: number;
  /** Vertical position as a fraction of the screen height: 0 is the top edge, 1 the bottom. */
  kiteY: number;
  /** Vertical velocity in screen heights per second: negative rises, positive falls. */
  kiteVy: number;
  /** Next unscored gap centre as a fraction of the screen width, or -1 when none. */
  nextGapX: number;
  /** Next unscored gap centre as a fraction of the screen height, or -1 when none. */
  nextGapY: number;
  /** Gap height in CSS pixels. */
  gapSize: number;
  /** Cord centre fraction at which a gap scores (trailing edge clears the kite's left edge). */
  scoreLineX: number;
  /** Cord width in CSS pixels. */
  cordSize: number;
}

const state = (game: GameDriver) => game.gameState<PaperKiteState>();

/** Keeps the kite hovering near mid-screen while time advances, so a fall never ends the round. */
async function hoverStep(game: GameDriver, ms: number): Promise<void> {
  const current = await state(game);
  if (current.kiteVy > 0 && current.kiteY >= 0.4) await game.tapCenter();
  await game.advance(ms);
}

test("shows the menu", async ({ game }) => {
  await game.open();
  const result = await state(game);
  expect(result.phase).toBe("menu");
  expect(result.bestScore).toBe(0);
  expect(result.score).toBe(0);
  await game.evidence("first-screen");
});

test("scores a gap", async ({ game }) => {
  await game.open({ hooks: { game: { seed: 1, gapSize: 180 } } });
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  expect((await state(game)).score).toBe(0);

  const start = await state(game);
  expect(start.gapSize).toBe(180);
  expect(start.nextGapX).toBeGreaterThan(0);
  // Scoring happens once the cord's centre has drifted to the scoring line.
  expect(start.scoreLineX).toBeGreaterThan(0);
  expect(start.scoreLineX).toBeLessThan(start.nextGapX);

  // Cords drift right-to-left: the next gap moves toward the scoring line as time advances.
  await game.advance(200);
  expect((await state(game)).nextGapX).toBeLessThan(start.nextGapX);

  // Step finely until the first gap scores, remembering the frame just before it.
  let lastBefore: PaperKiteState = await state(game);
  for (let i = 0; i < 200 && (await state(game)).score === 0; i += 1) {
    lastBefore = await state(game);
    await hoverStep(game, 50);
    expect((await state(game)).phase).toBe("playing");
  }
  const scored = await state(game);
  expect(scored.score).toBeGreaterThanOrEqual(1);

  // The frame before scoring: the cord had not yet cleared the kite, yet nothing was awarded.
  expect(lastBefore.score).toBe(0);
  expect(lastBefore.nextGapX).toBeGreaterThan(lastBefore.scoreLineX);
  // Scoring only happened once the cord's centre reached (or passed) the scoring line.
  expect(scored.score).toBeGreaterThan(0);
  // A fresh gap is queued ahead of the kite for the next point.
  expect(scored.nextGapX).toBeGreaterThan(scored.scoreLineX);
  await game.evidence("scored-gap");
});

test("flaps and falls", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");

  // No input: gravity pulls the kite down (screen-relative Y grows).
  const beforeFall = await state(game);
  await game.advance(300);
  const falling = await state(game);
  expect(falling.kiteY).toBeGreaterThan(beforeFall.kiteY);
  expect(falling.kiteVy).toBeGreaterThan(0);

  // One tap: an upward burst, then it sinks again.
  await game.tapCenter();
  const afterFlap = await state(game);
  expect(afterFlap.kiteVy).toBeLessThan(0);
  await game.advance(200);
  const climbed = await state(game);
  expect(climbed.kiteY).toBeLessThan(afterFlap.kiteY);
});

test("dies on the bottom edge when the kite shape touches it", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");

  // Let the kite fall until the drawn shape reaches the bottom, not just its centre.
  await game.advance(4000);
  const over = await state(game);
  expect(over.phase).toBe("over");
  // Collision fires on the shape, so the centre is still short of the edge.
  expect(over.kiteY).toBeGreaterThan(0.85);
  expect(over.kiteY).toBeLessThan(1);
  await game.evidence("round-over");
});

test("dies on the top edge and replays", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");

  // Repeated taps keep the kite climbing until the shape touches the top edge.
  for (let i = 0; i < 12 && (await state(game)).phase === "playing"; i += 1) {
    await game.tapCenter();
    await game.advance(120);
  }
  const over = await state(game);
  expect(over.phase).toBe("over");
  expect(over.kiteY).toBeLessThan(0.1);
  expect(over.kiteY).toBeGreaterThan(0);

  // A late tap does nothing until the short replay delay has passed.
  await game.advance(500);
  await game.tapCenter();
  const replayed = await state(game);
  expect(replayed.phase).toBe("playing");
  expect(replayed.score).toBe(0);
  expect(replayed.kiteY).toBeCloseTo(0.45, 2);
});

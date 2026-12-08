/**
 * Gameplay checks for Diều Giấy (Paper Kite), issue #89: the playable skeleton.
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
}

const state = (game: GameDriver) => game.gameState<PaperKiteState>();

test("shows the menu", async ({ game }) => {
  await game.open();
  const result = await state(game);
  expect(result.phase).toBe("menu");
  expect(result.bestScore).toBe(0);
  expect(result.score).toBe(0);
  await game.evidence("first-screen");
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
  expect(over.score).toBe(0);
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

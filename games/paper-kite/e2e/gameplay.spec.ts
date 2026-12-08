/**
 * Gameplay checks for Diều Giấy (Paper Kite).
 * Issue #89: the playable skeleton. Issue #90: wind-chime gaps and scoring.
 * Issue #91: cord collision, the speed ramp and round length.
 * Every check is deterministic: `game.advance(ms)` drives Phaser time, no wall-clock waits.
 */
import { expect, test, type GameDriver } from "@fanplay/playables-e2e";
import { cordGeometry, kiteHitsCord } from "../src/collide.ts";
import { RULES } from "../src/theme.ts";

interface PaperKiteState {
  phase: "menu" | "playing" | "over";
  score: number;
  bestScore: number;
  /** Score of the round that just ended, or 0 before any round has finished. */
  lastScore: number;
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
  /** Drawn kite extents as fractions of the screen height, measured from the centre. */
  kiteTopFraction: number;
  kiteBottomFraction: number;
  /** Gap height as a fraction of the screen height. */
  gapFraction: number;
  /** Safe band inside a pair, smaller than the gap because the chime beads intrude. */
  gapFreeFraction: number;
  /** Drift speed in CSS pixels per second at the current score. */
  scrollSpeedCss: number;
  /** Kite centre and half width as fractions of the screen width; cord half width likewise. */
  kiteXFraction: number;
  kiteHalfWidthFraction: number;
  cordHalfFraction: number;
  /** What ended the last round: a cord, the top edge or the bottom edge. */
  endedBy: "cord" | "top" | "bottom" | null;
}

const state = (game: GameDriver) => game.gameState<PaperKiteState>();

/** The whole drawn kite sits inside the gap's safe band centred on `nextGapY`. */
function fitsInGap(s: PaperKiteState): boolean {
  const halfBand = s.gapFreeFraction / 2;
  return (
    s.kiteY - s.kiteTopFraction >= s.nextGapY - halfBand &&
    s.kiteY + s.kiteBottomFraction <= s.nextGapY + halfBand
  );
}

/** Taps to hold the kite in the next gap's safe band while the cords drift past. */
async function flyThroughGaps(
  game: GameDriver,
  gaps: number,
  decide: (s: PaperKiteState) => boolean = (s) => s.kiteY > s.nextGapY,
): Promise<number> {
  let elapsed = 0;
  for (;;) {
    const s = await state(game);
    if (s.score >= gaps || s.phase !== "playing") return elapsed;
    if (decide(s)) await game.tapCenter();
    // Step coarse while far from the gap and fine once inside the band, to save round-trips.
    const inside = Math.abs(s.kiteY - s.nextGapY) < s.gapFreeFraction * 0.5;
    const step = inside ? 96 : 320;
    await game.advance(step);
    elapsed += step;
    if (elapsed > 40_000) return elapsed;
  }
}

/**
 * A representative player for the round-length check: aims for each gap's safe-band centre, but
 * reacts on a fixed 320 ms beat. That fixed human reaction is what the speed ramp eventually
 * outruns, so a normal round ends by itself. The window measured is simulated game time, so CI
 * load never skews it.
 */
async function playRound(game: GameDriver): Promise<number> {
  const reactionSeconds = 0.32;
  let elapsed = 0;
  for (;;) {
    const s = await state(game);
    if (s.phase !== "playing" || elapsed > 40_000) return elapsed;
    // Band centre for the kite's own centre, so the whole shape (tail included) stays inside.
    const centre = s.nextGapY + (s.kiteTopFraction - s.kiteBottomFraction) / 2;
    if (s.kiteY + s.kiteVy * reactionSeconds > centre) await game.tapCenter();
    await game.advance(320);
    elapsed += 320;
  }
}

test("shows the menu", async ({ game }) => {
  await game.open();
  const result = await state(game);
  expect(result.phase).toBe("menu");
  expect(result.bestScore).toBe(0);
  expect(result.score).toBe(0);
  await game.evidence("first-screen");
});

test("shows the menu in Vietnamese", async ({ game }) => {
  // Issue #92 criterion 1: every UI string has an EN and a VI form, chosen from the SDK language.
  await game.open({ sdk: { language: "vi-VN" } });
  const result = await state(game);
  expect(result.phase).toBe("menu");
  expect((await game.state()).language).toBe("vi");
  expect(result.bestScore).toBe(0);
  await game.evidence("first-screen-vi");
});

test("restores progress", async ({ game }) => {
  // Issue #92 criterion 5: a new record raises the best, persists through a versioned save, is
  // sent with sendScore, and survives reopening. A lower score must not lower the record.
  await game.open({ hooks: { game: { seed: 1, gapSize: 420 } } });
  await game.tapCenter();
  await flyThroughGaps(game, 2);
  // End the round by letting the kite fall; the round's score becomes the record.
  await game.advance(4000);
  const over = await state(game);
  expect(over.phase).toBe("over");
  expect(over.lastScore).toBeGreaterThanOrEqual(2);
  expect(over.bestScore).toBe(over.lastScore);
  await game.evidence("new-best");

  // The round's score is reported to YouTube.
  const calls = await game.calls();
  expect(calls.find((call) => call.type === "sendScore")?.args).toEqual([
    { value: over.lastScore },
  ]);
  // The score was written through the versioned save envelope.
  const saved = await game.savedData();
  expect(saved).toContain('"v":1');
  expect(saved).toContain(`"bestScore":${over.lastScore}`);

  // Reopening the game keeps the record on the menu.
  await game.open({ sdk: { savedData: saved } });
  expect((await state(game)).phase).toBe("menu");
  expect((await state(game)).bestScore).toBe(over.lastScore);
  await game.evidence("restored-best");
});

test("scores a gap", async ({ game }) => {
  // A wide gap via the BRIEF's `gapSize` hook (CSS pixels) so the whole kite can fly through it.
  await game.open({ hooks: { game: { seed: 1, gapSize: 420 } } });
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  expect((await state(game)).score).toBe(0);

  const start = await state(game);
  expect(start.gapSize).toBe(420);
  expect(start.nextGapX).toBeGreaterThan(0);
  // Scoring happens once the cord's centre has drifted to the scoring line.
  expect(start.scoreLineX).toBeGreaterThan(0);
  expect(start.scoreLineX).toBeLessThan(start.nextGapX);

  // Fly the kite through the gap: steer it to the gap centre while the cord crosses its column,
  // and confirm the whole drawn shape sits inside the gap at the moment of the crossing.
  let sawCrossingInGap = false;
  let crossingCaptured = false;
  let lastBefore: PaperKiteState = start;
  let stepped = 0;
  while (stepped < 500 && (await state(game)).score === 0) {
    const s = await state(game);
    expect(s.phase, "the kite must not crash while flying through the gap").toBe("playing");
    lastBefore = s;
    // The cord's column is crossing the kite's column right now.
    if (Math.abs(s.nextGapX - s.kiteXFraction) <= s.cordHalfFraction) {
      const fits = fitsInGap(s);
      expect(
        fits,
        `whole kite must be inside the gap while crossing (kiteY=${s.kiteY.toFixed(3)}, gapY=${s.nextGapY.toFixed(3)}, gap=${s.gapFraction.toFixed(3)})`,
      ).toBe(true);
      sawCrossingInGap = true;
      if (!crossingCaptured) {
        crossingCaptured = true;
        await game.evidence("in-gap");
      }
    }
    // Steer toward the gap centre while the cord crosses the kite's column.
    if (s.kiteY > s.nextGapY) await game.tapCenter();
    await game.advance(32);
    stepped += 1;
  }
  const scored = await state(game);

  // The test actually steered the kite through the gap, not just past mid-screen.
  expect(sawCrossingInGap, "the cord must have crossed the kite while inside the gap").toBe(true);
  // Nothing was credited before the whole shape cleared the cord.
  expect(lastBefore.score).toBe(0);
  expect(lastBefore.nextGapX).toBeGreaterThan(lastBefore.scoreLineX);
  // The gap scored exactly once after clearing.
  expect(scored.score).toBe(1);
  // A fresh gap is queued ahead of the kite for the next point.
  expect(scored.nextGapX).toBeGreaterThan(scored.scoreLineX);
  await game.evidence("scored-gap");
});

test("collides with the cording as drawn, not its bounding box", async ({ game }) => {
  // Issue #91 review: the previous hit test used a bead-radius-wide box along the whole cord, so
  // the corners beside a round bead reported a hit where nothing is drawn. These are deterministic
  // geometry checks on the same functions the game runs, reproducing the reviewer's case.
  const cord = cordGeometry(0.5, 0.5, 200, 200, 0.5, 10);
  // Cord body spans x = 95..105; upper cord ends at y = 50, lower cord starts at y = 150; each bead
  // radius is 9 px, centred on those two tips.
  expect(cord.rectTop).toBe(50);
  expect(cord.rectBottom).toBe(150);
  const kite = (cx: number, cy: number) => ({
    cx,
    cy,
    halfWidth: 0.1,
    halfHeight: 0.1,
    bottomExtent: 0.2,
  });

  // The reviewer's repro: a kite entirely outside the body and at least 11 px from the bead centre.
  expect(kiteHitsCord(kite(108, 158), cord), "a kite beside the bead must not register a hit").toBe(
    false,
  );
  // Beside the lower bead, well clear of both the body and the circle.
  expect(kiteHitsCord(kite(115, 148), cord)).toBe(false);
  // Truly touching the cord body.
  expect(kiteHitsCord(kite(100, 170), cord)).toBe(true);
  // Truly overlapping the lower bead.
  expect(kiteHitsCord(kite(100, 145), cord)).toBe(true);
  // Truly touching the upper cord body.
  expect(kiteHitsCord(kite(100, 40), cord)).toBe(true);
  // Truly overlapping the upper bead.
  expect(kiteHitsCord(kite(100, 55), cord)).toBe(true);
  // The gap right between the beads is safe.
  expect(kiteHitsCord(kite(100, 120), cord)).toBe(false);
  await game.open();
  expect((await state(game)).phase).toBe("menu");
});

test("dies on obstacle and edge", async ({ game }) => {
  // Issue #91: touching a cord ends the round; so does the bottom edge. A normal gap, no help.
  await game.open({ hooks: { game: { seed: 1 } } });
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");

  // Hold the kite high, above the first gap, so the upper cord catches it as the pair drifts in.
  for (let stepped = 0; stepped < 100; stepped += 1) {
    const s = await state(game);
    if (s.phase !== "playing") break;
    if (s.kiteY > 0.18) await game.tapCenter();
    await game.advance(64);
  }
  const hitCord = await state(game);
  expect(hitCord.phase).toBe("over");
  expect(hitCord.endedBy).toBe("cord");
  expect(hitCord.score).toBe(0);
  await game.evidence("cord-hit");

  // Replay, then let the kite fall: its drawn shape touching the bottom edge also ends the round.
  await game.advance(500);
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  await game.advance(4000);
  const fell = await state(game);
  expect(fell.phase).toBe("over");
  expect(fell.endedBy).toBe("bottom");
});

test("speeds up", async ({ game }) => {
  // Issue #91: the drift speed climbs with each point, at the default base speed.
  await game.open({ hooks: { game: { seed: 1, gapSize: 600 } } });
  await game.tapCenter();
  const start = await state(game);
  expect(start.score).toBe(0);
  expect(start.scrollSpeedCss).toBeCloseTo(RULES.startSpeedCss, 0);

  await flyThroughGaps(game, 3);
  const faster = await state(game);
  expect(faster.phase, "the kite must survive the ramp to read the higher speed").toBe("playing");
  expect(faster.score).toBe(3);
  expect(faster.scrollSpeedCss).toBeGreaterThan(start.scrollSpeedCss);
  // Each point adds a fixed fraction of the base speed: the same ratio whatever the base.
  expect(faster.scrollSpeedCss / start.scrollSpeedCss).toBeCloseTo(1 + 3 * RULES.speedPerPoint, 1);
  await game.evidence("speed-up");
});

test("ends a round in under thirty seconds", async ({ game }) => {
  // Issue #91: a normal round — default speed and default gap, no test overrides — ends under 30 s.
  // Autopilot holds each gap centre; how long the round survives is the number under test.
  await game.open({ hooks: { game: { seed: 1 } } });
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");

  // Prove the defaults are in play: the speed is the base and the gap is the aspect-safe default.
  const start = await state(game);
  expect(start.scrollSpeedCss).toBeCloseTo(RULES.startSpeedCss, 0);
  const shape = start.kiteTopFraction + start.kiteBottomFraction;
  expect(start.gapFraction).toBeCloseTo(Math.max(RULES.gapMinFraction, shape) + RULES.gapMargin, 2);
  // And the safe band genuinely clears the whole drawn shape, so a good player can survive it.
  expect(start.gapFreeFraction).toBeGreaterThan(shape);

  const elapsed = await playRound(game);
  const over = await state(game);
  // The measured window is simulated game time, so CI load does not skew it.
  expect(elapsed, "a normal round must end within 30 seconds of play").toBeLessThan(30_000);
  expect(over.phase).toBe("over");
  // The round really did run: the representative player banked a gap before the ramp beat it.
  expect(over.score).toBeGreaterThanOrEqual(1);
  expect(over.endedBy).toBe("cord");
  await game.evidence("round-length");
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

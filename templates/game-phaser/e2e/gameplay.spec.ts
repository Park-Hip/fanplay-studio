/**
 * Gameplay checks for this game. Rewrite these when the gameplay changes: they are the
 * acceptance criteria from BRIEF.md, expressed as tests. Keep them deterministic.
 */
import { expect, test, type GameDriver } from "./fixtures.ts";

interface StarCatcherState {
  phase: "menu" | "playing" | "over";
  score: number;
  bestScore: number;
  timeLeftMs: number;
  targets: { x: number; y: number }[];
}

const phase = async (game: GameDriver) => (await game.gameState<StarCatcherState>()).phase;

/**
 * Taps live targets, then lets the round run out. Stops tapping well before the end: a tap that
 * lands after the round is over would start the next round.
 */
async function playRound(game: GameDriver): Promise<number> {
  let taps = 0;
  await game.tapCenter();
  await expect.poll(() => phase(game)).toBe("playing");
  for (;;) {
    const state = await game.gameState<StarCatcherState>();
    if (state.phase !== "playing" || state.timeLeftMs < 1500) break;
    const [target] = state.targets;
    if (target) {
      await game.tap(target.x, target.y);
      taps += 1;
    }
  }
  await expect.poll(() => phase(game)).toBe("over");
  return taps;
}

test("shows the menu with the best score", async ({ game }) => {
  await game.open();
  const state = await game.gameState<StarCatcherState>();
  expect(state.phase).toBe("menu");
  expect(state.bestScore).toBe(0);
});

test("plays a round, reports the score and saves the best score", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 5 } });
  expect(await playRound(game)).toBeGreaterThan(0);
  await game.evidence("round-over");

  const { score } = await game.gameState<StarCatcherState>();
  expect(score).toBeGreaterThan(0);
  const firstOf = async (type: string) => {
    await expect.poll(async () => (await game.calls()).some((c) => c.type === type)).toBe(true);
    return (await game.calls()).find((c) => c.type === type)?.args;
  };
  expect(await firstOf("sendScore")).toEqual([{ value: score }]);
  expect(await firstOf("saveData")).toEqual([
    JSON.stringify({ v: 1, d: { bestScore: score, roundsPlayed: 1 } }),
  ]);
});

test("restores progress saved by an earlier session", async ({ game }) => {
  const saved = JSON.stringify({ v: 1, d: { bestScore: 42, roundsPlayed: 3 } });
  await game.open({ sdk: { savedData: saved } });
  expect((await game.gameState<StarCatcherState>()).bestScore).toBe(42);
});

test("freezes the round timer while paused", async ({ game, page }) => {
  await game.open({ hooks: { roundSeconds: 30 } });
  await game.tapCenter();
  await expect.poll(() => phase(game)).toBe("playing");
  await game.sdk("pause");
  const frozen = (await game.gameState<StarCatcherState>()).timeLeftMs;
  await page.waitForTimeout(500);
  expect((await game.gameState<StarCatcherState>()).timeLeftMs).toBe(frozen);
  await game.sdk("resume");
  await expect
    .poll(async () => (await game.gameState<StarCatcherState>()).timeLeftMs)
    .toBeLessThan(frozen);
});

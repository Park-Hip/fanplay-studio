import { expect, test, type GameDriver } from "./fixtures.ts";

interface TapDotState {
  phase: "menu" | "playing" | "over";
  score: number;
  bestScore: number;
  timeLeftMs: number;
  targetLifetimeMs: number;
  targets: { x: number; y: number }[];
}

const state = (game: GameDriver) => game.gameState<TapDotState>();

async function hitTarget(game: GameDriver): Promise<void> {
  await expect
    .poll(
      async () => {
        const target = (await state(game)).targets[0];
        if (target) await game.tap(target.x, target.y);
        return (await state(game)).score;
      },
      { timeout: 12_000 },
    )
    .toBe(1);
}

test("scores a hit", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 30 } });
  await game.tapCenter();
  await expect.poll(async () => (await state(game)).phase).toBe("playing");

  await game.tap(1, 1);
  expect((await state(game)).score).toBe(0);
  await hitTarget(game);
});

test("plays a round", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 5 } });
  await game.tapCenter();
  await expect.poll(async () => (await state(game)).phase).toBe("playing");
  await hitTarget(game);
  await expect.poll(async () => (await state(game)).phase, { timeout: 30_000 }).toBe("over");
  await game.evidence("round-over");

  const result = await state(game);
  expect(result.score).toBe(1);
  const calls = await game.calls();
  expect(calls.find((call) => call.type === "sendScore")?.args).toEqual([{ value: result.score }]);
  expect(calls.find((call) => call.type === "saveData")?.args).toEqual([
    JSON.stringify({ v: 1, d: { bestScore: 1, roundsPlayed: 1 } }),
  ]);
  await expect
    .poll(async () => {
      await game.tapCenter();
      return (await state(game)).phase;
    })
    .toBe("playing");
});

test("speeds up over the round", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 6 } });
  await game.tapCenter();
  await expect.poll(async () => (await state(game)).phase).toBe("playing");
  const initialLifetime = (await state(game)).targetLifetimeMs;
  await expect
    .poll(async () => (await state(game)).targetLifetimeMs, { timeout: 25_000 })
    .toBeLessThan(initialLifetime);
});

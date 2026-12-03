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

test("shows the menu", async ({ game }) => {
  await game.open();
  const result = await state(game);
  expect(result.phase).toBe("menu");
  expect(result.bestScore).toBe(0);
  await game.evidence("first-screen");
});

test("shows the menu in Vietnamese", async ({ game }) => {
  await game.open({ sdk: { language: "vi-VN" } });
  const result = await state(game);
  expect(result.phase).toBe("menu");
  expect((await game.state()).language).toBe("vi");
  await game.evidence("first-screen-vi");
});

test("plays a round", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 2 } });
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
});

test("replays after a round ends", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 2 } });
  await game.tapCenter();
  await expect.poll(async () => (await state(game)).phase).toBe("playing");
  await expect.poll(async () => (await state(game)).phase, { timeout: 30_000 }).toBe("over");
  await expect
    .poll(async () => {
      await game.tapCenter();
      return (await state(game)).phase;
    })
    .toBe("playing");
});

test("restores progress saved by an earlier session", async ({ game }) => {
  const saved = JSON.stringify({ v: 1, d: { bestScore: 42, roundsPlayed: 3 } });
  await game.open({ sdk: { savedData: saved } });
  expect((await state(game)).bestScore).toBe(42);
});

test("freezes the round timer while paused", async ({ game, page }) => {
  await game.open({ hooks: { roundSeconds: 30 } });
  await game.tapCenter();
  await expect.poll(async () => (await state(game)).phase).toBe("playing");
  await game.sdk("pause");
  const frozen = (await state(game)).timeLeftMs;
  await page.waitForTimeout(500);
  expect((await state(game)).timeLeftMs).toBe(frozen);
  await game.sdk("resume");
  await expect.poll(async () => (await state(game)).timeLeftMs).toBeLessThan(frozen);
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

import { expect, test, type GameDriver } from "./fixtures.ts";

interface TapDotHooks {
  targetLifetimeMs?: number;
}

interface TapDotState {
  phase: "menu" | "playing" | "over";
  score: number;
  bestScore: number;
  timeLeftMs: number;
  targetLifetimeMs: number;
  targets: { x: number; y: number; scale: number }[];
}

const state = (game: GameDriver) => game.gameState<TapDotState>();

async function hitTarget(game: GameDriver): Promise<void> {
  const target = (await state(game)).targets[0];
  if (!target) throw new Error("Expected an active target");
  await game.tap(target.x, target.y);
  expect((await state(game)).score).toBe(1);
}

test("scores a hit", async ({ game }) => {
  await game.open<TapDotHooks>({ hooks: { roundSeconds: 30, game: { targetLifetimeMs: 2_000 } } });
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");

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
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  await hitTarget(game);
  await game.advance((await state(game)).timeLeftMs);
  expect((await state(game)).phase).toBe("over");
  await game.evidence("round-over");

  const result = await state(game);
  expect(result.score).toBe(1);
  const calls = await game.calls();
  expect(calls.find((call) => call.type === "sendScore")?.args).toEqual([{ value: result.score }]);
  expect(calls.find((call) => call.type === "saveData")?.args).toEqual([
    JSON.stringify({ v: 2, d: { bestScore: 1 } }),
  ]);
});

test("replays after a round ends", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  await game.advance((await state(game)).timeLeftMs);
  expect((await state(game)).phase).toBe("over");

  await game.advance(700);
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
});

test("restores progress saved by an earlier session", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  await hitTarget(game);
  await game.advance((await state(game)).timeLeftMs);
  expect((await state(game)).phase).toBe("over");
  await expect
    .poll(() =>
      game.calls().then((calls) => calls.filter((call) => call.type === "saveData").length),
    )
    .toBe(1);

  const saved = await game.savedData();
  await game.open({ sdk: { savedData: saved } });
  expect((await state(game)).phase).toBe("menu");
  expect((await state(game)).bestScore).toBe(1);

  const legacy = JSON.stringify({ v: 1, d: { bestScore: 42, roundsPlayed: 3 } });
  await game.open({ sdk: { savedData: legacy } });
  expect((await state(game)).phase).toBe("menu");
  expect((await state(game)).bestScore).toBe(42);
});

test("freezes the round timer", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  await game.sdk("pause");
  const beforePause = await state(game);
  const targetBeforePause = beforePause.targets[0];
  if (!targetBeforePause) throw new Error("Expected an active target before pause");
  await game.advance(500);
  const duringPause = await state(game);
  expect(duringPause.timeLeftMs).toBe(beforePause.timeLeftMs);
  expect(duringPause.targets[0]).toEqual(targetBeforePause);
  await game.evidence("round-paused");
  await game.sdk("resume");
  await game.advance(100);
  const afterResume = await state(game);
  expect(afterResume.timeLeftMs).toBeLessThan(beforePause.timeLeftMs);
  const targetAfterResume = afterResume.targets[0];
  expect(targetAfterResume).toBeDefined();
  expect(
    targetAfterResume !== undefined &&
      (targetAfterResume.x !== targetBeforePause.x ||
        targetAfterResume.y !== targetBeforePause.y ||
        targetAfterResume.scale !== targetBeforePause.scale),
  ).toBe(true);
});

test("speeds up over the round", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  expect((await state(game)).phase).toBe("playing");
  const initialLifetime = (await state(game)).targetLifetimeMs;
  await game.advance(15_000);
  expect((await state(game)).targetLifetimeMs).toBeLessThan(initialLifetime);
});

test.skip('policy test violation', () => {});

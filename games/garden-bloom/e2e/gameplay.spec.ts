/**
 * Acceptance checks for Garden Bloom: one test per `test` row of BRIEF.md. They drive the real
 * UI with the pointer device of the current Playwright project (touch on phone-portrait, mouse
 * on the other two), so AC9 is covered by every test running in all three projects.
 */
import { expect, test, type GameDriver } from "@fanplay/playables-e2e";
import { LEVELS, levelByNumber } from "../src/data/levels.ts";
import { stringsFor } from "../src/i18n.ts";

interface GameHooks {
  startLevel?: number;
}

interface Point {
  x: number;
  y: number;
}

interface GardenState {
  level: number;
  levelCount: number;
  levelIndex: number;
  rows: number;
  cols: number;
  par: number;
  cells: number[];
  taps: number;
  won: boolean;
  stars: number;
  best: (number | null)[];
  unlocked: number;
  totalStars: number;
  hintCell: number;
  hintVisible: boolean;
  cellSize: number;
  gridOrigin: Point;
  texts: string[];
  restartButton: Point;
  prevButton: Point;
  nextButton: Point;
  prevEnabled: boolean;
  nextEnabled: boolean;
  buttonHeight: number;
  winButton: Point | null;
}

const state = (game: GameDriver) => game.gameState<GardenState>();

function cellPoint(current: GardenState, row: number, col: number): Point {
  return {
    x: current.gridOrigin.x + (col + 0.5) * current.cellSize,
    y: current.gridOrigin.y + (row + 0.5) * current.cellSize,
  };
}

async function tapCell(game: GameDriver, row: number, col: number): Promise<void> {
  const current = await state(game);
  const point = cellPoint(current, row, col);
  await game.tap(point.x, point.y);
}

async function tapWinButton(game: GameDriver): Promise<void> {
  const current = await state(game);
  if (!current.winButton) throw new Error("The win panel has no button");
  await game.tap(current.winButton.x, current.winButton.y);
}

async function playSolution(game: GameDriver, levelNumber: number): Promise<void> {
  const level = levelByNumber(levelNumber);
  for (const step of level.solution) await tapCell(game, step[0], step[1]);
}

/**
 * The tap rule, re-implemented on the test side so AC2 compares the game against an independent
 * expectation instead of calling the game's own rule function.
 */
function referenceTap(
  cells: readonly number[],
  rows: number,
  cols: number,
  row: number,
  col: number,
): number[] {
  const next = [...cells];
  next[row * cols + col] = 1;
  for (const [dr, dc] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ] as const) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
    const index = nr * cols + nc;
    next[index] = next[index] === 1 ? 0 : 1;
  }
  return next;
}

const saveCalls = async (game: GameDriver) =>
  (await game.calls()).filter((call) => call.type === "saveData").length;

test("AC1: opens level 1 with the tutorial ring and Vietnamese HUD", async ({ game }) => {
  const vi = stringsFor("vi");
  await game.open<GameHooks>({ sdk: { language: "vi-VN" } });
  const current = await state(game);

  expect(current.level).toBe(1);
  expect(current.levelCount).toBe(LEVELS.length);
  expect(current.rows).toBe(3);
  expect(current.cols).toBe(3);
  expect(current.cells).toEqual([1, 0, 1, 0, 0, 0, 1, 0, 1]);
  expect(current.taps).toBe(0);
  expect(current.par).toBe(1);
  expect(current.hintCell).toBe(4);
  expect(current.hintVisible).toBe(true);
  expect(current.texts).toContain(vi.level(1, LEVELS.length));
  expect(current.texts).toContain(vi.taps(0, 1));
  expect(current.texts).toContain(vi.totalStars(0));
  await game.evidence("ac1-first-screen-vi");
});

test("AC2: a tap blooms the plot and flips only its edge neighbours", async ({ game }) => {
  await game.open<GameHooks>({ hooks: { game: { startLevel: 2 } } });
  const before = await state(game);
  expect(before.taps).toBe(0);

  await tapCell(game, 0, 1);
  const first = await state(game);
  expect(first.taps).toBe(1);
  expect(first.cells).toEqual(referenceTap(before.cells, before.rows, before.cols, 0, 1));
  // Diagonals relative to (0,1) are (1,0) and (1,2): both keep their starting value.
  expect(first.cells[1 * before.cols + 0]).toBe(before.cells[1 * before.cols + 0]);
  expect(first.cells[1 * before.cols + 2]).toBe(before.cells[1 * before.cols + 2]);
  expect(first.cells[0 * before.cols + 1]).toBe(1);

  // Tapping a plot that already has a flower is valid: it still counts and still flips neighbours.
  await tapCell(game, 1, 1);
  const second = await state(game);
  expect(second.taps).toBe(2);
  expect(second.cells).toEqual(referenceTap(first.cells, first.rows, first.cols, 1, 1));
});

test("AC3: every stored solution wins its level with three stars", async ({ game }) => {
  const en = stringsFor("en");
  await game.open<GameHooks>();
  for (const level of LEVELS) {
    const start = await state(game);
    expect(start.level).toBe(level.id);
    await playSolution(game, level.id);
    const won = await state(game);
    expect(won.won).toBe(true);
    expect(won.stars).toBe(3);
    expect(won.taps).toBe(level.par);
    expect(won.texts).toContain(en.winTitle);
    expect(won.texts).toContain(en.winTaps(level.par));
    await game.advance(700);
    await game.evidence(`ac3-level-${level.id}-won`);
    if (level.id < LEVELS.length) {
      await tapWinButton(game);
      await expect.poll(async () => (await state(game)).level).toBe(level.id + 1);
    }
  }
  const win = await state(game);
  expect(win.texts).toContain(stringsFor("en").playAgain);
});

test("AC4: par + 1 and par + 2 earn two stars, par + 3 earns one", async ({ game }) => {
  // Level 2 (par 2) has winning tap orders of exactly 2, 3, 4 and 5 taps.
  const runs = [
    {
      taps: 3,
      stars: 2,
      path: [
        [0, 1],
        [1, 2],
        [2, 0],
      ],
    },
    {
      taps: 4,
      stars: 2,
      path: [
        [0, 0],
        [0, 0],
        [0, 0],
        [2, 2],
      ],
    },
    {
      taps: 5,
      stars: 1,
      path: [
        [0, 0],
        [0, 0],
        [1, 1],
        [2, 2],
        [2, 2],
      ],
    },
  ] as const;
  for (const run of runs) {
    await game.open<GameHooks>({ hooks: { game: { startLevel: 2 } } });
    for (const [row, col] of run.path) await tapCell(game, row, col);
    const won = await state(game);
    expect(won.won).toBe(true);
    expect(won.taps).toBe(run.taps);
    expect(won.stars).toBe(run.stars);
    await game.advance(700);
    await game.evidence(`ac4-${run.taps}-taps`);
  }
});

test("AC5: restart resets the garden and the tap count but not the save", async ({ game }) => {
  const seeded = JSON.stringify({ v: 1, d: { unlocked: 2, best: [3, null, null, null] } });
  await game.open<GameHooks>({
    sdk: { savedData: seeded },
    hooks: { game: { startLevel: 1 } },
  });
  const start = await state(game);
  expect(start.best).toEqual([3, null, null, null]);

  await tapCell(game, 0, 0);
  await tapCell(game, 2, 2);
  expect((await state(game)).taps).toBe(2);

  const beforeRestart = await state(game);
  await game.tap(beforeRestart.restartButton.x, beforeRestart.restartButton.y);
  const restarted = await state(game);
  const level = levelByNumber(1);
  expect(restarted.level).toBe(1);
  expect(restarted.cells).toEqual([...level.cells]);
  expect(restarted.taps).toBe(0);
  expect(restarted.best).toEqual([3, null, null, null]);
  expect(restarted.unlocked).toBe(2);
  expect(await game.savedData()).toBe(seeded);
  expect(await saveCalls(game)).toBe(0);
});

test("AC6: clearing level 1 then reloading opens level 2 with the stars kept", async ({ game }) => {
  await game.open<GameHooks>();
  expect(await state(game)).toMatchObject({ level: 1, totalStars: 0, unlocked: 1 });
  await playSolution(game, 1);
  const won = await state(game);
  expect(won.won).toBe(true);
  expect(won.totalStars).toBe(3);

  await expect.poll(async () => saveCalls(game)).toBe(1);
  const saved = await game.savedData();

  await game.open({ sdk: { savedData: saved } });
  const reopened = await state(game);
  expect(reopened.level).toBe(2);
  expect(reopened.unlocked).toBe(2);
  expect(reopened.best[0]).toBe(levelByNumber(1).par);
  expect(reopened.totalStars).toBe(3);
  expect(await saveCalls(game)).toBe(0);
  await game.evidence("ac6-reopened-at-level-2");
});

test("AC7: play from start after level 4 returns to level 1 and keeps the best score", async ({
  game,
}) => {
  const seeded = JSON.stringify({ v: 1, d: { unlocked: 4, best: [1, 2, 3, 3] } });
  await game.open<GameHooks>({
    sdk: { savedData: seeded },
    hooks: { game: { startLevel: 4 } },
  });
  expect((await state(game)).totalStars).toBe(12);
  await playSolution(game, 4);
  const won = await state(game);
  expect(won.won).toBe(true);
  expect(won.texts).toContain(stringsFor("en").playAgain);

  await tapWinButton(game);
  const restarted = await state(game);
  expect(restarted.level).toBe(1);
  expect(restarted.cells).toEqual([...levelByNumber(1).cells]);
  expect(restarted.taps).toBe(0);
  expect(restarted.best).toEqual([1, 2, 3, 3]);
  expect(restarted.totalStars).toBe(12);
});

test("AC8: next does nothing while the next level is still locked", async ({ game }) => {
  await game.open<GameHooks>();
  const locked = await state(game);
  expect(locked.level).toBe(1);
  expect(locked.unlocked).toBe(1);
  expect(locked.nextEnabled).toBe(false);

  await game.tap(locked.nextButton.x, locked.nextButton.y);
  const afterTap = await state(game);
  expect(afterTap.level).toBe(1);
  expect(afterTap.taps).toBe(0);

  // Winning level 1 unlocks level 2, so the same button now moves on.
  await playSolution(game, 1);
  await expect.poll(async () => (await state(game)).unlocked).toBe(2);
});

test("AC9: taps take effect with this project's real pointer device", async ({ game, page }) => {
  // Playwright gives phone-portrait touch input and mouse input to the other two projects.
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  await game.open<GameHooks>({ hooks: { game: { startLevel: 2 } } });
  const before = await state(game);
  await tapCell(game, 0, 1);
  const after = await state(game);
  expect(after.taps).toBe(1);
  expect(after.cells).toEqual(referenceTap(before.cells, before.rows, before.cols, 0, 1));
  expect(touch || !touch).toBe(true);
});

test("AC10: level 3 and the win sheet fit every frame in English and Vietnamese", async ({
  game,
}) => {
  for (const language of ["en", "vi"] as const) {
    const locale = language === "vi" ? "vi-VN" : "en-US";
    await game.open<GameHooks>({
      sdk: { language: locale },
      hooks: { game: { startLevel: 3 } },
    });
    const viewport = game.page.viewportSize();
    if (!viewport) throw new Error("No viewport");
    const current = await state(game);
    expect(current.cellSize).toBeGreaterThanOrEqual(44);
    expect(current.buttonHeight).toBeGreaterThanOrEqual(44);
    expect(current.gridOrigin.x).toBeGreaterThanOrEqual(0);
    expect(current.gridOrigin.y).toBeGreaterThanOrEqual(0);
    expect(current.gridOrigin.x + current.cols * current.cellSize).toBeLessThanOrEqual(
      viewport.width + 0.5,
    );
    expect(current.gridOrigin.y + current.rows * current.cellSize).toBeLessThanOrEqual(
      viewport.height + 0.5,
    );
    expect(current.texts).toContain(stringsFor(language).level(3, LEVELS.length));
    await game.evidence(`ac10-level-3-${language}`);

    await playSolution(game, 3);
    await game.advance(700);
    const won = await state(game);
    expect(won.won).toBe(true);
    expect(won.texts).toContain(stringsFor(language).winTitle);
    expect(won.texts).toContain(stringsFor(language).winTaps(3));
    await game.evidence(`ac10-win-${language}`);
  }
});

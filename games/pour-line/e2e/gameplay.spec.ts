/**
 * Gameplay checks for Pour to the Line: the acceptance criteria from BRIEF.md, expressed as
 * deterministic tests (no timers, no wall-clock waits).
 */
import { expect, test, type GameDriver } from "@fanplay/playables-e2e";
import { LEVELS, type Level } from "../src/data/levels.ts";
import { stringsFor } from "../src/i18n.ts";

interface PourHooks {
  startLevel?: number;
}

interface Point {
  x: number;
  y: number;
}

interface PourGlass extends Point {
  bottom: number;
  height: number;
  width: number;
  cap: number;
  line: number | null;
}

interface PourState {
  phase: "menu" | "playing" | "cleared" | "won";
  level: number;
  pours: number;
  target: number;
  amounts: string;
  caps: string;
  selected: number;
  levelsCleared: number;
  bestPours1: number;
  bestPours2: number;
  bestPours3: number;
  bestScore: number;
  glasses: PourGlass[];
  restartButton: Point;
  nextButton: Point | null;
  resultText: string;
  texts: string[];
}

const state = (game: GameDriver) => game.gameState<PourState>();

async function openLevel(game: GameDriver, level: number): Promise<void> {
  await game.open<PourHooks>({ hooks: { game: { startLevel: level } } });
}

/** Taps one glass by its published CSS-pixel centre. */
async function tapGlass(game: GameDriver, index: number): Promise<void> {
  const current = await state(game);
  const glass = current.glasses[index];
  if (!glass) throw new Error(`No glass ${index} in the current state`);
  await game.tap(glass.x, glass.y);
}

/** Replays a level's stored solution through the real UI. */
async function replay(game: GameDriver, level: Level): Promise<void> {
  for (const step of level.solution) {
    await tapGlass(game, step.source);
    await tapGlass(game, step.target);
  }
}

function levelAt(index: number): Level {
  const level = LEVELS[index];
  if (!level) throw new Error(`No level ${index}`);
  return level;
}

test("shows the menu", async ({ game }) => {
  const en = stringsFor("en");
  await game.open();
  const current = await state(game);
  expect(current.phase).toBe("menu");
  expect(current.levelsCleared).toBe(0);
  expect(current.texts).toContain(en.title);
  expect(current.texts).toContain(en.progress(0));
  expect(current.texts).toContain(en.play);
  expect((await game.state()).language).toBe("en");
  await game.evidence("menu");
});

test("ignores taps on an empty glass", async ({ game }) => {
  await openLevel(game, 1);
  const start = await state(game);
  expect(start.amounts).toBe("5,0");

  await tapGlass(game, 1);
  const current = await state(game);
  expect(current.selected).toBe(-1);
  expect(current.pours).toBe(0);
  expect(current.amounts).toBe("5,0");
});

test("deselects the source when tapped twice", async ({ game }) => {
  await openLevel(game, 1);
  await tapGlass(game, 0);
  expect((await state(game)).selected).toBe(0);
  await tapGlass(game, 0);
  const current = await state(game);
  expect(current.selected).toBe(-1);
  expect(current.pours).toBe(0);
  expect(current.amounts).toBe("5,0");
});

test("pours only the amount that fits", async ({ game }) => {
  await openLevel(game, 3);

  await tapGlass(game, 0);
  await tapGlass(game, 1);
  let current = await state(game);
  expect(current.amounts).toBe("3,5,0");
  expect(current.pours).toBe(1);
  expect(current.phase).toBe("playing");

  // Glass 2 is empty: tapping it while no source is selected does nothing.
  await tapGlass(game, 2);
  current = await state(game);
  expect(current.selected).toBe(-1);
  expect(current.amounts).toBe("3,5,0");

  await tapGlass(game, 1);
  expect((await state(game)).selected).toBe(1);
  await tapGlass(game, 2);
  current = await state(game);
  expect(current.amounts).toBe("3,2,3");
  expect(current.pours).toBe(2);
});

test("ignores a pour into a full glass", async ({ game }) => {
  await openLevel(game, 3);
  await tapGlass(game, 0);
  await tapGlass(game, 1);
  expect((await state(game)).amounts).toBe("3,5,0");

  await tapGlass(game, 0);
  expect((await state(game)).selected).toBe(0);
  await tapGlass(game, 1);
  const current = await state(game);
  expect(current.amounts).toBe("3,5,0");
  expect(current.pours).toBe(1);
  expect(current.selected).toBe(-1);
});

test("clears every level and wins", async ({ game }) => {
  await openLevel(game, 1);
  for (const [index, level] of LEVELS.entries()) {
    const playing = await state(game);
    expect(playing.level).toBe(level.id);
    expect(playing.phase).toBe("playing");

    await replay(game, level);
    const cleared = await state(game);
    expect(cleared.phase).toBe("cleared");
    expect(cleared.pours).toBe(level.solution.length);
    expect(cleared.resultText).toContain(stringsFor("en").clearedPours(level.solution.length));
    await game.evidence(`level-${level.id}-cleared`);

    const button = cleared.nextButton;
    if (!button) throw new Error("The clear panel has no next button");
    await game.tap(button.x, button.y);

    if (index === LEVELS.length - 1) {
      const won = await state(game);
      expect(won.phase).toBe("won");
      expect(won.texts).toContain(stringsFor("en").won);
      await game.evidence("campaign-won");
    } else {
      expect((await state(game)).level).toBe(level.id + 1);
    }
  }
});

test("restores progress", async ({ game }) => {
  const level1 = levelAt(0);
  const saveCalls = async () =>
    (await game.calls()).filter((call) => call.type === "saveData").length;

  await openLevel(game, 1);
  await replay(game, level1);
  expect((await state(game)).phase).toBe("cleared");
  await expect.poll(saveCalls).toBe(1);

  const saved = await game.savedData();
  expect(saved).toContain('"v":1');
  expect(saved).toContain('"bestPours":[1,0,0]');

  await game.open({ sdk: { savedData: saved } });
  const restored = await state(game);
  expect(restored.phase).toBe("menu");
  expect(restored.levelsCleared).toBe(1);
  expect(restored.bestPours1).toBe(1);
  expect(restored.bestScore).toBe(1);
  await game.evidence("progress-restored");
});

test("restarts the level", async ({ game }) => {
  const seed = JSON.stringify({
    v: 1,
    d: { levelsCleared: 3, bestScore: 3, bestPours: [4, 2, 5] },
  });
  await game.open<PourHooks>({
    sdk: { savedData: seed },
    hooks: { game: { startLevel: 3 } },
  });
  const start = await state(game);
  expect(start.amounts).toBe("8,0,0");
  expect(start.bestPours3).toBe(5);

  await tapGlass(game, 0);
  await tapGlass(game, 1);
  expect((await state(game)).pours).toBe(1);

  const beforeRestart = await state(game);
  await game.tap(beforeRestart.restartButton.x, beforeRestart.restartButton.y);
  const restarted = await state(game);
  expect(restarted.phase).toBe("playing");
  expect(restarted.amounts).toBe("8,0,0");
  expect(restarted.pours).toBe(0);
  expect(restarted.selected).toBe(-1);
  expect(restarted.bestPours3).toBe(5);
  await game.evidence("restarted-level");
});

test("plays again from the win panel", async ({ game }) => {
  await openLevel(game, 1);
  for (const [index, level] of LEVELS.entries()) {
    await replay(game, level);
    const cleared = await state(game);
    if (!cleared.nextButton) throw new Error("No next button");
    await game.tap(cleared.nextButton.x, cleared.nextButton.y);
    if (index < LEVELS.length - 1) expect((await state(game)).level).toBe(level.id + 1);
  }

  const won = await state(game);
  expect(won.phase).toBe("won");
  if (!won.nextButton) throw new Error("No play-again button");
  await game.tap(won.nextButton.x, won.nextButton.y);

  const restarted = await state(game);
  expect(restarted.phase).toBe("playing");
  expect(restarted.level).toBe(1);
  expect(restarted.amounts).toBe("5,0");
});

test("speaks Vietnamese throughout", async ({ game }) => {
  const vi = stringsFor("vi");
  await game.open<PourHooks>({
    sdk: { language: "vi-VN" },
    hooks: { game: { startLevel: 1 } },
  });

  const playing = await state(game);
  expect(playing.texts.join(" ")).toContain(vi.goal(2));
  expect(playing.texts).toContain(vi.hint);
  expect(playing.texts).toContain(vi.restart);
  await game.evidence("vi-playing");

  await replay(game, levelAt(0));
  const cleared = await state(game);
  expect(cleared.resultText).toContain(vi.clearedPours(1));
  expect(cleared.texts).toContain(vi.cleared);
  expect(cleared.texts).toContain(vi.next);
  await game.evidence("vi-cleared");

  for (const level of LEVELS.slice(1)) {
    const button = (await state(game)).nextButton;
    if (!button) throw new Error("No next button");
    await game.tap(button.x, button.y);
    await replay(game, level);
  }
  const next = (await state(game)).nextButton;
  if (!next) throw new Error("No next button after the last level");
  await game.tap(next.x, next.y);
  const wonState = await state(game);
  expect(wonState.phase).toBe("won");
  expect(wonState.texts).toContain(vi.won);
  expect(wonState.texts).toContain(vi.playAgain);
  await game.evidence("vi-won");

  const playAgain = wonState.nextButton;
  if (!playAgain) throw new Error("No play-again button");
  await game.tap(playAgain.x, playAgain.y);
  expect((await state(game)).phase).toBe("playing");
});

test("lays glasses out by capacity with target lines", async ({ game }) => {
  await openLevel(game, 3);
  const current = await state(game);
  const glasses = current.glasses;
  expect(glasses).toHaveLength(3);
  expect(current.caps).toBe("8,5,3");

  const first = glasses[0];
  if (!first) throw new Error("Missing glass 0");
  for (const glass of glasses) {
    expect(glass.bottom).toBeCloseTo(first.bottom, 1);
    expect(glass.height / glass.cap).toBeCloseTo(first.height / first.cap, 1);
  }
  // The target line only shows on glasses tall enough to hold 4 litres.
  expect(glasses[0]?.line).not.toBeNull();
  expect(glasses[1]?.line).not.toBeNull();
  expect(glasses[2]?.line).toBeNull();

  const lowest = Math.max(...glasses.map((glass) => glass.bottom));
  expect(current.restartButton.y).toBeGreaterThan(lowest + 20);
});

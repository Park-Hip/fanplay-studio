/**
 * Gameplay checks for Color Slide: the acceptance criteria from BRIEF.md, expressed as tests.
 * All of them are deterministic: no timers, no waiting on wall-clock time.
 */
import { expect, test, type GameDriver } from "@fanplay/playables-e2e";
import { slidePieces, type Direction } from "../src/board.ts";
import { stringsFor } from "../src/i18n.ts";
import { LEVELS, type Level, type Piece } from "../src/levels.ts";

interface ColorSlideHooks {
  startLevel?: number;
}

interface Point {
  x: number;
  y: number;
}

interface ColorSlideState {
  phase: "menu" | "playing" | "cleared";
  level: number;
  moves: number;
  par: number;
  board: string;
  /** The on-screen result line on the cleared/win panel (moves and par). */
  resultText: string;
  levelsCleared: number;
  /** Fewest moves each level was cleared in; 0 means never cleared. */
  bestMoves1: number;
  bestMoves2: number;
  bestMoves3: number;
  /** Levels cleared, mirrored for the Playables contract. */
  bestScore: number;
  pieces: ({ id: string } & Point)[];
  goal: Point;
  cellSize: number;
  boardOrigin: Point;
  /** Every string the HUD currently shows, so the language test reads the real UI. */
  texts: string[];
  /** Centre of the on-screen restart button, in CSS pixels. */
  restartButton: Point;
}

const state = (game: GameDriver) => game.gameState<ColorSlideState>();

/** Centre of a cell as a CSS pixel point, read from the published board geometry. */
function cellPoint(current: ColorSlideState, column: number, row: number): Point {
  return {
    x: current.boardOrigin.x + (column + 0.5) * current.cellSize,
    y: current.boardOrigin.y + (row + 0.5) * current.cellSize,
  };
}

/**
 * Drags from one point to another with a real pointer: touch events on touch devices, mouse
 * elsewhere. Phaser turns either into the same pointer down/up pair the game reads.
 */
async function drag(game: GameDriver, from: Point, to: Point): Promise<void> {
  const page = game.page;
  const touch = await page.evaluate(() => navigator.maxTouchPoints > 0);
  if (touch) {
    const cdp = await page.context().newCDPSession(page);
    const point = (x: number, y: number) => [{ x, y, radiusX: 2, radiusY: 2, force: 1 }];
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: point(from.x, from.y),
    });
    for (let step = 1; step <= 4; step += 1) {
      const ratio = step / 4;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: point(from.x + (to.x - from.x) * ratio, from.y + (to.y - from.y) * ratio),
      });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    await cdp.detach();
  } else {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await page.mouse.up();
  }
  // One frame, so Phaser processes the queued pointer events.
  await game.advance(16);
}

/** Drags the piece standing on `column,row` one cell in a direction, far enough to count. */
async function slide(
  game: GameDriver,
  column: number,
  row: number,
  direction: Direction,
): Promise<void> {
  const current = await state(game);
  const from = cellPoint(current, column, row);
  const distance = current.cellSize * 0.9;
  const delta = {
    up: { x: 0, y: -distance },
    down: { x: 0, y: distance },
    left: { x: -distance, y: 0 },
    right: { x: distance, y: 0 },
  }[direction];
  await drag(game, from, { x: from.x + delta.x, y: from.y + delta.y });
}

/** Drags a piece by its published id, wherever it stands now. */
async function slidePiece(game: GameDriver, pieceId: string, direction: Direction): Promise<void> {
  const current = await state(game);
  const piece = current.pieces.find((candidate) => candidate.id === pieceId);
  if (!piece) throw new Error(`No piece ${pieceId} on the board`);
  const distance = current.cellSize * 0.9;
  const delta = {
    up: { x: 0, y: -distance },
    down: { x: 0, y: distance },
    left: { x: -distance, y: 0 },
    right: { x: distance, y: 0 },
  }[direction];
  await drag(game, { x: piece.x, y: piece.y }, { x: piece.x + delta.x, y: piece.y + delta.y });
}

/**
 * Shortest number of slides from the level's start to the main piece on the goal, by breadth-first
 * search over the same slide rule the game uses. Proves each level's `par` is optimal.
 */
function shortestMoves(level: Level): number {
  const start: readonly Piece[] = level.pieces;
  const onGoal = (pieces: readonly Piece[]) => {
    const main = pieces.find((piece) => piece.main);
    return main?.x === level.goal.x && main.y === level.goal.y;
  };
  const keyOf = (pieces: readonly Piece[]) => pieces.map((p) => `${p.x},${p.y}`).join("|");
  if (onGoal(start)) return 0;
  const seen = new Set([keyOf(start)]);
  let frontier: readonly Piece[][] = [start.map((piece) => ({ ...piece }))];
  for (let depth = 1; depth <= 40 && frontier.length > 0; depth += 1) {
    const next: Piece[][] = [];
    for (const pieces of frontier) {
      for (const piece of pieces) {
        for (const direction of ["up", "down", "left", "right"] as const) {
          const result = slidePieces(pieces, piece.id, direction);
          if (!result.moved) continue;
          const key = keyOf(result.pieces);
          if (seen.has(key)) continue;
          if (onGoal(result.pieces)) return depth;
          seen.add(key);
          next.push(result.pieces.map((candidate) => ({ ...candidate })));
        }
      }
    }
    frontier = next;
  }
  return Number.POSITIVE_INFINITY;
}

test("shows the menu", async ({ game }) => {
  await game.open();
  const current = await state(game);
  expect(current.phase).toBe("menu");
  expect(current.levelsCleared).toBe(0);
  expect((await game.state()).language).toBe("en");
  await game.evidence("first-screen");
});

test("slides until blocked", async ({ game }) => {
  await game.open<ColorSlideHooks>({ hooks: { game: { startLevel: 1 } } });
  expect((await state(game)).phase).toBe("playing");
  expect((await state(game)).board).toBe("RA../..../..../....");
  await game.evidence("board-start");

  // The main piece is blocked by the blue piece right next to it: no move, no move counter.
  await slide(game, 0, 0, "right");
  expect((await state(game)).board).toBe("RA../..../..../....");
  expect((await state(game)).moves).toBe(0);

  // Dragging empty space changes nothing either.
  await slide(game, 3, 3, "up");
  expect((await state(game)).moves).toBe(0);

  // The blue piece slides down until the bottom wall stops it: one move.
  await slide(game, 1, 0, "down");
  expect((await state(game)).board).toBe("R.../..../..../.A..");
  expect((await state(game)).moves).toBe(1);

  // With the row clear, the main piece slides to the right wall: two moves.
  await slide(game, 0, 0, "right");
  expect((await state(game)).board).toBe("...R/..../..../.A..");
  expect((await state(game)).moves).toBe(2);
  await game.evidence("board-slid");
});

test("clears each level", async ({ game }) => {
  // The campaign is three fixed levels, each harder: more blockers and a longer optimal solution.
  expect(LEVELS).toHaveLength(3);
  for (let index = 0; index + 1 < LEVELS.length; index += 1) {
    const current = LEVELS[index];
    const next = LEVELS[index + 1];
    if (!current || !next) continue;
    expect(next.pieces.length).toBeGreaterThan(current.pieces.length);
    expect(next.par).toBeGreaterThan(current.par);
  }
  // Every `par` is the true shortest solution, proven by search over the game's own slide rule.
  for (const level of LEVELS) {
    expect(shortestMoves(level)).toBe(level.par);
    expect(level.solution).toHaveLength(level.par);
  }

  await game.open<ColorSlideHooks>({ hooks: { game: { startLevel: 1 } } });

  for (const [index, level] of LEVELS.entries()) {
    const current = await state(game);
    expect(current.level).toBe(level.id);
    expect(current.par).toBe(level.par);
    expect(current.phase).toBe("playing");

    // Replay the level's own optimal solution; the final slide lands the main piece on the goal.
    for (const step of level.solution) await slidePiece(game, step.piece, step.direction);

    const cleared = await state(game);
    expect(cleared.phase).toBe("cleared");
    expect(cleared.moves).toBe(level.par);
    expect(cleared.levelsCleared).toBe(index + 1);
    // The panel must show the move count and par, on every level including the final win.
    // Match the labelled move count (e.g. "6 moves"), not just a bare number: on an optimal
    // run moves == par, so a bare digit check could pass even with the move count missing.
    expect(cleared.resultText).toMatch(new RegExp(`${cleared.moves}\\s*moves`));
    expect(cleared.resultText).toMatch(new RegExp(`par\\s*${cleared.par}`));
    await game.evidence(`level-${level.id}-cleared`);

    if (index === LEVELS.length - 1) {
      // The last clear is the overall win: all three levels done this session.
      expect(cleared.levelsCleared).toBe(LEVELS.length);
      await game.evidence("campaign-won");
    }

    // Tap the result to advance: the next level, or level 1 again after the whole campaign.
    await game.tapCenter();
    expect((await state(game)).phase).toBe("playing");
  }

  // The "Play again" tap after the win restarts the campaign at level 1.
  expect((await state(game)).level).toBe(1);
});

test("restores progress", async ({ game }) => {
  const level1 = LEVELS[0];
  if (!level1) throw new Error("Expected level 1");
  const saveCalls = async () =>
    (await game.calls()).filter((call) => call.type === "saveData").length;
  /** Replays level 1's optimal solution and waits for the save it triggers. */
  const clearLevel1 = async () => {
    for (const step of level1.solution) await slidePiece(game, step.piece, step.direction);
    const cleared = await state(game);
    expect(cleared.phase).toBe("cleared");
    expect(cleared.moves).toBe(level1.par);
  };
  const seed = (bestMoves: number[]) => {
    const cleared = bestMoves.filter((moves) => moves > 0).length;
    return JSON.stringify({
      v: 2,
      d: { bestScore: cleared, levelsCleared: cleared, bestMoves },
    });
  };

  // Nothing has been cleared yet: every record is 0, and opening the game saves nothing.
  await game.open();
  const fresh = await state(game);
  expect(fresh.bestMoves1).toBe(0);
  expect(fresh.bestMoves2).toBe(0);
  expect(fresh.bestMoves3).toBe(0);
  expect(fresh.levelsCleared).toBe(0);
  expect(await saveCalls()).toBe(0);

  // A first clear sets the level's record and persists the whole save.
  await game.open<ColorSlideHooks>({ hooks: { game: { startLevel: 1 } } });
  await clearLevel1();
  await expect.poll(saveCalls).toBe(1);
  const firstSave = await game.savedData();
  // The persisted payload carries the version envelope and one record per level.
  expect(firstSave).toContain('"v":2');
  expect(firstSave).toContain(`"bestMoves":[${level1.par},0,0]`);

  // Reopening restores the record and the cleared count from what was saved.
  await game.open({ sdk: { savedData: firstSave } });
  const reopened = await state(game);
  expect(reopened.phase).toBe("menu");
  expect(reopened.bestMoves1).toBe(level1.par);
  expect(reopened.bestMoves2).toBe(0);
  expect(reopened.levelsCleared).toBe(1);
  expect(reopened.bestScore).toBe(1);

  // A slower record already on file is replaced by this better run.
  await game.open({
    sdk: { savedData: seed([level1.par + 3, 0, 0]) },
    hooks: { game: { startLevel: 1 } },
  });
  expect((await state(game)).bestMoves1).toBe(level1.par + 3);
  const beforeBetter = await saveCalls();
  await clearLevel1();
  await expect.poll(saveCalls).toBe(beforeBetter + 1);
  expect((await state(game)).bestMoves1).toBe(level1.par);

  // A version 1 save (no level records) migrates: bestScore survives, level progress starts empty.
  const legacy = JSON.stringify({ v: 1, d: { bestScore: 42, roundsPlayed: 3 } });
  await game.open({ sdk: { savedData: legacy } });
  const migrated = await state(game);
  expect(migrated.phase).toBe("menu");
  expect(migrated.bestScore).toBe(42);
  expect(migrated.bestMoves1).toBe(0);
  expect(migrated.levelsCleared).toBe(0);

  // A better record on file survives a slower run: the record only moves when it improves.
  await game.open({ sdk: { savedData: seed([1, 0, 0]) }, hooks: { game: { startLevel: 1 } } });
  expect((await state(game)).bestMoves1).toBe(1);
  const beforeWorse = await saveCalls();
  await clearLevel1();
  expect((await state(game)).bestMoves1).toBe(1);
  // No write: nothing improved, so the game does not touch the player's save.
  expect(await saveCalls()).toBe(beforeWorse);

  // Reopening shows the better record that was never overwritten, and the menu counts the clear.
  await game.open({ sdk: { savedData: seed([1, 0, 0]) } });
  const restored = await state(game);
  expect(restored.bestMoves1).toBe(1);
  expect(restored.levelsCleared).toBe(1);
  expect(restored.bestScore).toBe(1);
  await game.evidence("progress-restored");
});

test("restarts level", async ({ game }) => {
  const level1 = LEVELS[0];
  if (!level1) throw new Error("Expected level 1");
  const startBoard = "RA../..../..../....";
  // A record already on file, to prove a restart never touches the best-move records.
  const saved = JSON.stringify({
    v: 2,
    d: { bestScore: 1, levelsCleared: 1, bestMoves: [5, 0, 0] },
  });
  await game.open<ColorSlideHooks>({
    sdk: { savedData: saved },
    hooks: { game: { startLevel: 1 } },
  });

  const start = await state(game);
  expect(start.phase).toBe("playing");
  expect(start.board).toBe(startBoard);
  expect(start.moves).toBe(0);
  expect(start.bestMoves1).toBe(5);

  // One slide moves the piece and bumps the counter, so the state differs from the start.
  await slide(game, 0, 0, "down");
  const moved = await state(game);
  expect(moved.moves).toBe(1);
  expect(moved.board).toBe(".A../..../..../R...");

  // The on-screen "Restart level" button puts the board back and zeroes the move counter.
  await game.tap(moved.restartButton.x, moved.restartButton.y);
  const restarted = await state(game);
  expect(restarted.phase).toBe("playing");
  expect(restarted.level).toBe(level1.id);
  expect(restarted.board).toBe(startBoard);
  expect(restarted.moves).toBe(0);
  // The saved record is untouched by a restart.
  expect(restarted.bestMoves1).toBe(5);
  expect(restarted.levelsCleared).toBe(1);
  await game.evidence("restarted-level");
});

test("vi", async ({ game }) => {
  const vi = stringsFor("vi");
  const level1 = LEVELS[0];
  if (!level1) throw new Error("Expected level 1");

  // The player's YouTube language is Vietnamese: the menu speaks Vietnamese.
  await game.open({ sdk: { language: "vi-VN" } });
  expect((await game.state()).language).toBe("vi");
  const menu = await state(game);
  expect(menu.texts).toContain(vi.title);
  expect(menu.texts).toContain(vi.play);
  expect(menu.texts).toContain(vi.levelsCleared(0, LEVELS.length));
  await game.evidence("vi-menu");

  // In play every label (level, moves, restart) has its Vietnamese wording.
  await game.open<ColorSlideHooks>({
    sdk: { language: "vi-VN" },
    hooks: { game: { startLevel: 1 } },
  });
  const playing = await state(game);
  expect(playing.texts).toContain(vi.level(level1.id, level1.par));
  expect(playing.texts).toContain(vi.moves(0));
  expect(playing.texts).toContain(vi.restart);
  await game.evidence("vi-playing");

  // The clear panel uses the Vietnamese moves/par wording too.
  for (const step of level1.solution) await slidePiece(game, step.piece, step.direction);
  const cleared = await state(game);
  expect(cleared.phase).toBe("cleared");
  expect(cleared.resultText).toContain(vi.clearedDetail(level1.par, level1.par));
  await game.evidence("vi-cleared");
});

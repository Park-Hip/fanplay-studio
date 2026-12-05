/**
 * Gameplay checks for Color Slide: the acceptance criteria from BRIEF.md, expressed as tests.
 * All of them are deterministic: no timers, no waiting on wall-clock time.
 */
import { expect, test, type GameDriver } from "./fixtures.ts";
import { slidePieces, type Direction } from "../src/board.ts";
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
  pieces: ({ id: string } & Point)[];
  goal: Point;
  cellSize: number;
  boardOrigin: Point;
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

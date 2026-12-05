/**
 * Gameplay checks for Color Slide: the acceptance criteria from BRIEF.md, expressed as tests.
 * All of them are deterministic: no timers, no waiting on wall-clock time.
 */
import { expect, test, type GameDriver } from "./fixtures.ts";

interface ColorSlideHooks {
  startLevel?: number;
}

interface Point {
  x: number;
  y: number;
}

interface ColorSlideState {
  phase: "menu" | "playing";
  level: number;
  moves: number;
  board: string;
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
  direction: "up" | "down" | "left" | "right",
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

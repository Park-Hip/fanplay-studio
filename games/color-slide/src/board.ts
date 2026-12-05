import { GRID_SIZE, type Cell, type Level, type Piece } from "./levels.ts";

export type Direction = "up" | "down" | "left" | "right";

const STEP: Record<Direction, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export interface SlideResult {
  readonly pieces: readonly Piece[];
  readonly moved: boolean;
}

/** Slides one piece until a wall or another piece stops it. A blocked slide is not a move. */
export function slidePieces(
  pieces: readonly Piece[],
  pieceId: string,
  direction: Direction,
): SlideResult {
  const piece = pieces.find((candidate) => candidate.id === pieceId);
  if (!piece) return { pieces, moved: false };

  const step = STEP[direction];
  const blocked = new Set(
    pieces
      .filter((candidate) => candidate.id !== pieceId)
      .map((candidate) => `${candidate.x},${candidate.y}`),
  );
  let { x, y } = piece;
  for (;;) {
    const nextX = x + step.x;
    const nextY = y + step.y;
    if (nextX < 0 || nextX >= GRID_SIZE || nextY < 0 || nextY >= GRID_SIZE) break;
    if (blocked.has(`${nextX},${nextY}`)) break;
    x = nextX;
    y = nextY;
  }

  const moved = x !== piece.x || y !== piece.y;
  if (!moved) return { pieces, moved };
  return {
    pieces: pieces.map((candidate) =>
      candidate.id === pieceId ? { ...candidate, x, y } : candidate,
    ),
    moved,
  };
}

export function pieceAt(pieces: readonly Piece[], cell: Cell): Piece | undefined {
  return pieces.find((piece) => piece.x === cell.x && piece.y === cell.y);
}

export function isOnGoal(piece: Piece | undefined, level: Level): boolean {
  return piece !== undefined && piece.main && piece.x === level.goal.x && piece.y === level.goal.y;
}

/** Debug board: one row per line joined by `/`, `.` empty, the main piece always `R`. */
export function boardString(level: Level, pieces: readonly Piece[]): string {
  const rows: string[] = [];
  for (let y = 0; y < GRID_SIZE; y += 1) {
    let row = "";
    for (let x = 0; x < GRID_SIZE; x += 1) {
      row += pieceAt(pieces, { x, y })?.glyph ?? ".";
    }
    rows.push(row);
  }
  return rows.join("/");
}

export function directionFromDrag(dx: number, dy: number, minDistance: number): Direction | null {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < minDistance) return null;
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "right" : "left";
  return dy > 0 ? "down" : "up";
}

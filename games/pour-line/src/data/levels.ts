/**
 * Placeholder levels so the template itself passes the playthrough contract.
 * This is placeholder gameplay, not a real game: the Builder replaces these levels, their
 * solutions, and the scene that renders them with the game described in `BRIEF.md`.
 * Every level keeps its stored `solution` here; the playthrough contract taps the real UI
 * following these steps and never computes a solution at runtime.
 */
export interface PlaceholderStep {
  /** Row-major index of the grid cell a player taps for this step. */
  readonly cell: number;
}

export interface PlaceholderLevel {
  readonly id: number;
  readonly cols: number;
  readonly rows: number;
  /** Cells to tap, in order. The glowing cell is the next one in this list. */
  readonly solution: readonly PlaceholderStep[];
}

export const LEVELS: readonly PlaceholderLevel[] = [
  { id: 1, cols: 2, rows: 2, solution: [{ cell: 1 }] },
  { id: 2, cols: 3, rows: 2, solution: [{ cell: 2 }, { cell: 5 }] },
  { id: 3, cols: 3, rows: 2, solution: [{ cell: 0 }, { cell: 4 }, { cell: 3 }] },
];

export function levelByNumber(number: number): PlaceholderLevel {
  const level = LEVELS.find((candidate) => candidate.id === number);
  if (!level) throw new Error(`No placeholder level ${String(number)}`);
  return level;
}

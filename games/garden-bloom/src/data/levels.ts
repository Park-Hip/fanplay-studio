/**
 * The four garden levels from BRIEF.md. `cells` is the starting garden read by rows, each row
 * left to right, with 1 = bloom and 0 = wilted. `solution` is the stored tap order for the
 * playthrough contract; it is never computed at runtime. `par` is the suggested tap count.
 */
export type Step = readonly [row: number, col: number];

export interface Level {
  readonly id: number;
  readonly rows: number;
  readonly cols: number;
  readonly par: number;
  readonly cells: readonly number[];
  readonly solution: readonly Step[];
  /** The plot the tutorial ring points at, only on level 1. */
  readonly hint?: Step;
}

export const LEVELS: readonly Level[] = [
  {
    id: 1,
    rows: 3,
    cols: 3,
    par: 1,
    cells: [1, 0, 1, 0, 0, 0, 1, 0, 1],
    solution: [[1, 1]],
    hint: [1, 1],
  },
  {
    id: 2,
    rows: 3,
    cols: 3,
    par: 2,
    cells: [0, 0, 1, 0, 1, 0, 1, 0, 0],
    solution: [
      [0, 0],
      [2, 2],
    ],
  },
  {
    id: 3,
    rows: 4,
    cols: 4,
    par: 3,
    cells: [0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1],
    solution: [
      [0, 1],
      [2, 2],
      [3, 0],
    ],
  },
  {
    id: 4,
    rows: 4,
    cols: 4,
    par: 3,
    cells: [0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 1, 0],
    solution: [
      [0, 1],
      [2, 3],
      [0, 3],
    ],
  },
];

export const LEVEL_COUNT = LEVELS.length;

export function levelByNumber(number: number): Level {
  const level = LEVELS.find((candidate) => candidate.id === number);
  if (!level) throw new Error(`No garden level ${String(number)}`);
  return level;
}

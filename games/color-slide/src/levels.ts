import { RULES, THEME } from "./theme.ts";

export interface Cell {
  readonly x: number;
  readonly y: number;
}

export interface Piece extends Cell {
  readonly id: string;
  /** One character in the debug board string. */
  readonly glyph: string;
  readonly color: number;
  readonly main: boolean;
}

export interface Level {
  readonly id: number;
  readonly goal: Cell;
  readonly pieces: readonly Piece[];
}

/**
 * Fixed levels, easy to hard. Only the first one ships with the playable skeleton; the rest of
 * the campaign is added on top of this same data shape.
 */
export const LEVELS: readonly Level[] = [
  {
    id: 1,
    goal: { x: 3, y: 3 },
    pieces: [
      { id: "main", glyph: "R", color: THEME.mainBlock, main: true, x: 0, y: 0 },
      { id: "block-a", glyph: "A", color: THEME.blockA, main: false, x: 1, y: 0 },
    ],
  },
];

/** Levels in the campaign; the menu shows progress against this number. */
export const TOTAL_LEVELS = 3;

export const GRID_SIZE = RULES.gridSize;

export function levelByNumber(number: number): Level {
  const index = Math.min(Math.max(Math.round(number), 1), LEVELS.length) - 1;
  const level = LEVELS[index];
  if (!level) throw new Error(`No level ${number}`);
  return level;
}

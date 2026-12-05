import { RULES, THEME } from "./theme.ts";

export interface Cell {
  readonly x: number;
  readonly y: number;
}

export type Direction = "up" | "down" | "left" | "right";

export interface Piece extends Cell {
  readonly id: string;
  /** One character in the debug board string. */
  readonly glyph: string;
  readonly color: number;
  readonly main: boolean;
}

/** One slide of the optimal solution, replayed by tests to prove `par`. */
export interface Slide {
  readonly piece: string;
  readonly direction: Direction;
}

export interface Level {
  readonly id: number;
  /** Fewest slides that bring the main piece to the goal; verified optimal by the test. */
  readonly par: number;
  /** One optimal solution, used to prove `par` and to drive the "clears each level" test. */
  readonly solution: readonly Slide[];
  readonly goal: Cell;
  readonly pieces: readonly Piece[];
}

/**
 * Fixed campaign, easy to hard: more blockers and a longer optimal solution each level.
 * Every `par` is the BFS shortest distance from the start to the goal (checked in gameplay.spec.ts).
 */
export const LEVELS: readonly Level[] = [
  {
    id: 1,
    par: 2,
    solution: [
      { piece: "main", direction: "down" },
      { piece: "main", direction: "right" },
    ],
    goal: { x: 3, y: 3 },
    pieces: [
      { id: "main", glyph: "R", color: THEME.mainBlock, main: true, x: 0, y: 0 },
      { id: "block-a", glyph: "A", color: THEME.blockA, main: false, x: 1, y: 0 },
    ],
  },
  {
    id: 2,
    par: 4,
    solution: [
      { piece: "main", direction: "right" },
      { piece: "block-a", direction: "left" },
      { piece: "block-a", direction: "up" },
      { piece: "main", direction: "left" },
    ],
    goal: { x: 1, y: 1 },
    pieces: [
      { id: "main", glyph: "R", color: THEME.mainBlock, main: true, x: 0, y: 1 },
      { id: "block-a", glyph: "A", color: THEME.blockA, main: false, x: 3, y: 2 },
      { id: "block-b", glyph: "B", color: THEME.blockB, main: false, x: 0, y: 0 },
    ],
  },
  {
    id: 3,
    par: 6,
    solution: [
      { piece: "main", direction: "up" },
      { piece: "main", direction: "left" },
      { piece: "main", direction: "up" },
      { piece: "block-b", direction: "down" },
      { piece: "main", direction: "right" },
      { piece: "main", direction: "down" },
    ],
    goal: { x: 1, y: 2 },
    pieces: [
      { id: "main", glyph: "R", color: THEME.mainBlock, main: true, x: 3, y: 3 },
      { id: "block-a", glyph: "A", color: THEME.blockA, main: false, x: 2, y: 3 },
      { id: "block-b", glyph: "B", color: THEME.blockB, main: false, x: 1, y: 0 },
      { id: "block-c", glyph: "C", color: THEME.blockC, main: false, x: 3, y: 0 },
      { id: "block-d", glyph: "D", color: THEME.blockD, main: false, x: 2, y: 0 },
    ],
  },
];

/** Levels in the campaign; the menu shows progress against this number. */
export const TOTAL_LEVELS = LEVELS.length;

export const GRID_SIZE = RULES.gridSize;

export function levelByNumber(number: number): Level {
  const index = Math.min(Math.max(Math.round(number), 1), LEVELS.length) - 1;
  const level = LEVELS[index];
  if (!level) throw new Error(`No level ${number}`);
  return level;
}

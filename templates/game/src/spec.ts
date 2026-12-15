import spec from "../design/spec.json";
import type { Language } from "./kit.ts";

/**
 * Typed view of `design/spec.json`, the design-owned contract. The game reads levels and the
 * title from here and never edits the spec: the playthrough test plays the same stored solutions.
 * Change these types when the design changes the level shape; TypeScript checks the JSON.
 */
export interface Step {
  /** Row-major index of the grid cell a player taps for this step. */
  readonly cell: number;
}

export interface Level {
  readonly id: number;
  readonly cols: number;
  readonly rows: number;
  /** Cells to tap, in order. The glowing cell is the next one in this list. */
  readonly solution: readonly Step[];
}

export const TITLE: Readonly<Record<Language, string>> = spec.title;
export const LEVELS: readonly Level[] = spec.levels;

export function levelByNumber(number: number): Level {
  const level = LEVELS.find((candidate) => candidate.id === number);
  if (!level) throw new Error(`No level ${String(number)} in design/spec.json`);
  return level;
}

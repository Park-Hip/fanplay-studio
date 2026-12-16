import spec from "../design/spec.json";
import type { Language } from "./kit.ts";

export interface Step {
  readonly cell: number;
}

export interface Level {
  readonly id: number;
  readonly cols: number;
  readonly rows: number;
  readonly tiles: readonly string[];
  readonly solution: readonly Step[];
}

export const TITLE: Readonly<Record<Language, string>> = spec.title;
export const LEVELS: readonly Level[] = spec.levels;

export function levelByNumber(number: number): Level {
  const level = LEVELS.find((candidate) => candidate.id === number);
  if (!level) throw new Error(`No level ${String(number)} in design/spec.json`);
  return level;
}

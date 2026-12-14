/**
 * Fixed campaign: three pour puzzles, each harder. `solution` is the stored sequence of pours a
 * player can use to clear the level; the game never computes it at runtime.
 */
export interface PourStep {
  /** Glass the player taps first (source). */
  readonly source: number;
  /** Glass the player taps second (destination). */
  readonly target: number;
}

export interface Level {
  readonly id: number;
  readonly caps: readonly number[];
  readonly amounts: readonly number[];
  readonly target: number;
  readonly solution: readonly PourStep[];
}

export const LEVELS: readonly Level[] = [
  {
    id: 1,
    caps: [5, 3],
    amounts: [5, 0],
    target: 2,
    solution: [{ source: 0, target: 1 }],
  },
  {
    id: 2,
    caps: [6, 4, 1],
    amounts: [6, 0, 0],
    target: 3,
    solution: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
    ],
  },
  {
    id: 3,
    caps: [8, 5, 3],
    amounts: [8, 0, 0],
    target: 4,
    solution: [
      { source: 0, target: 1 },
      { source: 1, target: 2 },
      { source: 2, target: 0 },
      { source: 1, target: 2 },
      { source: 0, target: 1 },
      { source: 1, target: 2 },
    ],
  },
];

export const TOTAL_LEVELS = LEVELS.length;

export function levelByNumber(number: number): Level {
  const index = Math.min(Math.max(Math.round(number), 1), LEVELS.length) - 1;
  const level = LEVELS[index];
  if (!level) throw new Error(`No level ${String(number)}`);
  return level;
}

/** Flattens the stored pours into the tap order the playthrough contract follows. */
export function tapsFor(level: Level): readonly number[] {
  return level.solution.flatMap((step) => [step.source, step.target]);
}

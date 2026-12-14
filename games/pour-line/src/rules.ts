import type { Level } from "./data/levels.ts";
import type { SaveData } from "./kit.ts";

export interface PourResult {
  /** The amounts after the pour; a new array even when nothing moved. */
  readonly amounts: number[];
  readonly moved: boolean;
}

function valueAt(values: readonly number[], index: number): number {
  return values[index] ?? 0;
}

/** Pours from `source` into `target` until one runs dry or fills; `moved` is false when dry. */
export function pourInto(
  amounts: readonly number[],
  caps: readonly number[],
  source: number,
  target: number,
): PourResult {
  const moved = Math.min(
    valueAt(amounts, source),
    valueAt(caps, target) - valueAt(amounts, target),
  );
  if (moved <= 0) return { amounts: [...amounts], moved: false };
  const next = amounts.map((amount, index) => {
    if (index === source) return amount - moved;
    if (index === target) return amount + moved;
    return amount;
  });
  return { amounts: next, moved: true };
}

/** True when any glass holds exactly `target` litres. */
export function holdsTarget(amounts: readonly number[], target: number): boolean {
  return amounts.some((amount) => amount === target);
}

/** The starting amount for a level, copied so the data file always stays pristine. */
export function startAmounts(level: Level): number[] {
  return [...level.amounts];
}

export function bestPoursFor(save: SaveData, levelId: number): number {
  return valueAt(save.bestPours, levelId - 1);
}

export function levelsClearedIn(save: SaveData): number {
  return save.bestPours.filter((pours) => pours > 0).length;
}

/** Zero-based level a player should start from: the first without a record, else level 1. */
export function firstUnclearedIndex(save: SaveData): number {
  const index = save.bestPours.findIndex((pours) => !(pours > 0));
  return index < 0 ? 0 : index;
}

export interface ClearResult {
  /** The save to persist; unchanged when the run beat no record. */
  readonly save: SaveData;
  readonly improved: boolean;
}

/** Records a clear. A level's record only moves when the run used fewer pours than before. */
export function recordClear(save: SaveData, levelIndex: number, pours: number): ClearResult {
  const previous = valueAt(save.bestPours, levelIndex);
  if (previous > 0 && pours >= previous) return { save, improved: false };
  const bestPours = save.bestPours.map((value, index) => (index === levelIndex ? pours : value));
  const levelsCleared = bestPours.filter((value) => value > 0).length;
  return {
    save: { ...save, bestPours, levelsCleared, bestScore: levelsCleared },
    improved: true,
  };
}

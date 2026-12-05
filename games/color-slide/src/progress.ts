import type { SaveData } from "./kit.ts";
import { TOTAL_LEVELS } from "./levels.ts";

/** Levels with a recorded best time; the count is what the menu and the contract read. */
export function levelsClearedIn(save: SaveData): number {
  return save.bestMoves.filter((moves) => moves > 0).length;
}

/** Fewest moves level `levelId` was ever cleared in, or 0 when it has not been cleared. */
export function bestMovesFor(save: SaveData, levelId: number): number {
  return save.bestMoves[levelId - 1] ?? 0;
}

export interface ClearResult {
  /** The save to persist; unchanged values when the run beat no record. */
  readonly save: SaveData;
  /** True when this clear set a first or better record for the level. */
  readonly improved: boolean;
}

/**
 * Records a clear. A level's record only moves when the run used fewer moves than before; the
 * first clear always sets it. `bestScore` mirrors the cleared count for the contract.
 */
export function recordClear(save: SaveData, levelId: number, moves: number): ClearResult {
  const index = levelId - 1;
  if (index < 0 || index >= TOTAL_LEVELS) return { save, improved: false };

  const previous = save.bestMoves[index] ?? 0;
  const improved = previous === 0 || moves < previous;
  const bestMoves = improved
    ? save.bestMoves.map((value, at) => (at === index ? moves : value))
    : save.bestMoves;
  if (!improved) return { save, improved: false };

  const levelsCleared = levelsClearedIn({ ...save, bestMoves });
  return {
    save: { ...save, bestMoves, levelsCleared, bestScore: levelsCleared },
    improved: true,
  };
}

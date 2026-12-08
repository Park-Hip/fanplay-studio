import { kit, type SaveData } from "./kit.ts";

/** Records a non-fatal SDK problem without interrupting play. */
export function reportError(error: unknown): void {
  kit.health.logError();
  console.error(error);
}

export interface RoundResult {
  /** The save to keep: the previous best, raised only when this round beat it. */
  save: SaveData;
  /** True when this round set a new record. */
  newBest: boolean;
}

/** Applies a finished round to the save: a record raises `bestScore`, other rounds leave it. */
export function recordRound(bestScore: number, score: number): RoundResult {
  return { save: { bestScore: Math.max(bestScore, score) }, newBest: score > bestScore };
}

/**
 * Persists a finished round: writes the versioned save and reports the score to YouTube. Both are
 * fire-and-forget; a rejection is logged and never interrupts the game-over screen.
 */
export function persistRound(save: SaveData, score: number): void {
  kit.save.save(save).catch(reportError);
  kit.sendScore(score).catch(reportError);
}

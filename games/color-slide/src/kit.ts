import { createLocalHost, createPlayablesKit, findPlayablesSdk } from "@fanplay/playables-kit";
import { TOTAL_LEVELS } from "./levels.ts";

/**
 * Everything the game persists. Bump `SAVE_VERSION` when this shape changes and add a `migrate`
 * step below: Playables requires reading saves written by older versions of the game.
 */
export interface SaveData {
  /** Levels cleared, mirrored for the Playables contract. Equal to `levelsCleared` in normal play. */
  bestScore: number;
  /** Levels cleared in total, 0 to `TOTAL_LEVELS`. */
  levelsCleared: number;
  /** Fewest moves each level was ever cleared in, one entry per level; 0 means never cleared. */
  bestMoves: number[];
}

export const SAVE_VERSION = 2;

/** A save for a player who has never cleared a level. */
export function emptySave(): SaveData {
  return { bestScore: 0, levelsCleared: 0, bestMoves: Array<number>(TOTAL_LEVELS).fill(0) };
}

/** English is mandatory on Playables. The first entry is the fallback. */
export const LANGUAGES = ["en", "vi"] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * Outside YouTube the kit runs on an in-memory host. Open the dev server with `?lang=vi` to
 * preview another language: the game itself must never read `navigator.language`.
 */
function localHost() {
  const language = new URLSearchParams(window.location.search).get("lang") ?? "en-US";
  return createLocalHost({ language });
}

/**
 * Version 2 adds per-level records and the cleared count. Version 1 only had `bestScore` and
 * `roundsPlayed`, and no levels at all, so the level progress starts empty; `bestScore` is kept
 * verbatim because the contract reads it straight from saved data.
 */
function migrateV1(data: unknown): SaveData {
  const leaked = emptySave();
  if (typeof data !== "object" || data === null) return leaked;
  const bestScore = (data as { bestScore?: unknown }).bestScore;
  return {
    ...leaked,
    bestScore: Number.isSafeInteger(bestScore) && Number(bestScore) >= 0 ? Number(bestScore) : 0,
  };
}

export const kit = createPlayablesKit<SaveData, Language>({
  host: findPlayablesSdk() ?? localHost(),
  languages: LANGUAGES,
  save: {
    version: SAVE_VERSION,
    initial: emptySave,
    migrate: (data, fromVersion) => (fromVersion === 1 ? migrateV1(data) : emptySave()),
  },
});

import { createLocalHost, createPlayablesKit, findPlayablesSdk } from "@fanplay/playables-kit";
import { TOTAL_LEVELS } from "./data/levels.ts";

/**
 * Everything the game persists. This is the first schema, so `SAVE_VERSION` starts at 1; bump it
 * and add `migrate` whenever the shape changes.
 */
export interface SaveData {
  /** Levels with a recorded best, 0 to 3. */
  levelsCleared: number;
  /** Mirrors `levelsCleared`, the score the Playables contract reads. */
  bestScore: number;
  /** Fewest pours each level was ever cleared in, one entry per level; 0 means never cleared. */
  bestPours: number[];
}

export const SAVE_VERSION = 1;

/** A save for a player who has never cleared a level. */
export function emptySave(): SaveData {
  return {
    levelsCleared: 0,
    bestScore: 0,
    bestPours: Array<number>(TOTAL_LEVELS).fill(0),
  };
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

export const kit = createPlayablesKit<SaveData, Language>({
  host: findPlayablesSdk() ?? localHost(),
  languages: LANGUAGES,
  save: {
    version: SAVE_VERSION,
    initial: emptySave,
  },
});

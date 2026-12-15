import { createLocalHost, createPlayablesKit, findPlayablesSdk } from "@fanplay/playables-kit";

/**
 * Everything the game persists. Replace with the schema described in `GAME_DESIGN.md`; bump
 * `SAVE_VERSION` and add `migrate` whenever a shipped schema changes.
 */
export interface SaveData {
  sessions: number;
}

export const SAVE_VERSION = 1;

export function emptySave(): SaveData {
  return { sessions: 0 };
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

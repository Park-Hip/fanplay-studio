import { createLocalHost, createPlayablesKit, findPlayablesSdk } from "@fanplay/playables-kit";

/**
 * Everything the game persists. Bump `SAVE_VERSION` when this shape changes and add a `migrate`
 * step below: Playables requires reading saves written by older versions of the game.
 */
export interface SaveData {
  bestScore: number;
}

export const SAVE_VERSION = 1;

export function emptySave(): SaveData {
  return { bestScore: 0 };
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
    initial: () => ({ bestScore: 0 }),
  },
});

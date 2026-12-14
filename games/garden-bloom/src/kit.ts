import { createLocalHost, createPlayablesKit, findPlayablesSdk } from "@fanplay/playables-kit";
import { emptySave, type SaveData } from "./rules.ts";

export { emptySave };
export type { SaveData };

export const SAVE_VERSION = 1;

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
 * Version 1 is the first shipped schema: `{ unlocked, best }`. The scene clamps whatever the
 * store returns with `normalizeSave`, so a malformed payload cannot break the boot.
 */
export const kit = createPlayablesKit<SaveData, Language>({
  host: findPlayablesSdk() ?? localHost(),
  languages: LANGUAGES,
  save: {
    version: SAVE_VERSION,
    initial: emptySave,
  },
});

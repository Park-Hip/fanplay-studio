import { createLocalHost, createPlayablesKit, findPlayablesSdk } from "@fanplay/playables-kit";

export interface SaveData {
  sessions: number;
  highestLevel: number;
}

export const SAVE_VERSION = 2;

export function emptySave(): SaveData {
  return { sessions: 0, highestLevel: 1 };
}

export const LANGUAGES = ["en", "vi"] as const;
export type Language = (typeof LANGUAGES)[number];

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

import type { Language } from "./kit.ts";
import { TITLE } from "./spec.ts";

const STRINGS = {
  en: {
    title: TITLE.en,
    loading: "Loading…",
    level: "Level",
    instruction: "Tap a pipe to rotate it",
    won: "The plant got water!",
    nextLevel: "Next level",
    allClear: "All levels clear!",
    replay: "Replay",
  },
  vi: {
    title: TITLE.vi,
    loading: "Đang tải…",
    level: "Màn",
    instruction: "Chạm ống để xoay",
    won: "Cây đã có nước!",
    nextLevel: "Màn tiếp",
    allClear: "Qua hết 3 màn!",
    replay: "Chơi lại",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

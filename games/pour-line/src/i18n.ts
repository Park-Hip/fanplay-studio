import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Pour to the Line",
    loading: "Loading…",
    level: "Level",
    instruction: "Tap the glowing cell",
    won: "You win!",
    nextLevel: "Next level",
    allClear: "All levels clear!",
  },
  vi: {
    title: "Pour to the Line",
    loading: "Đang tải…",
    level: "Màn",
    instruction: "Chạm vào ô đang phát sáng",
    won: "Thắng rồi!",
    nextLevel: "Màn tiếp theo",
    allClear: "Qua hết các màn!",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Color Slide",
    loading: "Loading…",
    levelsCleared: (cleared: number, total: number) => `Levels cleared: ${cleared}/${total}`,
    play: "Play",
    level: (level: number) => `Level ${level}`,
    moves: (moves: number) => `Moves: ${moves}`,
  },
  vi: {
    title: "Color Slide",
    loading: "Đang tải…",
    levelsCleared: (cleared: number, total: number) => `Đã qua ${cleared}/${total} màn`,
    play: "Chơi",
    level: (level: number) => `Màn ${level}`,
    moves: (moves: number) => `Bước: ${moves}`,
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

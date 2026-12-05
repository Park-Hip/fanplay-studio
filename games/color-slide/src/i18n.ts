import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Color Slide",
    loading: "Loading…",
    levelsCleared: (cleared: number, total: number) => `Levels cleared: ${cleared}/${total}`,
    play: "Play",
    next: "Next level",
    playAgain: "Play again",
    level: (level: number, par: number) => `Level ${level} · par ${par}`,
    moves: (moves: number) => `Moves: ${moves}`,
    clearedTitle: "Level clear!",
    clearedDetail: (moves: number, par: number) => `${moves} moves · par ${par}`,
    wonTitle: "All levels cleared!",
    wonDetail: (total: number, par: number) => `${total} levels done · last par ${par}`,
  },
  vi: {
    title: "Color Slide",
    loading: "Đang tải…",
    levelsCleared: (cleared: number, total: number) => `Đã qua ${cleared}/${total} màn`,
    play: "Chơi",
    next: "Màn tiếp",
    playAgain: "Chơi lại",
    level: (level: number, par: number) => `Màn ${level} · chuẩn ${par}`,
    moves: (moves: number) => `Bước: ${moves}`,
    clearedTitle: "Qua màn!",
    clearedDetail: (moves: number, par: number) => `${moves} bước · chuẩn ${par}`,
    wonTitle: "Đã phá đảo!",
    wonDetail: (total: number, par: number) => `Xong ${total} màn · màn cuối chuẩn ${par}`,
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

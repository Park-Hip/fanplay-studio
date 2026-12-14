import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Pour to the Line",
    play: "Play",
    progress: (cleared: number) => `Cleared: ${cleared}/3`,
    level: (level: number) => `Level ${level}`,
    goal: (target: number) => `Get exactly ${target} L in one glass`,
    pours: (pours: number) => `Pours: ${pours}`,
    best: (best: number) => `Best: ${best}`,
    bestNone: "Best: none",
    hint: "Tap a glass to pick it, then tap another to pour",
    amount: (amount: number, cap: number) => `${amount}/${cap}`,
    restart: "Restart level",
    cleared: "Level clear!",
    clearedPours: (pours: number) => `Done in ${pours} pours`,
    next: "Next level",
    won: "You cleared all 3 levels!",
    playAgain: "Play again",
  },
  vi: {
    title: "Rót nước đúng vạch",
    play: "Chơi",
    progress: (cleared: number) => `Đã qua: ${cleared}/3`,
    level: (level: number) => `Màn ${level}`,
    goal: (target: number) => `Rót đúng ${target} lít vào một ly`,
    pours: (pours: number) => `Lần rót: ${pours}`,
    best: (best: number) => `Kỷ lục: ${best}`,
    bestNone: "Kỷ lục: chưa có",
    hint: "Chạm một ly để chọn, rồi chạm ly khác để rót",
    amount: (amount: number, cap: number) => `${amount}/${cap}`,
    restart: "Chơi lại màn",
    cleared: "Qua màn!",
    clearedPours: (pours: number) => `Xong sau ${pours} lần rót`,
    next: "Màn tiếp",
    won: "Bạn đã qua cả 3 màn!",
    playAgain: "Chơi lại từ đầu",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

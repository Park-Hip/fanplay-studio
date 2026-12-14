import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Garden Bloom",
    level: (current: number, total: number) => `Level ${String(current)}/${String(total)}`,
    taps: (taps: number, par: number) => `Taps: ${String(taps)} / Goal: ${String(par)}`,
    totalStars: (stars: number) => `Stars: ${String(stars)}/12`,
    restart: "Restart",
    prev: "Previous",
    next: "Next",
    hint: "Tap the glowing plot",
    goal: "Make every plot bloom",
    winTitle: "Garden in bloom!",
    winTaps: (taps: number) => `Solved in ${String(taps)} taps`,
    best: (best: number) => `Best: ${String(best)}`,
    nextLevel: "Next level",
    playAgain: "Play from start",
  },
  vi: {
    title: "Vườn hoa lật ô",
    level: (current: number, total: number) => `Màn ${String(current)}/${String(total)}`,
    taps: (taps: number, par: number) => `Lần chạm: ${String(taps)} / Gợi ý: ${String(par)}`,
    totalStars: (stars: number) => `Sao: ${String(stars)}/12`,
    restart: "Chơi lại",
    prev: "Màn trước",
    next: "Màn sau",
    hint: "Chạm vào ô đang sáng",
    goal: "Làm cả vườn nở hoa",
    winTitle: "Vườn đã nở hoa!",
    winTaps: (taps: number) => `Xong sau ${String(taps)} lần chạm`,
    best: (best: number) => `Tốt nhất: ${String(best)}`,
    nextLevel: "Màn tiếp",
    playAgain: "Chơi từ đầu",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

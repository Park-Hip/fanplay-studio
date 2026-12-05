import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Color Slide",
    loading: "Loading…",
    tapToPlay: "Tap or click to play",
    tapToPlayAgain: "Tap or click to play again",
    best: (score: number) => `Best: ${score}`,
    score: (score: number) => `Score: ${score}`,
    timeLeft: (seconds: number) => `${seconds}s`,
    roundOver: "Time's up!",
    newBest: "New best!",
  },
  vi: {
    title: "Color Slide",
    loading: "Đang tải…",
    tapToPlay: "Chạm hoặc bấm để chơi",
    tapToPlayAgain: "Chạm hoặc bấm để chơi lại",
    best: (score: number) => `Kỷ lục: ${score}`,
    score: (score: number) => `Điểm: ${score}`,
    timeLeft: (seconds: number) => `${seconds}s`,
    roundOver: "Hết giờ!",
    newBest: "Kỷ lục mới!",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

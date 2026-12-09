import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Paper Kite",
    loading: "Loading…",
    tapToFly: "Tap or click to fly",
    tapToRetry: "Tap or click to fly again",
    best: (score: number) => `Best: ${score}`,
    score: (score: number) => `Score: ${score}`,
    crashed: "Down!",
    newBest: "New best!",
  },
  vi: {
    title: "Diều Giấy",
    loading: "Đang tải…",
    tapToFly: "Chạm hoặc bấm để thả diều",
    tapToRetry: "Chạm hoặc bấm để chơi lại",
    best: (score: number) => `Kỷ lục: ${score}`,
    score: (score: number) => `Điểm: ${score}`,
    crashed: "Diều đã rơi!",
    newBest: "Kỷ lục mới!",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

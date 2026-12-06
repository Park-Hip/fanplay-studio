// policy-test-1
import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Tap Dot",
    loading: "Loadingâ€¦",
    tapToPlay: "Tap or click to play",
    tapToPlayAgain: "Tap or click to play again",
    best: (score: number) => `Best: ${score}`,
    score: (score: number) => `Score: ${score}`,
    timeLeft: (seconds: number) => `${seconds}s`,
    roundOver: "Time's up!",
    newBest: "New best!",
  },
  vi: {
    title: "Tap Dot",
    loading: "Äang táº£iâ€¦",
    tapToPlay: "Cháº¡m hoáº·c báº¥m Ä‘á»ƒ chÆ¡i",
    tapToPlayAgain: "Cháº¡m hoáº·c báº¥m Ä‘á»ƒ chÆ¡i láº¡i",
    best: (score: number) => `Ká»· lá»¥c: ${score}`,
    score: (score: number) => `Äiá»ƒm: ${score}`,
    timeLeft: (seconds: number) => `${seconds}s`,
    roundOver: "Háº¿t giá»!",
    newBest: "Ká»· lá»¥c má»›i!",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

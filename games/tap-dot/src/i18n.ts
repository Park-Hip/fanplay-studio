// policy-test-2
import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Tap Dot",
    loading: "LoadingÃ¢â‚¬Â¦",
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
    loading: "Ã„Âang tÃ¡ÂºÂ£iÃ¢â‚¬Â¦",
    tapToPlay: "ChÃ¡ÂºÂ¡m hoÃ¡ÂºÂ·c bÃ¡ÂºÂ¥m Ã„â€˜Ã¡Â»Æ’ chÃ†Â¡i",
    tapToPlayAgain: "ChÃ¡ÂºÂ¡m hoÃ¡ÂºÂ·c bÃ¡ÂºÂ¥m Ã„â€˜Ã¡Â»Æ’ chÃ†Â¡i lÃ¡ÂºÂ¡i",
    best: (score: number) => `KÃ¡Â»Â· lÃ¡Â»Â¥c: ${score}`,
    score: (score: number) => `Ã„ÂiÃ¡Â»Æ’m: ${score}`,
    timeLeft: (seconds: number) => `${seconds}s`,
    roundOver: "HÃ¡ÂºÂ¿t giÃ¡Â»Â!",
    newBest: "KÃ¡Â»Â· lÃ¡Â»Â¥c mÃ¡Â»â€ºi!",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

// policy-test-3
import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Tap Dot",
    loading: "LoadingÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦",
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
    loading: "Ãƒâ€žÃ‚Âang tÃƒÂ¡Ã‚ÂºÃ‚Â£iÃƒÂ¢Ã¢â€šÂ¬Ã‚Â¦",
    tapToPlay:
      "ChÃƒÂ¡Ã‚ÂºÃ‚Â¡m hoÃƒÂ¡Ã‚ÂºÃ‚Â·c bÃƒÂ¡Ã‚ÂºÃ‚Â¥m Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã†â€™ chÃƒâ€ Ã‚Â¡i",
    tapToPlayAgain:
      "ChÃƒÂ¡Ã‚ÂºÃ‚Â¡m hoÃƒÂ¡Ã‚ÂºÃ‚Â·c bÃƒÂ¡Ã‚ÂºÃ‚Â¥m Ãƒâ€žÃ¢â‚¬ËœÃƒÂ¡Ã‚Â»Ã†â€™ chÃƒâ€ Ã‚Â¡i lÃƒÂ¡Ã‚ÂºÃ‚Â¡i",
    best: (score: number) => `KÃƒÂ¡Ã‚Â»Ã‚Â· lÃƒÂ¡Ã‚Â»Ã‚Â¥c: ${score}`,
    score: (score: number) => `Ãƒâ€žÃ‚ÂiÃƒÂ¡Ã‚Â»Ã†â€™m: ${score}`,
    timeLeft: (seconds: number) => `${seconds}s`,
    roundOver: "HÃƒÂ¡Ã‚ÂºÃ‚Â¿t giÃƒÂ¡Ã‚Â»Ã‚Â!",
    newBest: "KÃƒÂ¡Ã‚Â»Ã‚Â· lÃƒÂ¡Ã‚Â»Ã‚Â¥c mÃƒÂ¡Ã‚Â»Ã¢â‚¬Âºi!",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

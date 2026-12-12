import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Game Shell",
    loading: "Loading…",
    ready: "Ready - implement gameplay from BRIEF.md",
  },
  vi: {
    title: "Game Shell",
    loading: "Đang tải…",
    ready: "Sẵn sàng - triển khai gameplay theo BRIEF.md",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

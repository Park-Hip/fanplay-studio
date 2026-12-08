import type { Language } from "./kit.ts";

const STRINGS = {
  en: {
    title: "Diều Giấy",
    loading: "Loading…",
    ready: "Ready — implement gameplay from BRIEF.md",
  },
  vi: {
    title: "Diều Giấy",
    loading: "Đang tải…",
    ready: "Sẵn sàng — triển khai gameplay theo BRIEF.md",
  },
} satisfies Record<Language, unknown>;

export type Strings = (typeof STRINGS)["en"];

export function stringsFor(language: Language): Strings {
  return STRINGS[language];
}

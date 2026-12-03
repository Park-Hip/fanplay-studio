import { describe, expect, it } from "vitest";
import { resolveLanguage } from "./language.ts";

describe("resolveLanguage", () => {
  const supported = ["en", "vi", "pt-BR"] as const;

  it.each([
    ["vi", "vi"],
    ["VI-vn", "vi"],
    ["en-GB", "en"],
    ["pt-BR", "pt-BR"],
    ["pt-PT", "pt-BR"],
    ["es-419", "en"],
    ["", "en"],
  ])("resolves %j to %j", (requested, expected) => {
    expect(resolveLanguage(requested, supported)).toBe(expected);
  });
});

import { describe, expect, it } from "vitest";
import { LOCKED_FILES, mayWrite, parsePorcelainZ } from "./ownership.ts";

describe("mayWrite", () => {
  it("gives each artifact a single writer and no one the locked files", () => {
    expect(mayWrite("design-agent", "GAME_DESIGN.md")).toBe(true);
    expect(mayWrite("design-agent", "design/spec.json")).toBe(true);
    expect(mayWrite("design-agent", "src/main.ts")).toBe(false);
    expect(mayWrite("design-agent", "art/reference/main.png")).toBe(false);
    expect(mayWrite("design-agent", "art/crops/lamp.png")).toBe(false);
    expect(mayWrite("design-agent", "public/generated/manifest.json")).toBe(false);
    expect(mayWrite("design-agent", "public/generated/lamp.png")).toBe(false);
    expect(mayWrite("implement-agent", "src/scenes/play-scene.ts")).toBe(true);
    expect(mayWrite("implement-agent", "e2e/gameplay.spec.ts")).toBe(true);
    expect(mayWrite("implement-agent", "public/index.css")).toBe(true);
    expect(mayWrite("implement-agent", "art/reference/main.png")).toBe(false);
    expect(mayWrite("implement-agent", "art/crops/lamp.png")).toBe(false);
    expect(mayWrite("implement-agent", "public/generated/manifest.json")).toBe(false);
    expect(mayWrite("implement-agent", "public/generated/lamp.png")).toBe(false);
    expect(mayWrite("implement-agent", "design/spec.json")).toBe(false);
    expect(mayWrite("implement-agent", "PROMPT.md")).toBe(false);
    expect(mayWrite("critic-agent", "src/main.ts")).toBe(false);
    for (const file of LOCKED_FILES) {
      expect(mayWrite("implement-agent", file)).toBe(false);
      expect(mayWrite("design-agent", file)).toBe(false);
    }
  });
});

describe("parsePorcelainZ", () => {
  it("keeps the leading status column and skips a rename's old path", () => {
    expect(parsePorcelainZ(" M a.ts\0?? dir/b.ts\0R  new.ts\0old.ts\0")).toEqual([
      "a.ts",
      "dir/b.ts",
      "new.ts",
    ]);
  });
});

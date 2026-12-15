import { existsSync, readFileSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.ts";
import { freeSlug, scaffoldGame, slugify } from "./scaffold.ts";

describe("slugify", () => {
  it("turns Vietnamese titles into safe slugs", () => {
    expect(slugify("Chuyển Đèn")).toBe("chuyen-den");
    expect(slugify("  Ý tưởng: Mèo bắt chuột!! ")).toBe("y-tuong-meo-bat-chuot");
    expect(slugify("!!!")).toBe("game");
    expect(slugify("a".repeat(50)).length).toBe(32);
  });

  it("finds the first free slug", () => {
    expect(freeSlug("lamp", new Set())).toBe("lamp");
    expect(freeSlug("lamp", new Set(["lamp", "lamp-2"]))).toBe("lamp-3");
  });
});

describe("scaffoldGame", () => {
  it("copies the template without build output and writes only pipeline-owned files", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-scaffold-"));
    const dir = await scaffoldGame(
      "lamp-turn",
      "  # Đèn\n\nXoay ô.  ",
      path.join(root, "lamp-turn"),
    );
    expect(readFileSync(path.join(dir, "PROMPT.md"), "utf8")).toBe("# Đèn\n\nXoay ô.\n");
    expect(
      (JSON.parse(readFileSync(path.join(dir, "package.json"), "utf8")) as { name: string }).name,
    ).toBe("@fanplay/game-lamp-turn");
    expect(readFileSync(path.join(dir, "index.html"), "utf8")).toContain(
      "<title>lamp-turn</title>",
    );
    for (const generated of ["node_modules", "dist", "test-results"])
      expect(existsSync(path.join(dir, generated))).toBe(false);
    await expect(scaffoldGame("lamp-turn", "x", dir)).rejects.toThrow(/already exists/);
    await expect(scaffoldGame("Bad Slug", "x", path.join(root, "bad"))).rejects.toThrow(
      /not a valid slug/,
    );
    await rm(root, { recursive: true, force: true });
  });
});

describe("loadConfig", () => {
  it("reads fanplay.config.json", () => {
    const config = loadConfig();
    expect(config.pipeline.maxRepairRounds).toBeGreaterThan(0);
    expect(config.agents["implement-agent"].timeoutMinutes).toBeGreaterThan(0);
  });
});

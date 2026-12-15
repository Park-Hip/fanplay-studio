import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hasSourceFiles, isSourceRelativePath, listSourceGames } from "./game-inventory.ts";

async function writeFixtureFile(dir: string, relative: string): Promise<void> {
  const file = path.join(dir, relative);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, "// fixture\n");
}

describe("isSourceRelativePath", () => {
  it("treats ordinary game files as sources and output-only paths as not sources", () => {
    expect(isSourceRelativePath("src/main.ts")).toBe(true);
    expect(isSourceRelativePath("package.json")).toBe(true);
    expect(isSourceRelativePath("GAME_DESIGN.md")).toBe(true);
    expect(isSourceRelativePath("dist/index.html")).toBe(false);
    expect(isSourceRelativePath("node_modules/phaser/index.js")).toBe(false);
    expect(isSourceRelativePath(".factory/verify-report.json")).toBe(false);
    expect(isSourceRelativePath(".playtest/state.json")).toBe(false);
    expect(isSourceRelativePath("test-results/result.json")).toBe(false);
    expect(isSourceRelativePath("playwright-report/index.html")).toBe(false);
    expect(isSourceRelativePath("")).toBe(false);
  });
});

describe("hasSourceFiles and listSourceGames", () => {
  it("finds a valid game, keeps a game missing package.json, and drops an output-only directory", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-inventory-"));
    try {
      const gamesDir = path.join(root, "games");
      const valid = path.join(gamesDir, "valid-game");
      const broken = path.join(gamesDir, "broken-game");
      const outputOnly = path.join(gamesDir, "output-only");
      const empty = path.join(gamesDir, "empty-game");

      // A valid game: sources at the top level and below it.
      await writeFixtureFile(valid, "package.json");
      await writeFixtureFile(valid, "src/main.ts");
      await writeFixtureFile(valid, "dist/index.html");

      // A broken game: package.json is gone, but its own sources remain, so no
      // package.json-only filter may drop it from a gate.
      await writeFixtureFile(broken, "src/main.ts");
      await writeFixtureFile(broken, "vite.config.ts");
      await writeFixtureFile(broken, "node_modules/phaser/index.js");

      // A leftover directory holding only build output, dependencies and evidence.
      await writeFixtureFile(outputOnly, "dist/index.html");
      await writeFixtureFile(outputOnly, "node_modules/phaser/index.js");
      await writeFixtureFile(outputOnly, ".factory/verify-report.json");
      await writeFixtureFile(outputOnly, ".playtest/state.json");
      await writeFixtureFile(outputOnly, "test-results/result.json");
      await writeFixtureFile(outputOnly, "playwright-report/index.html");

      await mkdir(empty, { recursive: true });

      expect(await hasSourceFiles(valid)).toBe(true);
      expect(await hasSourceFiles(broken)).toBe(true);
      expect(await hasSourceFiles(outputOnly)).toBe(false);
      expect(await hasSourceFiles(empty)).toBe(false);
      expect(await hasSourceFiles(path.join(gamesDir, "missing-game"))).toBe(false);

      expect(await listSourceGames(gamesDir)).toEqual([broken, valid]);
      expect(await listSourceGames(path.join(root, "no-games"))).toEqual([]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("counts a game whose only remaining source is a nested file", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-inventory-"));
    try {
      const gameDir = path.join(root, "nested-game");
      await writeFixtureFile(gameDir, "e2e/playthrough.spec.ts");
      await writeFixtureFile(gameDir, "dist/index.html");
      expect(await hasSourceFiles(gameDir)).toBe(true);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

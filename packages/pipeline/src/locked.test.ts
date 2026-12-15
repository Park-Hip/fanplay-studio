import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listSourceGames } from "./game-inventory.ts";
import { lockedFileProblems } from "./locked.ts";
import { GAMES_DIR, TEMPLATE_DIR } from "./paths.ts";
import { scaffoldGame } from "./scaffold.ts";

describe("lockedFileProblems", () => {
  it("keeps every source game's locked files identical to templates/game (the CI gate for rule 3)", async () => {
    // Only directories holding source data are games for this gate: a leftover folder
    // with nothing but build output, dependencies or evidence has no locked files to
    // keep identical, while a damaged game with sources left is still checked below.
    for (const dir of await listSourceGames(GAMES_DIR)) {
      expect(await lockedFileProblems(dir, TEMPLATE_DIR), path.basename(dir)).toEqual([]);
    }
  });

  it("accepts a fresh scaffold and reports an edited or missing locked file", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-locked-"));
    const dir = await scaffoldGame(
      "lamp-turn",
      "# Lamp\n\nRotate tiles.",
      path.join(root, "lamp-turn"),
    );
    expect(await lockedFileProblems(dir, TEMPLATE_DIR)).toEqual([]);
    await writeFile(path.join(dir, "e2e", "playthrough.spec.ts"), "// gone\n");
    await rm(path.join(dir, "vite.config.ts"));
    expect(await lockedFileProblems(dir, TEMPLATE_DIR)).toEqual([
      "e2e/playthrough.spec.ts differs from templates/game; locked files may not change",
      "vite.config.ts is missing; restore it from templates/game",
    ]);
    await rm(root, { recursive: true, force: true });
  });

  it("still gates a broken source game missing package.json and a locked file, ignoring an output-only leftover", async () => {
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-locked-"));
    try {
      const gamesDir = path.join(root, "games");
      await mkdir(gamesDir, { recursive: true });
      const broken = await scaffoldGame(
        "broken-game",
        "# Broken\n\nRotate tiles.",
        path.join(gamesDir, "broken-game"),
      );
      await rm(path.join(broken, "package.json"));
      await rm(path.join(broken, "vite.config.ts"));

      // A leftover folder from an older run: only build output, dependencies and evidence.
      const leftover = path.join(gamesDir, "old-game");
      for (const relative of [
        "dist/index.html",
        "node_modules/phaser/index.js",
        ".factory/verify-report.json",
      ]) {
        const file = path.join(leftover, relative);
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, "leftover\n");
      }

      expect(await listSourceGames(gamesDir)).toEqual([broken]);
      expect(await lockedFileProblems(broken, TEMPLATE_DIR)).toEqual([
        "package.json is missing; restore it from templates/game",
        "vite.config.ts is missing; restore it from templates/game",
      ]);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

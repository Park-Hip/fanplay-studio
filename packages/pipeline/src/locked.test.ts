import { existsSync } from "node:fs";
import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { lockedFileProblems } from "./locked.ts";
import { GAMES_DIR, TEMPLATE_DIR } from "./paths.ts";
import { scaffoldGame } from "./scaffold.ts";

describe("lockedFileProblems", () => {
  it("keeps every game's locked files identical to templates/game (the CI gate for rule 3)", async () => {
    const games = existsSync(GAMES_DIR) ? await readdir(GAMES_DIR, { withFileTypes: true }) : [];
    for (const entry of games.filter((game) => game.isDirectory())) {
      expect(
        await lockedFileProblems(path.join(GAMES_DIR, entry.name), TEMPLATE_DIR),
        entry.name,
      ).toEqual([]);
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
});

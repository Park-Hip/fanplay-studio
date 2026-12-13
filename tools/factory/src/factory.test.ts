import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { hashDirectory } from "./hash.ts";
import { createGame, shouldCopy } from "./new-game.ts";
import { packageGame } from "./package-game.ts";
import { checkContractWrappers } from "./pr-policy.ts";
import { createTemplate, markVerified, put } from "./test-fixtures.ts";
import type { VerifyReport } from "./verify.ts";
import { assertSlug, listGames, TEMPLATE_DIR, UsageError } from "./workspace.ts";

let work: string;
let template: string;

async function newGame(slug = "cho-dem"): Promise<string> {
  const target = path.join(work, "games", slug);
  await createGame({ slug, title: "Chợ Đêm", templateDir: template, targetDir: target });
  return target;
}

beforeEach(async () => {
  work = await mkdtemp(path.join(tmpdir(), "factory-test-"));
  template = await createTemplate(path.join(work, "template"));
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("assertSlug", () => {
  it.each(["star-catcher", "cho-dem-rush", "abc", "game2"])("accepts %s", (slug) => {
    expect(() => {
      assertSlug(slug);
    }).not.toThrow();
  });

  it.each([
    "",
    "ab",
    "Star",
    "star_catcher",
    "-star",
    "star-",
    "star--catcher",
    "2048",
    "a".repeat(41),
  ])("rejects %j", (slug) => {
    expect(() => {
      assertSlug(slug);
    }).toThrow(UsageError);
  });
});

describe("createGame", () => {
  it("copies the template without build output and records the game", async () => {
    const target = path.join(work, "games", "cho-dem");
    await createGame({
      slug: "cho-dem",
      title: "Chợ Đêm <Rush>",
      templateDir: template,
      targetDir: target,
      now: new Date("2026-12-02T00:00:00Z"),
    });

    const pkg = JSON.parse(await readFile(path.join(target, "package.json"), "utf8")) as Record<
      string,
      unknown
    >;
    expect(pkg.name).toBe("@fanplay/game-cho-dem");
    expect(await readFile(path.join(target, "index.html"), "utf8")).toContain(
      "<title>Chợ Đêm &lt;Rush&gt;</title>",
    );
    expect(JSON.parse(await readFile(path.join(target, "game.json"), "utf8"))).toEqual({
      slug: "cho-dem",
      title: "Chợ Đêm <Rush>",
      status: "draft",
      template: "template",
      createdAt: "2026-12-02T00:00:00.000Z",
      channel: null,
    });
    expect(await readFile(path.join(target, "BRIEF.md"), "utf8")).toMatch(
      /^# Brief: Chợ Đêm <Rush>\n/,
    );
    const strings = await readFile(path.join(target, "src", "i18n.ts"), "utf8");
    expect(strings.match(/title: .*/g)).toEqual([
      'title: "Chợ Đêm <Rush>",',
      'title: "Chợ Đêm <Rush>",',
    ]);
    expect(strings).toContain('loading: "Đang tải…",');
    expect(await checkContractWrappers(target, template)).toEqual([]);
    await expect(readFile(path.join(target, "dist", "index.html"))).rejects.toThrow();
    await expect(readFile(path.join(target, "node_modules", "x", "index.js"))).rejects.toThrow();
  });

  it("scaffolds from templates/game-shell with placeholder levels, playthrough wrapper and no gameplay.spec.ts", async () => {
    const target = path.join(work, "games", "smoke-shell");
    await createGame({
      slug: "smoke-shell",
      title: "Smoke Shell",
      targetDir: target,
      now: new Date("2026-12-06T00:00:00Z"),
    });

    expect(existsSync(path.join(target, "e2e", "gameplay.spec.ts"))).toBe(false);
    expect(existsSync(path.join(target, "e2e", "playthrough.spec.ts"))).toBe(true);
    expect(await readFile(path.join(target, "e2e", "playthrough.spec.ts"), "utf8")).toBe(
      await readFile(path.join(TEMPLATE_DIR, "e2e", "playthrough.spec.ts"), "utf8"),
    );
    expect(existsSync(path.join(target, "src", "data", "levels.ts"))).toBe(true);
    expect(await readFile(path.join(target, "src", "data", "levels.ts"), "utf8")).toContain(
      "solution:",
    );
    expect(existsSync(path.join(target, "src", "test-hooks.ts"))).toBe(false);
    expect(existsSync(path.join(target, "e2e", "fake-sdk.ts"))).toBe(false);
    expect(existsSync(path.join(target, "e2e", "fixtures.ts"))).toBe(false);
    expect(await checkContractWrappers(target, TEMPLATE_DIR)).toEqual([]);
    expect(JSON.parse(await readFile(path.join(target, "game.json"), "utf8"))).toMatchObject({
      slug: "smoke-shell",
      title: "Smoke Shell",
      template: "game-shell",
    });
  });

  it("refuses to overwrite an existing game", async () => {
    await newGame();
    await expect(newGame()).rejects.toThrow(/already exists/);
  });

  it("requires a title", async () => {
    await expect(
      createGame({
        slug: "cho-dem",
        title: "  ",
        templateDir: template,
        targetDir: path.join(work, "g"),
      }),
    ).rejects.toThrow(/title/);
  });

  it("skips build output, dependencies and evidence at any depth", () => {
    expect(shouldCopy("src/main.ts")).toBe(true);
    expect(shouldCopy("distance/notes.md")).toBe(true);
    expect(shouldCopy("dist/index.html")).toBe(false);
    expect(shouldCopy(path.join("e2e", "test-results", "a.png"))).toBe(false);
    expect(shouldCopy(".factory/verify-report.json")).toBe(false);
  });
});

describe("listGames", () => {
  it("lists folders with a game.json, sorted, and nothing when games/ is missing", async () => {
    const games = path.join(work, "games");
    expect(await listGames(games)).toEqual([]);
    await newGame("zeta-run");
    await newGame("alpha-run");
    await put(games, { "notes/readme.md": "not a game" });
    expect(await listGames(games)).toEqual(["alpha-run", "zeta-run"]);
  });
});

describe("checkContractWrappers", () => {
  it("reports modified and missing thin contract wrappers", async () => {
    const game = await newGame();
    await writeFile(path.join(game, "e2e/contract.spec.ts"), "// weakened\n");
    await rm(path.join(game, "playwright.config.ts"));
    expect(await checkContractWrappers(game, template)).toEqual([
      { file: "e2e/contract.spec.ts", problem: "modified" },
      { file: "playwright.config.ts", problem: "missing" },
    ]);
  });

  it("requires the playthrough wrapper for new games but exempts legacy tap-dot and color-slide", async () => {
    for (const slug of ["tap-dot", "color-slide"]) {
      const legacy = path.join(work, "games", slug);
      await createGame({
        slug,
        title: slug,
        targetDir: legacy,
        now: new Date("2026-12-06T00:00:00Z"),
      });
      await rm(path.join(legacy, "e2e", "playthrough.spec.ts"));
      expect(await checkContractWrappers(legacy, TEMPLATE_DIR)).toEqual([]);
    }

    const modern = path.join(work, "games", "probe-shell");
    await createGame({
      slug: "probe-shell",
      title: "Probe Shell",
      targetDir: modern,
      now: new Date("2026-12-06T00:00:00Z"),
    });
    await rm(path.join(modern, "e2e", "playthrough.spec.ts"));
    expect(await checkContractWrappers(modern, TEMPLATE_DIR)).toEqual([
      { file: "e2e/playthrough.spec.ts", problem: "missing" },
    ]);
  });

  it("ignores line-ending differences", async () => {
    const game = await newGame();
    await writeFile(path.join(game, "playwright.config.ts"), "// playwright.config.ts\r\n");
    expect(await checkContractWrappers(game, template)).toEqual([]);
  });
});

describe("hashDirectory", () => {
  it("changes when a file is renamed, even with the same content", async () => {
    const dir = path.join(work, "h");
    await put(dir, { "a.js": "x" });
    const before = await hashDirectory(dir);
    await rm(path.join(dir, "a.js"));
    await put(dir, { "b.js": "x" });
    expect(await hashDirectory(dir)).not.toBe(before);
  });
});

describe("packageGame", () => {
  async function verifiedGame(overrides: Partial<VerifyReport> = {}): Promise<string> {
    const game = await newGame();
    await markVerified(game, overrides);
    return game;
  }

  it("zips the verified build", async () => {
    const zip = await packageGame(await verifiedGame(), "cho-dem");
    expect(path.basename(zip)).toBe("cho-dem-abcdef1.zip");
    const files = unzipSync(new Uint8Array(await readFile(zip)));
    expect(Object.keys(files).sort()).toEqual(["assets/index.js", "index.html"]);
  });

  it("names the zip after the source hash when the build had uncommitted changes", async () => {
    const zip = await packageGame(await verifiedGame({ dirty: true }), "cho-dem");
    expect(path.basename(zip)).toMatch(/^cho-dem-src-[0-9a-f]{7}\.zip$/);
  });

  it("refuses an unverified game", async () => {
    await expect(packageGame(await newGame(), "cho-dem")).rejects.toThrow(/No verification/);
  });

  it("refuses a failed verification", async () => {
    const game = await verifiedGame({ verdict: "FAIL", reason: "e2e failed." });
    await expect(packageGame(game, "cho-dem")).rejects.toThrow(/FAIL: e2e failed/);
  });

  it("refuses when sources changed after verification", async () => {
    const game = await verifiedGame();
    await put(game, { "src/main.ts": "export const changed = true;\n" });
    await expect(packageGame(game, "cho-dem")).rejects.toThrow(/changed after it was verified/);
  });

  it("refuses when the build changed after verification", async () => {
    const game = await verifiedGame();
    await put(game, { "dist/assets/index.js": "tampered()" });
    await expect(packageGame(game, "cho-dem")).rejects.toThrow(/differs from the verified build/);
  });

  it("refuses a --fast verification report until full verify runs", async () => {
    const game = await verifiedGame({ mode: "fast" });
    await expect(packageGame(game, "cho-dem")).rejects.toThrow(/--fast mode \(1 viewport only\)/);
  });
});

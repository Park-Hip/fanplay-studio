import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { unzipSync } from "fflate";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkContract, CONTRACT_FILES } from "./contract.ts";
import { hashDirectory, hashSources } from "./hash.ts";
import { createGame, shouldCopy } from "./new-game.ts";
import { packageGame } from "./package-game.ts";
import { formatVerifyReport, reportPath, type VerifyReport } from "./verify.ts";
import { assertSlug, UsageError } from "./workspace.ts";

let work: string;
let template: string;

async function put(root: string, files: Record<string, string>): Promise<void> {
  for (const [file, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), content);
  }
}

async function newGame(slug = "cho-dem"): Promise<string> {
  const target = path.join(work, "games", slug);
  await createGame({ slug, title: "Chợ Đêm", templateDir: template, targetDir: target });
  return target;
}

beforeEach(async () => {
  work = await mkdtemp(path.join(tmpdir(), "factory-test-"));
  template = path.join(work, "template");
  await put(template, {
    "package.json": JSON.stringify({ name: "@fanplay/template-phaser", private: true }),
    "index.html": "<!doctype html><title>Star Catcher</title>",
    "src/main.ts": "export {};\n",
    "dist/index.html": "stale build",
    "node_modules/x/index.js": "dependency",
    ...Object.fromEntries(CONTRACT_FILES.map((file) => [file, `// ${file}\n`])),
  });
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
    expect(await checkContract(target, template)).toEqual([]);
    await expect(readFile(path.join(target, "dist", "index.html"))).rejects.toThrow();
    await expect(readFile(path.join(target, "node_modules", "x", "index.js"))).rejects.toThrow();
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

describe("checkContract", () => {
  it("reports modified and missing contract files", async () => {
    const game = await newGame();
    await writeFile(path.join(game, "e2e/contract.spec.ts"), "// weakened\n");
    await rm(path.join(game, "src/test-hooks.ts"));
    expect(await checkContract(game, template)).toEqual([
      { file: "src/test-hooks.ts", problem: "missing" },
      { file: "e2e/contract.spec.ts", problem: "modified" },
    ]);
  });

  it("ignores line-ending differences", async () => {
    const game = await newGame();
    await writeFile(path.join(game, "e2e/fixtures.ts"), "// e2e/fixtures.ts\r\n");
    expect(await checkContract(game, template)).toEqual([]);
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
    await put(game, { "dist/index.html": "<!doctype html>", "dist/assets/index.js": "run()" });
    const report: VerifyReport = {
      verdict: "PASS",
      reason: null,
      game: "cho-dem",
      verifiedAt: "2026-12-02T00:00:00.000Z",
      commit: "abcdef1234567",
      dirty: false,
      sourceHash: await hashSources(game),
      distHash: await hashDirectory(path.join(game, "dist")),
      steps: [],
      evidence: [],
      ...overrides,
    };
    await mkdir(path.dirname(reportPath(game, "json")), { recursive: true });
    await writeFile(reportPath(game, "json"), JSON.stringify(report));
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
});

describe("formatVerifyReport", () => {
  it("shows the verdict, the failing step's output and the evidence", () => {
    const text = formatVerifyReport({
      verdict: "FAIL",
      reason: "e2e failed with exit code 1.",
      game: "cho-dem",
      verifiedAt: "2026-12-02T00:00:00.000Z",
      commit: "abcdef1234567",
      dirty: true,
      sourceHash: "0123456789abcdef",
      distHash: null,
      steps: [
        {
          name: "build",
          command: "pnpm run build",
          exitCode: 0,
          durationMs: 1200,
          outputTail: "ok",
        },
        {
          name: "e2e",
          command: "pnpm run test:e2e",
          exitCode: 1,
          durationMs: 9000,
          outputTail: "1 failed",
        },
      ],
      evidence: ["test-results/a/test-finished-1.png"],
    });
    expect(text).toContain("## Verify: cho-dem → FAIL");
    expect(text).toContain("abcdef1234567 (with uncommitted changes)");
    expect(text).toContain("| e2e | `pnpm run test:e2e` | 1 | 9.0s |");
    expect(text).toContain("### Output of e2e\n\n```\n1 failed\n```");
    expect(text).toContain("- test-results/a/test-finished-1.png");
  });
});

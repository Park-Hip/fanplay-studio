import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";
import { buildCiE2eCommand, classifyCiScope, resolveCiScope } from "./ci-scope.ts";

const exec = promisify(execFile);
const EXISTING_GAMES = ["alpha-run", "tap-dot", "zeta-run"];

let tempDirs: string[] = [];

afterEach(async () => {
  await Promise.all(tempDirs.map((dir) => rm(dir, { recursive: true, force: true })));
  tempDirs = [];
});

async function initTempGitRepo(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "factory-ci-scope-"));
  tempDirs.push(dir);
  await exec("git", ["init", "-b", "main"], { cwd: dir });
  await exec("git", ["config", "user.name", "Test Bot"], { cwd: dir });
  await exec("git", ["config", "user.email", "bot@example.com"], { cwd: dir });
  return dir;
}

async function writeRepoFiles(dir: string, files: Record<string, string>): Promise<void> {
  for (const [relPath, content] of Object.entries(files)) {
    const fullPath = path.join(dir, relPath);
    await mkdir(path.dirname(fullPath), { recursive: true });
    await writeFile(fullPath, content);
  }
}

async function commitAll(dir: string, message: string): Promise<string> {
  await exec("git", ["add", "-A"], { cwd: dir });
  await exec("git", ["commit", "-m", message], { cwd: dir });
  return (await exec("git", ["rev-parse", "HEAD"], { cwd: dir })).stdout.trim();
}

describe("classifyCiScope", () => {
  it("filters to a single game when only files under games/<slug>/ change", () => {
    const scope = classifyCiScope({
      eventName: "pull_request",
      base: "abc1234",
      changedFiles: [
        "games/tap-dot/src/scenes/play-scene.ts",
        "games/tap-dot/e2e/gameplay.spec.ts",
        "games/tap-dot/.factory/verify-report.md",
      ],
      existingGames: EXISTING_GAMES,
    });
    expect(scope).toEqual({
      mode: "games",
      slugs: ["tap-dot"],
      command: "pnpm --workspace-concurrency=1 --filter ./games/tap-dot run test:e2e",
      reason: "only game files changed: tap-dot",
    });
  });

  it("filters to the game when games/<slug>/ changes alongside pnpm-lock.yaml", () => {
    const scope = classifyCiScope({
      base: "abc1234",
      changedFiles: ["games/tap-dot/package.json", "pnpm-lock.yaml"],
      existingGames: EXISTING_GAMES,
    });
    expect(scope.mode).toBe("games");
    expect(scope.slugs).toEqual(["tap-dot"]);
  });

  it("filters to sorted slugs when multiple existing games change", () => {
    const scope = classifyCiScope({
      eventName: "pull_request",
      base: "abc1234",
      changedFiles: [
        "games/zeta-run/src/main.ts",
        "games\\alpha-run\\e2e\\gameplay.spec.ts",
        "pnpm-lock.yaml",
      ],
      existingGames: EXISTING_GAMES,
    });
    expect(scope).toEqual({
      mode: "games",
      slugs: ["alpha-run", "zeta-run"],
      command:
        "pnpm --workspace-concurrency=1 --filter ./games/alpha-run --filter ./games/zeta-run run test:e2e",
      reason: "only game files changed: alpha-run, zeta-run",
    });
  });

  it.each([
    ["deleted game folder", ["games/removed-game/src/main.ts"]],
    ["mixed existing and deleted game", ["games/tap-dot/src/main.ts", "games/removed-game/a.ts"]],
    ["invalid slug folder", ["games/Bad_Slug/src/main.ts"]],
    ["file directly under games/", ["games/README.md"]],
    ["only pnpm-lock.yaml", ["pnpm-lock.yaml"]],
    ["empty diff", []],
    ["path traversal segment", ["games/tap-dot/../eslint.config.js"]],
  ])("falls back to full run on %s", (_label, changedFiles) => {
    const scope = classifyCiScope({
      eventName: "pull_request",
      base: "abc1234",
      changedFiles,
      existingGames: EXISTING_GAMES,
    });
    expect(scope.mode).toBe("all");
    expect(scope.slugs).toEqual([]);
    expect(scope.command).toBe("pnpm test:e2e");
  });

  it.each([
    "templates/game-shell/src/main.ts",
    "packages/playables-e2e/src/contract.ts",
    "packages/playables-kit/src/test-hooks.ts",
    "packages/playables-kit/src/index.ts",
    "packages/readiness-check/src/index.ts",
    "tools/factory/src/cli.ts",
    "eslint.config.js",
    "package.json",
    ".github/workflows/ci.yml",
    "tsconfig.base.json",
    "docs/factory/versions/v0.2/plan.md",
    "AGENTS.md",
  ])("runs full E2E when shared or root file %s changes", (sharedFile) => {
    const solo = classifyCiScope({
      eventName: "pull_request",
      base: "abc1234",
      changedFiles: [sharedFile],
      existingGames: EXISTING_GAMES,
    });
    expect(solo.mode).toBe("all");

    const mixed = classifyCiScope({
      eventName: "pull_request",
      base: "abc1234",
      changedFiles: ["games/tap-dot/src/main.ts", sharedFile],
      existingGames: EXISTING_GAMES,
    });
    expect(mixed.mode).toBe("all");
    expect(mixed.slugs).toEqual([]);
  });

  it("runs full E2E on push events or missing/zero base refs", () => {
    for (const eventName of ["push", "workflow_dispatch", ""]) {
      const scope = classifyCiScope({
        eventName,
        base: "abc1234",
        changedFiles: ["games/tap-dot/src/main.ts"],
        existingGames: EXISTING_GAMES,
      });
      expect(scope.mode).toBe("all");
    }

    for (const base of [undefined, "", "   ", "0000000000000000000000000000000000000000"]) {
      const scope = classifyCiScope({
        eventName: "pull_request",
        base,
        changedFiles: ["games/tap-dot/src/main.ts"],
        existingGames: EXISTING_GAMES,
      });
      expect(scope.mode).toBe("all");
    }
  });

  it("builds full command when slug list is empty", () => {
    expect(buildCiE2eCommand([])).toBe("pnpm test:e2e");
  });
});

describe("resolveCiScope (git integration)", () => {
  it("isolates PR branch changes with three-dot diff even after base advances", async () => {
    const repo = await initTempGitRepo();
    await writeRepoFiles(repo, {
      "games/tap-dot/game.json": '{"slug":"tap-dot"}\n',
      "games/tap-dot/src/main.ts": "export const v = 1;\n",
      "games/star-dash/game.json": '{"slug":"star-dash"}\n',
      "packages/kit/index.ts": "export const kit = 1;\n",
    });
    await commitAll(repo, "initial");

    await exec("git", ["checkout", "-b", "issue/1-tap-dot"], { cwd: repo });
    await writeRepoFiles(repo, { "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    const prHead = await commitAll(repo, "update tap-dot");

    await exec("git", ["checkout", "main"], { cwd: repo });
    await writeRepoFiles(repo, { "packages/kit/index.ts": "export const kit = 2;\n" });
    const mainHead = await commitAll(repo, "advance main shared file");

    const scope = await resolveCiScope({
      eventName: "pull_request",
      base: mainHead,
      head: prHead,
      cwd: repo,
    });
    expect(scope.mode).toBe("games");
    expect(scope.slugs).toEqual(["tap-dot"]);
  });

  it("falls back to full E2E when a file is moved out of shared code or a game is deleted", async () => {
    const repo = await initTempGitRepo();
    await writeRepoFiles(repo, {
      "games/tap-dot/game.json": '{"slug":"tap-dot"}\n',
      "games/old-game/game.json": '{"slug":"old-game"}\n',
      "packages/kit/helper.ts": "export const shared = true;\n",
    });
    const base = await commitAll(repo, "initial");

    await exec("git", ["mv", "packages/kit/helper.ts", "games/tap-dot/helper.ts"], { cwd: repo });
    const renameHead = await commitAll(repo, "move shared helper into game");
    const renameScope = await resolveCiScope({ base, head: renameHead, cwd: repo });
    expect(renameScope.mode).toBe("all");

    await rm(path.join(repo, "games/old-game"), { recursive: true, force: true });
    const deleteHead = await commitAll(repo, "delete old-game");
    const deleteScope = await resolveCiScope({ base: renameHead, head: deleteHead, cwd: repo });
    expect(deleteScope.mode).toBe("all");
  });

  it("falls back to full E2E on push event, missing base, or unknown git ref", async () => {
    const repo = await initTempGitRepo();
    await writeRepoFiles(repo, { "games/tap-dot/game.json": '{"slug":"tap-dot"}\n' });
    const head = await commitAll(repo, "initial");

    expect((await resolveCiScope({ eventName: "push", base: head, cwd: repo })).mode).toBe("all");
    expect((await resolveCiScope({ cwd: repo })).mode).toBe("all");
    expect((await resolveCiScope({ base: "deadbeef", head, cwd: repo })).mode).toBe("all");
    expect((await resolveCiScope({ base: "--bad-flag", head, cwd: repo })).mode).toBe("all");
  });
});

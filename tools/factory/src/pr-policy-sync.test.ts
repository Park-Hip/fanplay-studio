import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./github.ts";
import { checkPrPolicy } from "./pr-policy.ts";
import { syncProtectedPrefix } from "./pr-policy-git.ts";

vi.mock("./github.ts");

// These tests build real git repositories and clones; allow for a loaded machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

/**
 * ADR-010: a `sync/*` PR may only carry content from `main`. Without these rules any actor that
 * can push a branch named `sync/x` could merge game changes with a single bot approval.
 */

const exec = promisify(execFile);
const repo = "owner/fanplay";
const specTwoTests =
  'test("shows the menu", async () => {});\ntest("plays a round", async () => {});\n';
const specThreeTests = `${specTwoTests}test("clears bonus", async () => {});\n`;

async function gitIn(cwd: string, ...args: string[]): Promise<string> {
  const { stdout } = await exec(
    "git",
    [
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.com",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd },
  );
  return stdout.trim();
}

async function write(root: string, rel: string, text: string): Promise<void> {
  const full = path.join(root, rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, text, "utf8");
}

describe("pr-policy sync PRs carry only content from main (ADR-010)", () => {
  let work: string;
  let gameTip: string;

  beforeEach(async () => {
    vi.mocked(api).mockReset();
    work = await mkdtemp(path.join(tmpdir(), "fanplay-sync-"));
    await gitIn(work, "init", "-b", "game/tap-dot");
    await write(work, "games/tap-dot/e2e/gameplay.spec.ts", specTwoTests);
    await write(work, "games/tap-dot/src/main.ts", "export const v = 1;\n");
    await write(work, "games/color-slide/src/main.ts", "export const c = 1;\n");
    await write(work, "tools/a.ts", "export const a = 1;\n");
    await write(work, "docs/gone.md", "old\n");
    await gitIn(work, "add", ".");
    await gitIn(work, "commit", "-m", "base");
    const fork = await gitIn(work, "rev-parse", "HEAD");

    // main moved on: changed a tool and another game, added a tool, deleted a doc.
    await gitIn(work, "checkout", "-b", "main", fork);
    await write(work, "tools/a.ts", "export const a = 2;\n");
    await write(work, "tools/new.ts", "export const n = 1;\n");
    await write(work, "games/color-slide/src/main.ts", "export const c = 2;\n");
    await gitIn(work, "rm", "-q", "docs/gone.md");
    await gitIn(work, "add", ".");
    await gitIn(work, "commit", "-m", "main change");

    // The game branch moved on too: more tests and newer game code than main has.
    await gitIn(work, "checkout", "game/tap-dot");
    await write(work, "games/tap-dot/e2e/gameplay.spec.ts", specThreeTests);
    await write(work, "games/tap-dot/src/main.ts", "export const v = 2;\n");
    await gitIn(work, "add", ".");
    await gitIn(work, "commit", "-m", "game work");
    gameTip = await gitIn(work, "rev-parse", "HEAD");
  });

  afterEach(async () => {
    await rm(work, { recursive: true, force: true });
  });

  /** The maintainer's usual sync: merge main into a branch cut from the game tip, then `edit`. */
  async function syncHead(edit?: () => Promise<void>): Promise<string> {
    await gitIn(work, "checkout", "-B", "sync/tap-dot-main", gameTip);
    await gitIn(work, "merge", "--no-ff", "-q", "-m", "sync main", "main");
    if (edit) {
      await edit();
      await gitIn(work, "add", "-A");
      await gitIn(work, "commit", "-m", "extra");
    }
    return gitIn(work, "rev-parse", "HEAD");
  }

  const run = (headSha: string, extra: Record<string, string | undefined> = {}) =>
    checkPrPolicy({
      cwd: work,
      repo,
      baseRef: "game/tap-dot",
      headRef: "sync/tap-dot-main",
      baseSha: gameTip,
      headSha,
      body: "Đồng bộ main vào nhánh game.",
      authorLogin: "owner",
      ownerLogin: "owner",
      mainRef: "main",
      ...extra,
    });

  it("passes a plain merge of main, including another game's changes and a file deleted on main", async () => {
    const headSha = await syncHead();
    expect(await gitIn(work, "diff", "--name-only", gameTip, headSha)).toContain(
      "games/color-slide/src/main.ts",
    );
    await expect(run(headSha)).resolves.toMatchObject({ status: "passed", kind: "sync", headSha });
    expect(await gitIn(work, "ls-tree", "-r", "--name-only", headSha)).not.toContain(
      "docs/gone.md",
    );
  });

  it("rejects a sync PR that changes the target game, even to the content main has", async () => {
    const weakened = await syncHead(() =>
      write(work, "games/tap-dot/e2e/gameplay.spec.ts", specTwoTests),
    );
    await expect(run(weakened)).rejects.toThrow(/must not change game files.*gameplay\.spec\.ts/);

    // main's copy of this file is older than the game branch's: still a change to game code.
    const fromMain = await syncHead(() =>
      write(work, "games/tap-dot/src/main.ts", "export const v = 1;\n"),
    );
    await expect(run(fromMain)).rejects.toThrow(/must not change game files.*src\/main\.ts/);
  });

  it("rejects another game's files unless they are exactly main's", async () => {
    const altered = await syncHead(() =>
      write(work, "games/color-slide/src/main.ts", "export const c = 'weak';\n"),
    );
    await expect(run(altered)).rejects.toThrow(/not on main \(games\/color-slide\/src\/main\.ts\)/);
  });

  it("protects the whole games tree on the policy-test branch and fails closed on an unknown base", async () => {
    const headSha = await syncHead();
    await expect(run(headSha, { baseRef: "game/_policy-test" })).rejects.toThrow(
      /must not change game files of the target game \(games\/color-slide\/src\/main\.ts\)/,
    );
    expect(syncProtectedPrefix("game/tap-dot")).toBe("games/tap-dot/");
    expect(syncProtectedPrefix("game/_policy-test")).toBe("games/");
    for (const bad of ["game/", "main", "game/a/b", "game/../x", ""]) {
      expect(() => syncProtectedPrefix(bad), bad).toThrow();
    }
  });

  it("rejects content that differs from main: edited, added or deleted-against-main paths", async () => {
    const edited = await syncHead(() => write(work, "tools/a.ts", "export const a = 'weak';\n"));
    await expect(run(edited)).rejects.toThrow(/not on main \(tools\/a\.ts\)/);

    const added = await syncHead(() => write(work, "tools/evil.ts", "export {};\n"));
    await expect(run(added)).rejects.toThrow(/not on main \(tools\/evil\.ts\)/);

    const deleted = await syncHead(() => rm(path.join(work, "tools/a.ts")));
    await expect(run(deleted)).rejects.toThrow(/not on main \(tools\/a\.ts\)/);
  });

  it("rejects a sync branch that is not a merge of the current main tip", async () => {
    const headSha = await syncHead();
    await gitIn(work, "checkout", "main");
    await write(work, "tools/a.ts", "export const a = 3;\n");
    await gitIn(work, "add", ".");
    await gitIn(work, "commit", "-m", "main moved again");

    await expect(run(headSha)).rejects.toThrow(
      /not on main \(tools\/a\.ts\).*Merge the latest main/,
    );
  });

  it("fails closed when main cannot be read", async () => {
    const headSha = await syncHead();
    await expect(run(headSha, { mainRef: "refs/remotes/origin/absent" })).rejects.toThrow(
      /Cannot read refs\/remotes\/origin\/absent/,
    );
  });

  it("requires the author to be the repository owner, from the payload or the API", async () => {
    const headSha = await syncHead();
    await expect(run(headSha, { authorLogin: "parkhip-bot" })).rejects.toThrow(
      /opened by the repository owner \(author: parkhip-bot, owner: owner\)/,
    );
    await expect(run(headSha, { authorLogin: undefined })).rejects.toThrow(/author: unknown/);
    await expect(run(headSha, { ownerLogin: undefined })).rejects.toThrow(/owner: unknown/);
    await expect(run(headSha, { authorLogin: "OWNER" })).resolves.toMatchObject({ kind: "sync" });

    const event = (author: string) =>
      writeFile(
        path.join(work, "event.json"),
        JSON.stringify({
          repository: { full_name: repo, owner: { login: "owner" } },
          pull_request: {
            draft: false,
            user: { login: author },
            body: "Đồng bộ",
            base: { ref: "game/tap-dot", sha: gameTip, repo: { full_name: repo } },
            head: { ref: "sync/tap-dot-main", sha: headSha, repo: { full_name: repo } },
          },
        }),
        "utf8",
      );
    const fromEvent = () =>
      checkPrPolicy({
        cwd: work,
        env: {
          GITHUB_EVENT_NAME: "pull_request",
          GITHUB_EVENT_PATH: path.join(work, "event.json"),
        },
        mainRef: "main",
      });
    await event("owner");
    await expect(fromEvent()).resolves.toMatchObject({ kind: "sync" });
    await event("parkhip-bot");
    await expect(fromEvent()).rejects.toThrow(/opened by the repository owner/);

    vi.mocked(api).mockResolvedValue({
      user: { login: "parkhip-bot" },
      body: "Đồng bộ",
      draft: false,
      base: { ref: "game/tap-dot", sha: gameTip, repo: { full_name: repo } },
      head: { ref: "sync/tap-dot-main", sha: headSha, repo: { full_name: repo } },
    });
    await expect(checkPrPolicy({ cwd: work, prNumber: 7, repo, mainRef: "main" })).rejects.toThrow(
      /author: parkhip-bot, owner: owner/,
    );
  });
});

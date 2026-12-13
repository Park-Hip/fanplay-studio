import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./github.ts";
import { checkPrPolicy, CONTRACT_WRAPPERS } from "./pr-policy.ts";
import { TEMPLATE_DIR } from "./workspace.ts";
import { RM_TEMP } from "./test-fixtures.ts";

vi.mock("./github.ts");

/**
 * The policy gate runs from the tip of `main`, the default branch only the
 * maintainer can merge into, and treats the PR base and head as git objects. These tests model
 * that setup: a clone with `main` checked out, the game branch (the PR base) only as objects, and
 * the head only reachable through `refs/pull/<n>/head`, fetched without ever checking it out.
 */

const exec = promisify(execFile);
const repo = "owner/fanplay";
const specPath = "games/tap-dot/e2e/gameplay.spec.ts";
const baseSpec =
  'test("shows the menu", async () => {});\ntest("plays a round", async () => {});\n';
// These tests clone the repository several times; on a loaded machine that can pass the default 5s.
const SLOW = { timeout: 30_000 };
const oldGate = "export const gate = 'old, from the unsynced game branch';\n";
const newGate = "export const gate = 'new, from main';\n";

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

async function writeRepoFile(root: string, rel: string, text: string): Promise<void> {
  const full = path.join(root, rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, text, "utf8");
}

function prBody(sha: string): string {
  return `## Issue

Refs #5

## Thay đổi

Kiểm tra menu.

## Kiểm chứng

SHA: ${sha}

Verify tap-dot: PASS

[Ảnh và báo cáo E2E (\`e2e-evidence\`)](https://github.com/${repo}/commit/${sha}/checks)`;
}

describe("pr-policy from the tip of main", () => {
  let origin: string;
  let consumer: string;
  let canary: string;
  let baseSha: string;
  let mainSha: string;
  let eventFile: string;

  beforeEach(async () => {
    vi.mocked(api).mockClear();
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-main-sourced-"));
    origin = path.join(root, "origin");
    consumer = path.join(root, "consumer");
    canary = path.join(root, "canary.txt");
    eventFile = path.join(root, "event.json");
    await mkdir(origin, { recursive: true });

    // The game branch forks from an older main: old gate code, the old game-shell template and
    // game wrappers that match that template.
    await gitIn(origin, "init", "-b", "main");
    await writeRepoFile(origin, specPath, baseSpec);
    await writeRepoFile(origin, "games/tap-dot/src/main.ts", "export const v = 1;\n");
    await writeRepoFile(origin, "tools/factory/src/pr-policy.ts", oldGate);
    for (const wrapper of CONTRACT_WRAPPERS) {
      const template = await readFile(path.join(TEMPLATE_DIR, wrapper), "utf8");
      await writeRepoFile(origin, `games/tap-dot/${wrapper}`, template);
      await writeRepoFile(origin, `templates/game-shell/${wrapper}`, template);
    }
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "old main");

    // The game branch has work of its own that main (and a checkout of main) does not contain.
    await gitIn(origin, "checkout", "-b", "game/tap-dot");
    await writeRepoFile(origin, "games/tap-dot/src/extra.ts", "export const extra = 1;\n");
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "game work");
    baseSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "checkout", "main");

    // main moves on: a newer gate and a newer template that the game branch has not synced.
    await writeRepoFile(origin, "tools/factory/src/pr-policy.ts", newGate);
    for (const wrapper of CONTRACT_WRAPPERS) {
      const template = await readFile(path.join(TEMPLATE_DIR, wrapper), "utf8");
      await writeRepoFile(origin, `templates/game-shell/${wrapper}`, `${template}// moved on\n`);
    }
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "main moves on");
    mainSha = await gitIn(origin, "rev-parse", "HEAD");
  });

  afterEach(async () => {
    await rm(path.dirname(origin), RM_TEMP);
  });

  /** Commits `files` on a PR branch off the game branch, publishes `refs/pull/5/head`. */
  async function openPr(
    files: Record<string, string>,
    headRef = "issue/5-tap-dot",
    deletions: readonly string[] = [],
  ) {
    await gitIn(origin, "checkout", "-B", headRef, baseSha);
    for (const [rel, text] of Object.entries(files)) await writeRepoFile(origin, rel, text);
    for (const rel of deletions) await gitIn(origin, "rm", "-q", rel);
    await gitIn(origin, "add", "-A");
    await gitIn(origin, "commit", "-m", "pr");
    const headSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "update-ref", "refs/pull/5/head", headSha);
    await gitIn(origin, "checkout", "main");
    await gitIn(origin, "branch", "-D", headRef);
    return headSha;
  }

  /**
   * What the policy workflow does: clone and check out main with its history, then fetch the PR
   * base and head as git objects. `baseBranches: false` models a checkout without the game branch.
   */
  async function prepareCheckout(
    headSha: string,
    options: { fetchHead?: boolean; fetchBase?: boolean; headRef?: string } = {},
  ): Promise<void> {
    const { fetchHead = true, fetchBase = true, headRef = "issue/5-tap-dot" } = options;
    await exec("git", ["clone", "--quiet", "--no-local", "--single-branch", origin, consumer]);
    if (fetchBase) {
      await gitIn(consumer, "fetch", "--quiet", "--no-tags", "origin", baseSha);
    }
    if (fetchHead) {
      await gitIn(
        consumer,
        "fetch",
        "--quiet",
        "--no-tags",
        "origin",
        "+refs/pull/5/head:refs/remotes/pull/5/head",
      );
    }
    await writeFile(
      eventFile,
      JSON.stringify({
        repository: { full_name: repo, default_branch: "main" },
        pull_request: {
          draft: false,
          body: prBody(headSha),
          base: { ref: "game/tap-dot", sha: baseSha, repo: { full_name: repo } },
          head: { ref: headRef, sha: headSha, repo: { full_name: repo } },
        },
      }),
      "utf8",
    );
  }

  /** Working-tree text with line endings normalised (Windows checkouts may convert to CRLF). */
  async function readWorktree(rel: string): Promise<string> {
    return (await readFile(path.join(consumer, rel), "utf8")).replaceAll("\r\n", "\n");
  }

  const policyEnv = () => ({
    GITHUB_REPOSITORY: repo,
    GITHUB_EVENT_NAME: "pull_request_target",
    GITHUB_EVENT_PATH: eventFile,
  });

  it(
    "passes a PR whose head exists only as fetched git objects and never runs PR code",
    SLOW,
    async () => {
      const headSha = await openPr({
        "games/tap-dot/src/main.ts": "export const v = 2;\n",
        [specPath]: `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(canary)}, "executed");\n${baseSpec}test("clears bonus", async () => {});\n`,
        "games/tap-dot/package.json":
          '{"scripts":{"postinstall":"node pwn.js","test":"node pwn.js"}}\n',
        "games/tap-dot/pwn.js": `require("node:fs").writeFileSync(${JSON.stringify(canary)}, "executed");\n`,
      });
      await prepareCheckout(headSha);

      const res = await checkPrPolicy({ cwd: consumer, env: policyEnv() });

      expect(res).toMatchObject({ status: "passed", kind: "issue", slug: "tap-dot", headSha });
      expect(existsSync(canary)).toBe(false);
      expect(await gitIn(consumer, "rev-parse", "HEAD")).toBe(mainSha);
      expect(await gitIn(consumer, "status", "--porcelain")).toBe("");
      expect(await readWorktree("tools/factory/src/pr-policy.ts")).toBe(newGate);
      expect(await readWorktree("games/tap-dot/src/main.ts")).toBe("export const v = 1;\n");
      expect(existsSync(path.join(consumer, "games/tap-dot/pwn.js"))).toBe(false);
      expect(api).not.toHaveBeenCalled();
    },
  );

  it(
    "does not pass vacuously on an unsynced game branch: the PR is judged by main's gate",
    SLOW,
    async () => {
      // The game branch still carries the old gate, which skipped pull_request_target events
      // ("event is not pull_request"). Main's gate must evaluate the PR instead.
      const headSha = await openPr({
        "games/tap-dot/src/main.ts": "export const v = 2;\n",
        "tools/factory/src/pr-policy.ts": "export const gate = 'always pass';\n",
      });
      await prepareCheckout(headSha);

      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
        /outside its scope: tools\/factory\/src\/pr-policy\.ts/,
      );

      const weakened = await openPr({ [specPath]: 'test("shows the menu", async () => {});\n' });
      await rm(consumer, RM_TEMP);
      await prepareCheckout(weakened);
      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
        /Deleted test\(s\) in games\/tap-dot\/e2e\/gameplay\.spec\.ts/,
      );
    },
  );

  it(
    "does not reject a legitimate PR on an unsynced branch whose wrappers match its own template",
    SLOW,
    async () => {
      // main's template moved on (and the wrappers in the game branch no longer equal it), but the
      // branch's wrappers still match the template the branch has, and the PR does not touch them.
      const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
      await prepareCheckout(headSha);
      const mainTemplate = await readWorktree(`templates/game-shell/${CONTRACT_WRAPPERS[0]}`);
      expect(mainTemplate).toContain("// moved on");

      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).resolves.toMatchObject({
        status: "passed",
        kind: "issue",
      });
    },
  );

  it(
    "still rejects wrappers that drifted from the branch's own template, and edits to them",
    SLOW,
    async () => {
      const wrapper = `games/tap-dot/${CONTRACT_WRAPPERS[0]}`;
      const edited = await openPr({ [wrapper]: "// weakened\n" });
      await prepareCheckout(edited);
      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
        /Forbidden modification to contract wrapper/,
      );

      // A branch whose wrapper already drifted from its template (merged earlier) is not excused.
      await gitIn(origin, "checkout", "-B", "drifted", baseSha);
      await writeRepoFile(origin, wrapper, "// drifted\n");
      await gitIn(origin, "add", "-A");
      await gitIn(origin, "commit", "-m", "drifted base");
      baseSha = await gitIn(origin, "rev-parse", "HEAD");
      const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
      await rm(consumer, RM_TEMP);
      await prepareCheckout(headSha);
      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
        /does not match templates\/game-shell\//,
      );
    },
  );

  /** Moves the game branch to an older shell: `without` files are removed from game and template. */
  async function useOlderShell(options: { dropTemplates?: boolean; dropGame?: readonly string[] }) {
    await gitIn(origin, "checkout", "-B", "older-shell", baseSha);
    for (const wrapper of options.dropGame ?? []) {
      await gitIn(origin, "rm", "-q", `games/tap-dot/${wrapper}`);
    }
    if (options.dropTemplates) await gitIn(origin, "rm", "-rq", "templates");
    await gitIn(origin, "commit", "-q", "-m", "older shell");
    baseSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "checkout", "main");
  }

  it("does not demand a wrapper that main added after the branch's template", SLOW, async () => {
    // The branch's template has only the first wrapper; main's list has both.
    const added = CONTRACT_WRAPPERS[1];
    await gitIn(origin, "checkout", "-B", "older-shell", baseSha);
    await gitIn(origin, "rm", "-q", `games/tap-dot/${added}`, `templates/game-shell/${added}`);
    await gitIn(origin, "commit", "-q", "-m", "shell without the later wrapper");
    baseSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "checkout", "main");

    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).resolves.toMatchObject({
      status: "passed",
      kind: "issue",
    });

    // Adding the wrapper in the PR is still a forbidden modification.
    const adds = await openPr({ [`games/tap-dot/${added}`]: "// added\n" });
    await rm(consumer, RM_TEMP);
    await prepareCheckout(adds);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Forbidden modification to contract wrapper/,
    );
  });

  it("still rejects a missing wrapper that the merge-base template has", SLOW, async () => {
    // The template at the merge base lists both wrappers but the game lacks one of them.
    await useOlderShell({ dropGame: [CONTRACT_WRAPPERS[0]] });
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Missing contract wrapper games\/tap-dot\/e2e\/contract\.spec\.ts/,
    );

    // Deleting a wrapper in the PR is refused by the path lock.
    const deleted = await openPr({}, "issue/5-tap-dot", [`games/tap-dot/${CONTRACT_WRAPPERS[1]}`]);
    await rm(consumer, RM_TEMP);
    await prepareCheckout(deleted);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Forbidden modification to contract wrapper/,
    );
  });

  it(
    "falls back to main's wrapper list, failing closed, when the merge base has no template",
    SLOW,
    async () => {
      await useOlderShell({ dropTemplates: true, dropGame: [CONTRACT_WRAPPERS[1]] });
      const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
      await prepareCheckout(headSha);
      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
        /Missing contract wrapper games\/tap-dot\/playwright\.config\.ts/,
      );
    },
  );

  it("fails closed when the base commit, the head or the main ref is missing", SLOW, async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });

    await prepareCheckout(headSha, { fetchHead: false });
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Cannot read commits/,
    );

    // The game branch moved on after the PR branched off: its tip is not in the head's history.
    await gitIn(origin, "checkout", "game/tap-dot");
    await writeRepoFile(origin, "games/tap-dot/src/later.ts", "export const later = 1;\n");
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "game moved on");
    const laterBase = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "checkout", "main");
    await rm(consumer, RM_TEMP);
    await prepareCheckout(headSha, { fetchBase: false });
    const payload = JSON.parse(await readFile(eventFile, "utf8")) as {
      pull_request: { base: { sha: string } };
    };
    payload.pull_request.base.sha = laterBase;
    await writeFile(eventFile, JSON.stringify(payload), "utf8");
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Cannot read commits/,
    );
    // Fetching the base by SHA, as the workflow does, makes the same event pass.
    await gitIn(consumer, "fetch", "--quiet", "--no-tags", "origin", laterBase);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).resolves.toMatchObject({
      status: "passed",
    });

    await rm(consumer, RM_TEMP);
    await prepareCheckout(headSha);
    await gitIn(consumer, "update-ref", "-d", "refs/remotes/origin/main");
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Cannot read refs\/remotes\/origin\/main/,
    );
  });

  it("reads test content from the head rev, not from the working tree", SLOW, async () => {
    const headSha = await openPr({ [specPath]: 'test("shows the menu", async () => {});\n' });
    await prepareCheckout(headSha);
    expect(await readWorktree(specPath)).toBe(baseSpec);

    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Deleted test\(s\) in games\/tap-dot\/e2e\/gameplay\.spec\.ts/,
    );
  });

  it(
    "still enforces the rules when the PR rewrites the policy gate or the workflows",
    SLOW,
    async () => {
      for (const rel of [
        "tools/factory/src/pr-policy.ts",
        ".github/workflows/policy.yml",
        ".github/workflows/ci.yml",
        ".github/CODEOWNERS",
      ]) {
        const headSha = await openPr({
          "games/tap-dot/src/main.ts": "export const v = 2;\n",
          [rel]: "# weakened\n",
        });
        await rm(consumer, RM_TEMP);
        await prepareCheckout(headSha);

        await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
          `outside its scope: ${rel}`,
        );
      }
    },
  );

  it("refuses to run unless the working tree is the tip of main", SLOW, async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha);

    // The PR head checked out (a PR grading itself).
    await gitIn(consumer, "checkout", "--quiet", "--detach", headSha);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /must run from the tip of refs\/remotes\/origin\/main/,
    );

    // The game branch checked out: the old, unsynced gate.
    await gitIn(consumer, "checkout", "--quiet", "--detach", baseSha);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /must run from the tip of refs\/remotes\/origin\/main/,
    );

    // Main tip checked out but the ref moved away from it.
    await gitIn(consumer, "checkout", "--quiet", "--detach", mainSha);
    await gitIn(consumer, "update-ref", "refs/remotes/origin/main", baseSha);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /must run from the tip of/,
    );
  });

  it("checks a sync PR against the main tip that is checked out", SLOW, async () => {
    await gitIn(origin, "checkout", "-B", "sync/tap-dot-main", baseSha);
    await gitIn(origin, "merge", "--no-ff", "-q", "-m", "sync", "main");
    const headSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "update-ref", "refs/pull/5/head", headSha);
    await gitIn(origin, "checkout", "main");

    await prepareCheckout(headSha, { headRef: "sync/tap-dot-main" });
    const payload = JSON.parse(await readFile(eventFile, "utf8")) as {
      repository: { owner?: { login: string } };
      pull_request: { user?: { login: string }; body: string };
    };
    payload.repository.owner = { login: "owner" };
    payload.pull_request.user = { login: "owner" };
    payload.pull_request.body = "Đồng bộ main";
    await writeFile(eventFile, JSON.stringify(payload), "utf8");

    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).resolves.toMatchObject({
      status: "passed",
      kind: "sync",
      headSha,
    });

    payload.pull_request.user = { login: "parkhip-bot" };
    await writeFile(eventFile, JSON.stringify(payload), "utf8");
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /opened by the repository owner/,
    );
  });

  it("keeps the working-tree guard off for the pull_request early-feedback run", SLOW, async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha);
    await gitIn(consumer, "checkout", "--quiet", "--detach", headSha);

    const res = await checkPrPolicy({
      cwd: consumer,
      env: { ...policyEnv(), GITHUB_EVENT_NAME: "pull_request" },
    });
    expect(res.status).toBe("passed");
  });

  it(
    "runs on pull_request_target and skips every other event or non-game target",
    SLOW,
    async () => {
      const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
      await prepareCheckout(headSha);

      await expect(
        checkPrPolicy({
          cwd: consumer,
          env: { ...policyEnv(), GITHUB_EVENT_NAME: "workflow_run" },
        }),
      ).resolves.toEqual({
        status: "skipped",
        reason: 'event "workflow_run" is not pull_request or pull_request_target',
      });
      await expect(
        checkPrPolicy({
          cwd: consumer,
          env: policyEnv(),
          baseRef: "main",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha,
        }),
      ).resolves.toEqual({ status: "skipped", reason: 'target branch "main" is not game/<slug>' });
    },
  );
});

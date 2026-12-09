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

vi.mock("./github.ts");

/**
 * ADR-010: the policy gate runs from the base commit and treats the PR head only as git objects.
 * These tests model that exact setup: a clone that has the base branch checked out and the head
 * only reachable through `refs/pull/<n>/head`, fetched without ever checking it out.
 */

const exec = promisify(execFile);
const repo = "owner/fanplay";
const specPath = "games/tap-dot/e2e/gameplay.spec.ts";
const baseSpec =
  'test("shows the menu", async () => {});\ntest("plays a round", async () => {});\n';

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

describe("pr-policy from the base commit (ADR-010)", () => {
  let origin: string;
  let consumer: string;
  let canary: string;
  let baseSha: string;
  let eventFile: string;

  beforeEach(async () => {
    vi.mocked(api).mockClear();
    const root = await mkdtemp(path.join(tmpdir(), "fanplay-base-sourced-"));
    origin = path.join(root, "origin");
    consumer = path.join(root, "consumer");
    canary = path.join(root, "canary.txt");
    eventFile = path.join(root, "event.json");
    await mkdir(origin, { recursive: true });
    await gitIn(origin, "init", "-b", "game/tap-dot");
    await writeRepoFile(origin, specPath, baseSpec);
    await writeRepoFile(origin, "games/tap-dot/src/main.ts", "export const v = 1;\n");
    await writeRepoFile(origin, "tools/factory/src/pr-policy.ts", "export const gate = 'base';\n");
    for (const wrapper of CONTRACT_WRAPPERS) {
      const template = await readFile(path.join(TEMPLATE_DIR, wrapper), "utf8");
      await writeRepoFile(origin, `games/tap-dot/${wrapper}`, template);
    }
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "base");
    baseSha = await gitIn(origin, "rev-parse", "HEAD");
  });

  afterEach(async () => {
    await rm(path.dirname(origin), { recursive: true, force: true });
  });

  /** Commits `files` on a PR branch, publishes it as `refs/pull/5/head` and returns the head SHA. */
  async function openPr(files: Record<string, string>): Promise<string> {
    await gitIn(origin, "checkout", "-B", "issue/5-tap-dot", baseSha);
    for (const [rel, text] of Object.entries(files)) await writeRepoFile(origin, rel, text);
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "pr");
    const headSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "update-ref", "refs/pull/5/head", headSha);
    await gitIn(origin, "checkout", "--detach", baseSha);
    await gitIn(origin, "branch", "-D", "issue/5-tap-dot");
    return headSha;
  }

  /** What the policy workflow does: base-only clone at the base commit, then fetch the head ref. */
  async function prepareCheckout(headSha: string, options: { fetchHead: boolean }): Promise<void> {
    await exec("git", [
      "clone",
      "--quiet",
      "--no-local",
      "--single-branch",
      "--branch",
      "game/tap-dot",
      origin,
      consumer,
    ]);
    await gitIn(consumer, "checkout", "--quiet", "--detach", baseSha);
    if (options.fetchHead) {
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
        repository: { full_name: repo },
        pull_request: {
          draft: false,
          body: prBody(headSha),
          base: { ref: "game/tap-dot", sha: baseSha, repo: { full_name: repo } },
          head: { ref: "issue/5-tap-dot", sha: headSha, repo: { full_name: repo } },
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

  it("passes a PR whose head exists only as fetched git objects and never runs PR code", async () => {
    const headSha = await openPr({
      "games/tap-dot/src/main.ts": "export const v = 2;\n",
      [specPath]: `import { writeFileSync } from "node:fs";\nwriteFileSync(${JSON.stringify(canary)}, "executed");\n${baseSpec}test("clears bonus", async () => {});\n`,
      "games/tap-dot/package.json":
        '{"scripts":{"postinstall":"node pwn.js","test":"node pwn.js"}}\n',
      "games/tap-dot/pwn.js": `require("node:fs").writeFileSync(${JSON.stringify(canary)}, "executed");\n`,
    });
    await prepareCheckout(headSha, { fetchHead: true });

    const res = await checkPrPolicy({ cwd: consumer, env: policyEnv() });

    expect(res).toMatchObject({ status: "passed", kind: "issue", slug: "tap-dot", headSha });
    expect(existsSync(canary)).toBe(false);
    expect(await gitIn(consumer, "rev-parse", "HEAD")).toBe(baseSha);
    expect(await gitIn(consumer, "status", "--porcelain")).toBe("");
    expect(await readWorktree("games/tap-dot/src/main.ts")).toBe("export const v = 1;\n");
    expect(existsSync(path.join(consumer, "games/tap-dot/pwn.js"))).toBe(false);
    expect(api).not.toHaveBeenCalled();
  });

  it("fails clearly when the head was not fetched", async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha, { fetchHead: false });

    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Cannot read commits/,
    );
  });

  it("reads test content from the head rev, not from the working tree", async () => {
    const headSha = await openPr({ [specPath]: 'test("shows the menu", async () => {});\n' });
    await prepareCheckout(headSha, { fetchHead: true });
    expect(await readWorktree(specPath)).toBe(baseSpec);

    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /Deleted test\(s\) in games\/tap-dot\/e2e\/gameplay\.spec\.ts/,
    );
  });

  it("still enforces the base rules when the PR rewrites the policy gate or the workflows", async () => {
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
      await rm(consumer, { recursive: true, force: true });
      await prepareCheckout(headSha, { fetchHead: true });

      await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
        `outside its scope: ${rel}`,
      );
    }
  });

  it("refuses to run when the working tree is the PR head or any commit other than the base", async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha, { fetchHead: true });

    await gitIn(consumer, "checkout", "--quiet", "--detach", headSha);
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /running from the PR head/,
    );

    await gitIn(consumer, "checkout", "--quiet", "--detach", baseSha);
    await gitIn(consumer, "commit", "--allow-empty", "-m", "moved");
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /must run from the PR base commit/,
    );
  });

  it("checks a sync PR against the main tip fetched the way the workflow fetches it", async () => {
    await gitIn(origin, "checkout", "-b", "main", baseSha);
    await writeRepoFile(origin, "deploy/notes.txt", "from main\n");
    await gitIn(origin, "add", ".");
    await gitIn(origin, "commit", "-m", "main");
    await gitIn(origin, "checkout", "-B", "sync/tap-dot-main", baseSha);
    await gitIn(origin, "merge", "--no-ff", "-q", "-m", "sync", "main");
    const headSha = await gitIn(origin, "rev-parse", "HEAD");
    await gitIn(origin, "update-ref", "refs/pull/5/head", headSha);
    await gitIn(origin, "checkout", "--detach", baseSha);

    await prepareCheckout(headSha, { fetchHead: true });
    await gitIn(
      consumer,
      "fetch",
      "--quiet",
      "--no-tags",
      "origin",
      "+refs/heads/main:refs/remotes/origin/main",
    );
    const payload = JSON.parse(await readFile(eventFile, "utf8")) as {
      repository: { owner?: { login: string } };
      pull_request: { head: { ref: string }; user?: { login: string }; body: string };
    };
    payload.repository.owner = { login: "owner" };
    payload.pull_request.user = { login: "owner" };
    payload.pull_request.head.ref = "sync/tap-dot-main";
    payload.pull_request.body = "Đồng bộ main";
    await writeFile(eventFile, JSON.stringify(payload), "utf8");

    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).resolves.toMatchObject({
      status: "passed",
      kind: "sync",
      headSha,
    });

    // The same branch with a different file content than main is refused.
    payload.pull_request.user = { login: "parkhip-bot" };
    await writeFile(eventFile, JSON.stringify(payload), "utf8");
    await expect(checkPrPolicy({ cwd: consumer, env: policyEnv() })).rejects.toThrow(
      /opened by the repository owner/,
    );
  });

  it("keeps the working-tree guard off for the pull_request early-feedback run", async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha, { fetchHead: true });
    await gitIn(consumer, "checkout", "--quiet", "--detach", headSha);

    const res = await checkPrPolicy({
      cwd: consumer,
      env: { ...policyEnv(), GITHUB_EVENT_NAME: "pull_request" },
    });
    expect(res.status).toBe("passed");
  });

  it("runs on pull_request_target and skips every other event or non-game target", async () => {
    const headSha = await openPr({ "games/tap-dot/src/main.ts": "export const v = 2;\n" });
    await prepareCheckout(headSha, { fetchHead: true });

    await expect(
      checkPrPolicy({ cwd: consumer, env: { ...policyEnv(), GITHUB_EVENT_NAME: "workflow_run" } }),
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
  });
});

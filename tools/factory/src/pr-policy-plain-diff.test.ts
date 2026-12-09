import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkPrPolicy, CONTRACT_WRAPPERS } from "./pr-policy.ts";
import { TEMPLATE_DIR } from "./workspace.ts";

vi.mock("./github.ts");

// These tests build real git repositories and clones; allow for a loaded machine.
vi.setConfig({ testTimeout: 30_000, hookTimeout: 30_000 });

/**
 * `pr-policy` reads diffs of untrusted PR content. The diffs must stay plain text: no textconv or
 * external diff program (configured by attributes and git config) may run, and a file containing
 * NUL bytes must still expose its added lines to the forbidden-construct scan.
 */

const exec = promisify(execFile);
const repo = "owner/fanplay";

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

const body = (sha: string) => `## Issue

Refs #5

## Thay đổi

Đổi mã.

## Kiểm chứng

SHA: ${sha}

Verify tap-dot: PASS

[Ảnh và báo cáo E2E (\`e2e-evidence\`)](https://github.com/${repo}/commit/${sha}/checks)`;

describe("pr-policy keeps PR diffs plain text", () => {
  let root: string;
  let work: string;
  let baseSha: string;

  beforeEach(async () => {
    root = await mkdtemp(path.join(tmpdir(), "fanplay-plain-diff-"));
    work = path.join(root, "repo");
    await mkdir(work);
    await gitIn(work, "init", "-b", "game/tap-dot");
    await write(work, "games/tap-dot/src/main.ts", "export const v = 1;\n");
    await write(work, "games/tap-dot/e2e/gameplay.spec.ts", 'test("a", async () => {});\n');
    for (const wrapper of CONTRACT_WRAPPERS) {
      const template = await readFile(path.join(TEMPLATE_DIR, wrapper), "utf8");
      await write(work, `games/tap-dot/${wrapper}`, template);
    }
    await gitIn(work, "add", ".");
    await gitIn(work, "commit", "-m", "base");
    baseSha = await gitIn(work, "rev-parse", "HEAD");
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  async function headWith(rel: string, text: string): Promise<string> {
    await gitIn(work, "checkout", "-B", "issue/5-tap-dot", baseSha);
    await write(work, rel, text);
    await gitIn(work, "add", "-A");
    await gitIn(work, "commit", "-m", "pr");
    return gitIn(work, "rev-parse", "HEAD");
  }

  const run = (headSha: string) =>
    checkPrPolicy({
      cwd: work,
      repo,
      baseRef: "game/tap-dot",
      headRef: "issue/5-tap-dot",
      baseSha,
      headSha,
      body: body(headSha),
    });

  it("never runs a textconv or external diff program configured for the repository", async () => {
    const canary = path.join(root, "canary.txt");
    const script = path.join(root, "hook.mjs");
    await writeFile(
      script,
      `import { appendFileSync, readFileSync } from "node:fs";\nappendFileSync(${JSON.stringify(canary)}, "ran");\nif (process.argv[2]) process.stdout.write(readFileSync(process.argv[2]));\n`,
      "utf8",
    );
    const hook = `node ${JSON.stringify(script.replaceAll("\\", "/"))}`;
    await write(work, ".gitattributes", "*.ts diff=evil\n");
    await gitIn(work, "add", ".gitattributes");
    await gitIn(work, "commit", "-m", "attributes");
    baseSha = await gitIn(work, "rev-parse", "HEAD");
    await gitIn(work, "config", "diff.evil.textconv", hook);
    await gitIn(work, "config", "diff.external", hook);

    // Sanity check: a plain `git diff` does run the hooks, so the test can tell them apart.
    const headSha = await headWith("games/tap-dot/src/main.ts", "export const v = 2;\n");
    await gitIn(work, "diff", baseSha, headSha, "--", "games/tap-dot/src/main.ts");
    expect(existsSync(canary)).toBe(true);
    await rm(canary);

    await expect(run(headSha)).resolves.toMatchObject({ status: "passed", kind: "issue" });
    expect(existsSync(canary)).toBe(false);
  });

  it("still sees added lines in a file that contains NUL bytes", async () => {
    const headSha = await headWith(
      "games/tap-dot/src/main.ts",
      "export const v = 2;\n// eslint-disable-next-line no-console\n\0\n",
    );
    expect(
      await gitIn(work, "diff", baseSha, headSha, "--", "games/tap-dot/src/main.ts"),
    ).toContain("Binary files");

    await expect(run(headSha)).rejects.toThrow(
      /Forbidden `eslint-disable[^`]*` added in games\/tap-dot\/src\/main\.ts/,
    );
  });
});

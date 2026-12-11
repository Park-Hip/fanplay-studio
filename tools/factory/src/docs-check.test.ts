import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { checkDocs, formatDocsReport, knownCommands, proseOf } from "./docs-check.ts";
import { put } from "./test-fixtures.ts";
import { ROOT } from "./workspace.ts";

const COMMANDS = new Set(["verify", "docs-check"]);

/** A minimal documentation tree that passes every check. */
const VALID: Record<string, string> = {
  "AGENTS.md": "Chạy `pnpm factory verify <slug>`.\n",
  "factory/README.md": "[Quyết định](decisions/adr-001-x.md)\n",
  "factory/decisions/adr-001-x.md": "# ADR-001\n",
};

let root: string;

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "factory-docs-check-"));
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

async function check(overrides: Record<string, string> = {}): Promise<string[]> {
  await put(root, { ...VALID, ...overrides });
  const report = await checkDocs(root, { commands: COMMANDS });
  return report.issues.map((issue) => `${issue.file}: ${issue.message}`);
}

describe("checkDocs", () => {
  it("passes a consistent documentation tree and counts its files", async () => {
    await put(root, VALID);
    const report = await checkDocs(root, { commands: COMMANDS });
    expect(report.issues).toEqual([]);
    expect(report.counts).toEqual({ markdownFiles: 3 });
    expect(formatDocsReport(report)).toBe("docs-check PASS: 3 Markdown files");
  });

  it("reports broken relative links and ignores URLs, anchors, placeholders and code", async () => {
    const issues = await check({
      "docs/a.md": [
        "[mất](missing.md) [web](https://example.test) [neo](#muc) [mẫu]({{checks}})",
        "[có neo](../AGENTS.md#luat) [thoát](../%41GENTS.md)",
        "`[trong code](nope.md)`",
        "```md",
        "[trong khối](nope.md)",
        "```",
      ].join("\n"),
    });
    expect(issues).toEqual(['docs/a.md: broken link "missing.md" (resolves to docs/missing.md)']);
  });

  it("rejects links that escape the repository", async () => {
    const issues = await check({ "a.md": "[ngoài](../outside.md)\n" });
    expect(issues).toEqual(['a.md: broken link "../outside.md" (resolves to ../outside.md)']);
  });

  it("reports a failing summary with every issue", async () => {
    await put(root, { ...VALID, "a.md": "[mất](missing.md)\n" });
    const report = await checkDocs(root, { commands: COMMANDS });
    expect(formatDocsReport(report)).toBe(
      [
        'ERROR a.md: broken link "missing.md" (resolves to missing.md)',
        "docs-check FAIL: 1 issue(s) in 4 Markdown files",
      ].join("\n"),
    );
  });

  it("skips raw captures and exported logs", async () => {
    const issues = await check({
      "factory/research/2026-12-09-x/raw/report.md": "[mất](missing.md)\n",
      "factory/versions/v0.3/logs/chat.md": "[mất](missing.md)\n",
    });
    expect(issues).toEqual([]);
  });

  it("rejects unknown factory commands in living instructions only", async () => {
    const issues = await check({
      "AGENTS.md": "`pnpm factory merge-pr <n>`\n",
      "skills/a.md": "pnpm factory verify x\n",
      "bots/b.md": "pnpm factory next-ci\n",
      "factory/runbooks/c.md": "pnpm factory old-cmd\n",
      "docs/product/old.md": "pnpm factory merge-pr\n",
      "factory/versions/v0.1/plan.md": "pnpm factory merge-pr\n",
    });
    expect(issues).toEqual([
      'AGENTS.md: names unknown command "pnpm factory merge-pr"',
      'bots/b.md: names unknown command "pnpm factory next-ci"',
      'factory/runbooks/c.md: names unknown command "pnpm factory old-cmd"',
    ]);
  });
});

describe("helpers", () => {
  it("blanks fenced and inline code", () => {
    expect(proseOf("a `x` b\n```\ny\n```\nc")).toBe("a `` b\n\n\n\nc");
  });

  it("reads command names from the CLI usage text", () => {
    const commands = knownCommands();
    expect(commands.has("verify")).toBe(true);
    expect(commands.has("docs-check")).toBe(true);
    expect(commands.has("merge-pr")).toBe(false);
  });
});

describe("repository docs", () => {
  it("pass docs-check", async () => {
    const report = await checkDocs(ROOT);
    expect(report.issues).toEqual([]);
  });
});

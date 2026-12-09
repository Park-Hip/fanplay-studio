import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  checkDocs,
  formatDocsReport,
  knownCommands,
  parseFrontmatter,
  proseOf,
} from "./docs-check.ts";
import { put } from "./test-fixtures.ts";
import { ROOT } from "./workspace.ts";

const KB = "docs/factory";
const COMMANDS = new Set(["verify", "docs-check"]);

const PRACTICE = [
  "---",
  "id: P-001",
  "title: Một cách làm",
  "status: adopt",
  "components: [orchestration]",
  "evidence: [F-001]",
  "decisions: [ADR-001]",
  "experiments: [v0.3]",
  "updated: 2026-12-09",
  "---",
  "",
  "# P-001",
  "",
].join("\n");

/** A minimal knowledge base that passes every check. */
const VALID: Record<string, string> = {
  "AGENTS.md": "Chạy `pnpm factory verify <slug>`.\n",
  [`${KB}/README.md`]: "[Thành phần](components/README.md), P-001, Q-001.\n",
  [`${KB}/research/sources.md`]: "| Mã | Nguồn |\n| --- | --- |\n| S-001 | Một bài viết |\n",
  [`${KB}/research/questions.md`]: "| Mã | Câu hỏi |\n| --- | --- |\n| Q-001 | Làm gì? |\n",
  [`${KB}/research/studies/2026-12-09-x/findings.md`]:
    "# Phát hiện\n\n### F-001 Một phát hiện\n\nNguồn: S-001.\nCấp bằng chứng: B.\n",
  [`${KB}/components/README.md`]: "| [Điều phối](orchestration.md) |\n",
  [`${KB}/components/orchestration.md`]: "# Điều phối\n",
  [`${KB}/decisions/adr-001-x.md`]: "# ADR-001\n",
  [`${KB}/practices/README.md`]:
    "| [P-001](p-001-x.md) | Một cách làm | Áp dụng | orchestration |\n",
  [`${KB}/practices/p-001-x.md`]: PRACTICE,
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
  it("passes a consistent knowledge base and counts its entries", async () => {
    await put(root, VALID);
    const report = await checkDocs(root, { commands: COMMANDS });
    expect(report.issues).toEqual([]);
    expect(report.counts).toEqual({
      markdownFiles: 10,
      sources: 1,
      findings: 1,
      practices: 1,
      questions: 1,
    });
    expect(formatDocsReport(report)).toBe(
      "docs-check PASS: 10 Markdown files, 1 sources, 1 findings, 1 practices, 1 questions",
    );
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

  it("skips raw captures and exported logs", async () => {
    const issues = await check({
      [`${KB}/research/studies/2026-12-09-x/raw/report.md`]: "[mất](missing.md) F-999\n",
      [`${KB}/versions/v0.3/logs/chat.md`]: "[mất](missing.md)\n",
    });
    expect(issues).toEqual([]);
  });

  it("requires every referenced research ID to be defined, except in version history", async () => {
    const issues = await check({
      [`${KB}/designs/a.md`]: "Dựa trên F-002 và `F-003` trong code.\n",
      [`${KB}/versions/v0.1/analysis.md`]: "Nhắc P-042 cũ.\n",
    });
    expect(issues).toEqual([`${KB}/designs/a.md: F-002 is referenced but never defined`]);
  });

  it("rejects an ID defined twice", async () => {
    const issues = await check({
      [`${KB}/research/studies/2026-12-10-y/findings.md`]:
        "### F-001 Trùng\n\nNguồn: S-001.\nCấp bằng chứng: A.\n",
    });
    expect(issues).toEqual([
      `${KB}/research/studies/2026-12-10-y/findings.md: F-001 is already defined in ${KB}/research/studies/2026-12-09-x/findings.md`,
    ]);
  });

  it("requires each finding to cite a source and carry an evidence grade", async () => {
    const issues = await check({
      [`${KB}/research/studies/2026-12-09-x/findings.md`]: [
        "### F-001 Không nguồn",
        "",
        "Cấp bằng chứng: **C**.",
        "",
        "### F-002 Không cấp",
        "",
        "Nguồn: S-001.",
        "Cấp bằng chứng: D.",
        "",
      ].join("\n"),
    });
    expect(issues).toEqual([
      `${KB}/research/studies/2026-12-09-x/findings.md: F-001 cites no source (S-NNN)`,
      `${KB}/research/studies/2026-12-09-x/findings.md: F-002 has no evidence grade ("Cấp bằng chứng: A|B|C")`,
    ]);
  });

  it("requires the practice id to match its file name", async () => {
    const issues = await check({
      [`${KB}/practices/p-001-x.md`]: PRACTICE.replace("id: P-001", "id: P-002"),
    });
    expect(issues).toContain(
      `${KB}/practices/p-001-x.md: frontmatter id "P-002" must match the file name (P-001)`,
    );
  });

  it("validates practice status against the radar", async () => {
    expect(
      await check({
        [`${KB}/practices/p-001-x.md`]: PRACTICE.replace("status: adopt", "status: maybe"),
      }),
    ).toEqual([
      `${KB}/practices/p-001-x.md: status must be one of adopt, trial, assess, hold, retired`,
    ]);
    expect(
      await check({
        [`${KB}/practices/p-001-x.md`]: PRACTICE.replace("status: adopt", "status: hold"),
      }),
    ).toEqual([`${KB}/practices/p-001-x.md: practices/README.md must show P-001 as "Tạm gác"`]);
    expect(await check({ [`${KB}/practices/README.md`]: "Trống.\n" })).toEqual([
      `${KB}/practices/p-001-x.md: P-001 is missing from practices/README.md`,
    ]);
  });

  it("validates practice title, components, evidence and decisions", async () => {
    const practice = PRACTICE.replace("title: Một cách làm", "title:")
      .replace("components: [orchestration]", "components: [orchestration, nowhere]")
      .replace("evidence: [F-001]", "evidence: [F-001, S-001]")
      .replace("decisions: [ADR-001]", "decisions: [ADR-001, ADR-404]");
    expect(await check({ [`${KB}/practices/p-001-x.md`]: practice })).toEqual([
      `${KB}/practices/p-001-x.md: title is required`,
      `${KB}/practices/p-001-x.md: unknown component "nowhere"`,
      `${KB}/practices/p-001-x.md: evidence "S-001" is not a finding ID`,
      `${KB}/practices/p-001-x.md: unknown decision "ADR-404"`,
    ]);
  });

  it("requires at least one component and one finding per practice", async () => {
    const practice = PRACTICE.replace("components: [orchestration]", "components: []").replace(
      "evidence: [F-001]",
      "evidence: []",
    );
    expect(await check({ [`${KB}/practices/p-001-x.md`]: practice })).toEqual([
      `${KB}/practices/p-001-x.md: components must name at least one component`,
      `${KB}/practices/p-001-x.md: evidence must cite at least one finding (F-NNN)`,
    ]);
  });

  it("requires every component file to be listed in the components README", async () => {
    const issues = await check({ [`${KB}/components/review.md`]: "# Duyệt\n" });
    expect(issues).toEqual([`${KB}/components/README.md: component review is not listed`]);
  });

  it("rejects unknown factory commands in living instructions only", async () => {
    const issues = await check({
      "AGENTS.md": "`pnpm factory merge-pr <n>`\n",
      "skills/a.md": "pnpm factory verify x\n",
      "bots/b.md": "pnpm factory next-ci\n",
      "docs/product/old.md": "pnpm factory merge-pr\n",
      [`${KB}/versions/v0.1/plan.md`]: "pnpm factory merge-pr\n",
    });
    expect(issues).toEqual([
      'AGENTS.md: names unknown command "pnpm factory merge-pr"',
      'bots/b.md: names unknown command "pnpm factory next-ci"',
    ]);
  });
});

describe("helpers", () => {
  it("parses scalar and list frontmatter values", () => {
    const meta = parseFrontmatter(
      "---\nid: P-001 # mã\ncomponents: [a, b ,]\nempty: []\n---\nbody\n",
    );
    expect(meta.get("id")).toBe("P-001");
    expect(meta.get("components")).toEqual(["a", "b"]);
    expect(meta.get("empty")).toEqual([]);
    expect(parseFrontmatter("no frontmatter").size).toBe(0);
  });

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

import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { USAGE } from "./cli-usage.ts";

/**
 * Mechanical checks that keep the factory knowledge base (docs/factory) and the agent instructions
 * honest: relative links resolve, every research ID is defined once and cited correctly, practices
 * carry valid metadata, and instructions only name `pnpm factory` commands that exist.
 */

export interface DocsIssue {
  /** Repo-relative path, POSIX separators. */
  file: string;
  message: string;
}

export interface DocsCheckReport {
  issues: DocsIssue[];
  counts: {
    markdownFiles: number;
    sources: number;
    findings: number;
    practices: number;
    questions: number;
  };
}

export interface DocsCheckOptions {
  /** Command names `pnpm factory <name>` may use. Defaults to the commands in the CLI usage text. */
  commands?: ReadonlySet<string>;
}

export const PRACTICE_STATUSES = ["adopt", "trial", "assess", "hold", "retired"] as const;
export type PracticeStatus = (typeof PRACTICE_STATUSES)[number];

/** The radar label each status must show in `practices/README.md`. */
export const PRACTICE_STATUS_LABELS: Record<PracticeStatus, string> = {
  adopt: "Áp dụng",
  trial: "Thử",
  assess: "Đánh giá",
  hold: "Tạm gác",
  retired: "Đã gỡ",
};

const FACTORY_DOCS = "docs/factory";
const SKIP_DIRS = new Set([
  "node_modules",
  "dist",
  "test-results",
  "playwright-report",
  ".factory",
  ".git",
  // Raw inputs and exported logs are kept byte-for-byte as captured, so they are never rewritten.
  "logs",
  "raw",
]);
const ID_PATTERN = /\b([SFPQ])-(\d{3})\b/g;
const LINK_PATTERN = /\]\(([^)\s]+)\)/g;

/** Every `pnpm factory <command>` named in the CLI usage text. */
export function knownCommands(usage: string = USAGE): Set<string> {
  return new Set([...usage.matchAll(/pnpm factory ([a-z][a-z-]*)/g)].map((m) => m[1] ?? ""));
}

export async function checkDocs(
  root: string,
  options: DocsCheckOptions = {},
): Promise<DocsCheckReport> {
  const commands = options.commands ?? knownCommands();
  const files = await listMarkdown(root);
  const texts = new Map<string, string>();
  for (const file of files) texts.set(file, await readFile(path.join(root, file), "utf8"));

  const issues: DocsIssue[] = [];
  for (const [file, text] of texts) issues.push(...checkLinks(root, file, text));

  const kb = await checkKnowledgeBase(root, texts);
  issues.push(...kb.issues);
  issues.push(...checkCommands(texts, commands));

  return {
    issues,
    counts: {
      markdownFiles: files.length,
      sources: kb.sources,
      findings: kb.findings,
      practices: kb.practices,
      questions: kb.questions,
    },
  };
}

export function formatDocsReport(report: DocsCheckReport): string {
  const { counts } = report;
  const summary =
    `${String(counts.markdownFiles)} Markdown files, ${String(counts.sources)} sources, ` +
    `${String(counts.findings)} findings, ${String(counts.practices)} practices, ` +
    `${String(counts.questions)} questions`;
  if (report.issues.length === 0) return `docs-check PASS: ${summary}`;
  const lines = report.issues.map((issue) => `ERROR ${issue.file}: ${issue.message}`);
  return [...lines, `docs-check FAIL: ${String(report.issues.length)} issue(s) in ${summary}`].join(
    "\n",
  );
}

async function listMarkdown(root: string, dir = ""): Promise<string[]> {
  const entries = await readdir(path.join(root, dir), { withFileTypes: true });
  const out: string[] = [];
  for (const entry of entries) {
    const rel = dir === "" ? entry.name : `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) out.push(...(await listMarkdown(root, rel)));
    } else if (entry.name.endsWith(".md")) {
      out.push(rel);
    }
  }
  return out.sort();
}

/** Text outside fenced code blocks and inline code, so examples are not treated as links or IDs. */
export function proseOf(text: string): string {
  let inFence = false;
  return text
    .split("\n")
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        return "";
      }
      return inFence ? "" : line.replace(/`[^`]*`/g, "``");
    })
    .join("\n");
}

function checkLinks(root: string, file: string, text: string): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const dir = path.posix.dirname(file);
  for (const match of proseOf(text).matchAll(LINK_PATTERN)) {
    const target = match[1] ?? "";
    // Template placeholders such as `{{checks}}` are filled in later, not files.
    if (/^(https?:|mailto:|#)/.test(target) || target.includes("{{")) continue;
    const [rawPath = ""] = target.split("#");
    if (rawPath === "") continue;
    let decoded = rawPath;
    try {
      decoded = decodeURIComponent(rawPath);
    } catch {
      // Keep the raw path; a malformed escape is reported as a missing file below.
    }
    const resolved = path.posix.normalize(path.posix.join(dir, decoded));
    if (resolved.startsWith("..") || !existsSync(path.join(root, resolved))) {
      issues.push({ file, message: `broken link "${target}" (resolves to ${resolved})` });
    }
  }
  return issues;
}

interface KnowledgeBaseResult {
  issues: DocsIssue[];
  sources: number;
  findings: number;
  practices: number;
  questions: number;
}

async function checkKnowledgeBase(
  root: string,
  texts: ReadonlyMap<string, string>,
): Promise<KnowledgeBaseResult> {
  const issues: DocsIssue[] = [];
  const defined = new Map<string, string>();
  const define = (id: string, file: string): void => {
    const previous = defined.get(id);
    if (previous !== undefined)
      issues.push({ file, message: `${id} is already defined in ${previous}` });
    else defined.set(id, file);
  };

  const sourcesFile = `${FACTORY_DOCS}/research/sources.md`;
  const questionsFile = `${FACTORY_DOCS}/research/questions.md`;
  let sources = 0;
  let findings = 0;
  let questions = 0;

  for (const id of tableIds(texts.get(sourcesFile) ?? "", "S")) {
    define(id, sourcesFile);
    sources++;
  }
  for (const id of tableIds(texts.get(questionsFile) ?? "", "Q")) {
    define(id, questionsFile);
    questions++;
  }
  for (const [file, text] of texts) {
    if (!/^docs\/factory\/research\/studies\/[^/]+\/findings\.md$/.test(file)) continue;
    for (const section of findingSections(text)) {
      define(section.id, file);
      findings++;
      if (!/\bS-\d{3}\b/.test(section.body)) {
        issues.push({ file, message: `${section.id} cites no source (S-NNN)` });
      }
      if (!/Cấp bằng chứng:\s*\**[ABC]\b/.test(section.body)) {
        issues.push({
          file,
          message: `${section.id} has no evidence grade ("Cấp bằng chứng: A|B|C")`,
        });
      }
    }
  }

  const componentSlugs = await listSlugs(root, `${FACTORY_DOCS}/components`);
  const decisionIds = (await listSlugs(root, `${FACTORY_DOCS}/decisions`))
    .map((slug) => /^adr-(\d{3})-/.exec(slug)?.[1])
    .filter((n): n is string => n !== undefined)
    .map((n) => `ADR-${n}`);

  const practiceFiles = [...texts.keys()].filter((f) =>
    new RegExp(`^${FACTORY_DOCS}/practices/p-\\d{3}-[a-z0-9-]+\\.md$`).test(f),
  );
  const radar = texts.get(`${FACTORY_DOCS}/practices/README.md`) ?? "";
  for (const file of practiceFiles) {
    const meta = parseFrontmatter(texts.get(file) ?? "");
    const fileId = `P-${/p-(\d{3})-/.exec(file)?.[1] ?? "???"}`;
    const id = meta.get("id");
    if (id !== fileId) {
      issues.push({
        file,
        message: `frontmatter id "${String(id)}" must match the file name (${fileId})`,
      });
      continue;
    }
    define(id, file);
    issues.push(...checkPractice(file, id, meta, { componentSlugs, decisionIds, radar }));
  }

  for (const slug of componentSlugs) {
    if (slug === "README") continue;
    if (!(texts.get(`${FACTORY_DOCS}/components/README.md`) ?? "").includes(`(${slug}.md)`)) {
      issues.push({
        file: `${FACTORY_DOCS}/components/README.md`,
        message: `component ${slug} is not listed`,
      });
    }
  }

  for (const [file, text] of texts) {
    if (!file.startsWith(`${FACTORY_DOCS}/`) || file.startsWith(`${FACTORY_DOCS}/versions/`))
      continue;
    for (const match of proseOf(text).matchAll(ID_PATTERN)) {
      const ref = match[0];
      if (!defined.has(ref))
        issues.push({ file, message: `${ref} is referenced but never defined` });
    }
  }

  return { issues, sources, findings, practices: practiceFiles.length, questions };
}

function checkPractice(
  file: string,
  id: string,
  meta: ReadonlyMap<string, string | string[]>,
  context: { componentSlugs: readonly string[]; decisionIds: readonly string[]; radar: string },
): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const status = meta.get("status");
  if (typeof status !== "string" || !(PRACTICE_STATUSES as readonly string[]).includes(status)) {
    issues.push({ file, message: `status must be one of ${PRACTICE_STATUSES.join(", ")}` });
  } else {
    const label = PRACTICE_STATUS_LABELS[status as PracticeStatus];
    const row = context.radar.split("\n").find((line) => line.includes(`${id}]`));
    if (row === undefined)
      issues.push({ file, message: `${id} is missing from practices/README.md` });
    else if (!row.includes(label)) {
      issues.push({ file, message: `practices/README.md must show ${id} as "${label}"` });
    }
  }
  const title = meta.get("title");
  if (typeof title !== "string" || title === "")
    issues.push({ file, message: "title is required" });

  const components = listValue(meta.get("components"));
  if (components.length === 0)
    issues.push({ file, message: "components must name at least one component" });
  for (const component of components) {
    if (!context.componentSlugs.includes(component)) {
      issues.push({ file, message: `unknown component "${component}"` });
    }
  }
  const evidence = listValue(meta.get("evidence"));
  if (evidence.length === 0)
    issues.push({ file, message: "evidence must cite at least one finding (F-NNN)" });
  for (const ref of evidence) {
    if (!/^F-\d{3}$/.test(ref))
      issues.push({ file, message: `evidence "${ref}" is not a finding ID` });
  }
  for (const ref of listValue(meta.get("decisions"))) {
    if (!context.decisionIds.includes(ref))
      issues.push({ file, message: `unknown decision "${ref}"` });
  }
  return issues;
}

function checkCommands(
  texts: ReadonlyMap<string, string>,
  commands: ReadonlySet<string>,
): DocsIssue[] {
  const living = (file: string): boolean =>
    file === "AGENTS.md" ||
    /^(bots|skills)\/[^/]+\.md$/.test(file) ||
    /^templates\/[^/]+\/AGENTS\.md$/.test(file) ||
    /^docs\/factory\/(README\.md|components\/|runbooks\/)/.test(file);
  const issues: DocsIssue[] = [];
  for (const [file, text] of texts) {
    if (!living(file)) continue;
    for (const match of text.matchAll(/pnpm factory ([a-z][a-z-]*)/g)) {
      const command = match[1] ?? "";
      if (!commands.has(command)) {
        issues.push({ file, message: `names unknown command "pnpm factory ${command}"` });
      }
    }
  }
  return issues;
}

function tableIds(text: string, prefix: string): string[] {
  const pattern = new RegExp(`^\\|\\s*(${prefix}-\\d{3})\\s*\\|`);
  return text
    .split("\n")
    .map((line) => pattern.exec(line)?.[1])
    .filter((id): id is string => id !== undefined);
}

function findingSections(text: string): { id: string; body: string }[] {
  const sections: { id: string; body: string }[] = [];
  let current: { id: string; body: string } | undefined;
  for (const line of text.split("\n")) {
    const heading = /^#{2,4}\s+(F-\d{3})\b/.exec(line);
    if (heading?.[1] !== undefined) {
      current = { id: heading[1], body: "" };
      sections.push(current);
    } else if (/^#{1,4}\s/.test(line)) {
      current = undefined;
    } else if (current !== undefined) {
      current.body += `${line}\n`;
    }
  }
  return sections;
}

/** Minimal frontmatter reader: `key: value` and `key: [a, b]` lines, `#` comments ignored. */
export function parseFrontmatter(text: string): Map<string, string | string[]> {
  const meta = new Map<string, string | string[]>();
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1];
  if (block === undefined) return meta;
  for (const raw of block.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, "").trim();
    const kv = /^([a-z][a-z-]*):\s*(.*)$/.exec(line);
    if (kv?.[1] === undefined) continue;
    const value = kv[2] ?? "";
    const list = /^\[(.*)\]$/.exec(value);
    meta.set(
      kv[1],
      list?.[1] !== undefined
        ? list[1]
            .split(",")
            .map((item) => item.trim())
            .filter((item) => item !== "")
        : value,
    );
  }
  return meta;
}

function listValue(value: string | string[] | undefined): string[] {
  if (value === undefined) return [];
  return typeof value === "string" ? (value === "" ? [] : [value]) : value;
}

async function listSlugs(root: string, dir: string): Promise<string[]> {
  const abs = path.join(root, dir);
  if (!existsSync(abs)) return [];
  const entries = await readdir(abs, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.endsWith(".md"))
    .map((entry) => entry.name.slice(0, -3))
    .sort();
}

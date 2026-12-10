import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { USAGE } from "./cli-usage.ts";

/**
 * Mechanical checks that keep the documentation and the agent instructions honest:
 * relative Markdown links resolve, and instructions only name `pnpm factory` commands that exist.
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
  };
}

export interface DocsCheckOptions {
  /** Command names `pnpm factory <name>` may use. Defaults to the commands in the CLI usage text. */
  commands?: ReadonlySet<string>;
}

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
  issues.push(...checkCommands(texts, commands));

  return { issues, counts: { markdownFiles: files.length } };
}

export function formatDocsReport(report: DocsCheckReport): string {
  const summary = `${String(report.counts.markdownFiles)} Markdown files`;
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

/** Text outside fenced code blocks and inline code, so examples are not treated as links. */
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

function checkCommands(
  texts: ReadonlyMap<string, string>,
  commands: ReadonlySet<string>,
): DocsIssue[] {
  const living = (file: string): boolean =>
    file === "AGENTS.md" ||
    /^(bots|skills)\/[^/]+\.md$/.test(file) ||
    /^templates\/[^/]+\/AGENTS\.md$/.test(file) ||
    /^factory\/(README\.md|runbooks\/)/.test(file);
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

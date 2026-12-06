import { existsSync } from "node:fs";
import { appendFile, readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { listFiles } from "./hash.ts";
import { parseUtcDay, type QuarantineEntry, type QuarantineViolation } from "./quarantine-parse.ts";
import { scanQuarantineSource } from "./quarantine-scan.ts";
import { freePort, runStep } from "./run.ts";
import { listGames, ROOT, UsageError } from "./workspace.ts";

export type { QuarantineEntry, QuarantineViolation };

export interface TargetQuarantineEntry extends QuarantineEntry {
  target: string;
  targetDir: string;
}

export interface QuarantineReport {
  today: string;
  entries: TargetQuarantineEntry[];
  violations: QuarantineViolation[];
}

export function currentUtcDate(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

async function listTemplateDirs(rootDir: string): Promise<{ label: string; dir: string }[]> {
  const templatesRoot = path.join(rootDir, "templates");
  if (!existsSync(templatesRoot)) return [];
  const entries = await readdir(templatesRoot, { withFileTypes: true });
  return entries
    .filter(
      (entry) =>
        entry.isDirectory() && existsSync(path.join(templatesRoot, entry.name, "package.json")),
    )
    .map((entry) => ({
      label: `templates/${entry.name}`,
      dir: path.join(templatesRoot, entry.name),
    }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export async function checkQuarantineTarget(
  targetDir: string,
  targetLabel: string,
  options: { rootDir?: string; today?: string } = {},
): Promise<QuarantineReport> {
  const rootDir = options.rootDir ?? ROOT;
  const today = options.today ?? currentUtcDate();
  if (parseUtcDay(today) === null) {
    throw new UsageError(`Invalid date "${today}". Expected YYYY-MM-DD.`);
  }
  const e2eDir = path.join(targetDir, "e2e");
  const entries: TargetQuarantineEntry[] = [];
  const violations: QuarantineViolation[] = [];
  if (!existsSync(e2eDir)) return { today, entries, violations };

  const files = (await listFiles(e2eDir)).filter((f) => f.endsWith(".ts")).sort();
  for (const rel of files) {
    const abs = path.join(e2eDir, rel);
    const displayFile = path.relative(rootDir, abs).split(path.sep).join("/");
    const source = await readFile(abs, "utf8");
    const parsed = scanQuarantineSource(source, displayFile, today);
    for (const entry of parsed.entries) {
      entries.push({ ...entry, target: targetLabel, targetDir });
    }
    violations.push(...parsed.violations);
  }
  return { today, entries, violations };
}

export async function checkQuarantine(
  options: { rootDir?: string; today?: string } = {},
): Promise<QuarantineReport> {
  const rootDir = options.rootDir ?? ROOT;
  const today = options.today ?? currentUtcDate();
  if (parseUtcDay(today) === null) {
    throw new UsageError(`Invalid date "${today}". Expected YYYY-MM-DD.`);
  }
  const templates = await listTemplateDirs(rootDir);
  const slugs = await listGames(path.join(rootDir, "games"));
  const targets = [
    ...templates,
    ...slugs.map((slug) => ({
      label: `games/${slug}`,
      dir: path.join(rootDir, "games", slug),
    })),
  ];

  const entries: TargetQuarantineEntry[] = [];
  const violations: QuarantineViolation[] = [];
  for (const target of targets) {
    const sub = await checkQuarantineTarget(target.dir, target.label, { rootDir, today });
    entries.push(...sub.entries);
    violations.push(...sub.violations);
  }
  return { today, entries, violations };
}

export function assertValidQuarantineSource(
  source: string,
  file: string,
  today: string = currentUtcDate(),
): void {
  const { violations } = scanQuarantineSource(source, file, today);
  const first = violations[0];
  if (first) {
    const label = first.title ? ` ("${first.title}")` : "";
    throw new UsageError(
      `Invalid @quarantine in ${first.file}:${first.line}${label}: ${first.reason}`,
    );
  }
}

export function formatQuarantineReport(report: QuarantineReport): string {
  const lines: string[] = [];
  if (report.violations.length > 0) {
    lines.push(
      `Quarantine check: FAIL (${report.violations.length} violation(s) on ${report.today})`,
    );
    for (const v of report.violations) {
      const title = v.title ? ` "${v.title}"` : "";
      lines.push(`- ${v.file}:${v.line}${title} — ${v.reason}`);
    }
    return lines.join("\n");
  }
  if (report.entries.length === 0) {
    return `Quarantine check: PASS (0 active @quarantine tests across templates and games on ${report.today}).`;
  }
  lines.push(
    `Quarantine check: PASS (${report.entries.length} active @quarantine test(s) on ${report.today})`,
  );
  for (const e of report.entries) {
    lines.push(
      `- ${e.file}:${e.line} "${e.title}" — issue #${e.issue}, created ${e.created}, expires ${e.expires} (${e.daysRemaining}d remaining)`,
    );
  }
  return lines.join("\n");
}

export async function runQuarantineSuites(
  options: { rootDir?: string; today?: string } = {},
): Promise<number> {
  const report = await checkQuarantine(options);
  if (report.violations.length > 0) {
    console.error(formatQuarantineReport(report));
    return 1;
  }
  const summaryLines = ["## `@quarantine` E2E Report", ""];
  if (report.entries.length === 0) {
    const msg = "No active `@quarantine` tests to run.";
    console.log(msg);
    summaryLines.push(msg, "");
    if (process.env.GITHUB_STEP_SUMMARY) {
      await appendFile(process.env.GITHUB_STEP_SUMMARY, `${summaryLines.join("\n")}\n`, "utf8");
    }
    return 0;
  }

  const byTarget = new Map<string, { dir: string; items: TargetQuarantineEntry[] }>();
  for (const entry of report.entries) {
    const group = byTarget.get(entry.target) ?? { dir: entry.targetDir, items: [] };
    group.items.push(entry);
    byTarget.set(entry.target, group);
  }

  summaryLines.push("| Target | Quarantined Tests | Result |", "|---|---|---|");
  let failures = 0;
  for (const [target, { dir, items }] of byTarget) {
    if (!existsSync(path.join(dir, "dist", "index.html"))) {
      const build = await runStep("quarantine-build", "pnpm run build", dir);
      if (build.exitCode !== 0) {
        failures += 1;
        summaryLines.push(`| \`${target}\` | build | FAIL (exit ${build.exitCode}) |`);
        continue;
      }
    }
    const port = await freePort();
    console.log(`▶ Running ${items.length} @quarantine test(s) in ${target} …`);
    const step = await runStep("quarantine-e2e", "pnpm run test:e2e -- --grep @quarantine", dir, {
      env: { FANPLAY_E2E_PORT: String(port) },
    });
    const status = step.exitCode === 0 ? "PASS" : `FAIL (exit ${step.exitCode})`;
    if (step.exitCode !== 0) failures += 1;
    const titles = items.map((i) => `\`${i.title}\` (#${i.issue}, exp ${i.expires})`).join(", ");
    summaryLines.push(`| \`${target}\` | ${titles} | ${status} |`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${summaryLines.join("\n")}\n`, "utf8");
  }
  return failures === 0 ? 0 : 1;
}

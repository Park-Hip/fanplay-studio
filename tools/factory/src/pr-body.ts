import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { git, repoName } from "./github.ts";
import { listFiles } from "./hash.ts";
import {
  assertUniqueReplacements,
  extractTestTitles,
  parseReplacedTestFlag,
  parseReplacementLine,
  type TestReplacement,
} from "./test-gate.ts";
import { assertVerifiedBuild } from "./verified-build.ts";
import { assertSlug, gameDir, ROOT, UsageError } from "./workspace.ts";

export interface ParsedPrBody {
  issue: number;
  replacedTests: TestReplacement[];
}

function evidenceUrl(repo: string, sha: string): string {
  return `https://github.com/${repo}/commit/${sha}/checks`;
}

export function defaultPrBodyPath(slug: string): string {
  assertSlug(slug);
  return path.join(gameDir(slug), ".factory", "pr-body.md");
}

export function issueRef(value: string): number {
  const number = Number(value);
  if (!/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(number)) {
    throw new UsageError("Provide a positive GitHub issue or PR number.");
  }
  return number;
}

export function parsePrBody(body: string, repo: string, slug: string, sha: string): ParsedPrBody {
  const sections = body.replaceAll("\r\n", "\n").trim().split(/^## /m);
  const [intro, issue, change, verification] = sections;
  const ref = /^Issue\n\s*(?:Refs|Closes) #([1-9]\d*)$/.exec(issue?.trim() ?? "")?.[1];
  const summary = /^Thay đổi\n\s*([^\n]+)$/.exec(change?.trim() ?? "")?.[1];
  const lines =
    verification
      ?.trim()
      .split("\n")
      .filter((line) => line !== "") ?? [];
  if (sections.length !== 4 || intro !== "" || !ref || !summary || /\{\{[^}]+\}\}/.test(summary)) {
    throw new UsageError(
      "PR body must follow .github/pull_request_template.md. Run `pnpm factory pr-body` and update the PR.",
    );
  }
  if (
    lines[0] !== "Kiểm chứng" ||
    lines[1] !== `SHA: ${sha}` ||
    lines[2] !== `Verify ${slug}: PASS`
  ) {
    throw new UsageError(
      `PR body must record Verify ${slug}: PASS at head ${sha}. Regenerate the body.`,
    );
  }
  if (lines[3] !== `[Ảnh và báo cáo E2E (\`e2e-evidence\`)](${evidenceUrl(repo, sha)})`) {
    throw new UsageError(
      "PR body must link to the E2E checks for the current head. Regenerate the body.",
    );
  }
  const replacedTests = lines.slice(4).map((line) => {
    const parsed = parseReplacementLine(line);
    if (!parsed) {
      throw new UsageError(
        "PR body must follow .github/pull_request_template.md. Run `pnpm factory pr-body` and update the PR.",
      );
    }
    return parsed;
  });
  assertUniqueReplacements(replacedTests);
  return { issue: issueRef(ref), replacedTests };
}

export function readPrBody(body: string, repo: string, slug: string, sha: string): number {
  return parsePrBody(body, repo, slug, sha).issue;
}

export async function buildPrBody(
  slug: string,
  issue: number,
  summary: string,
  replacedSpecs: readonly string[] = [],
): Promise<string> {
  assertSlug(slug);
  const replacedTests = replacedSpecs.map((spec) => parseReplacedTestFlag(spec));
  assertUniqueReplacements(replacedTests);
  if ((await git("branch", "--show-current")) !== `issue/${issue}-${slug}`) {
    throw new UsageError(`Check out issue/${issue}-${slug} before generating its PR body.`);
  }
  const [sha, dirty, repo, template] = await Promise.all([
    git("rev-parse", "HEAD"),
    git("status", "--porcelain", "--", `games/${slug}`, "pnpm-lock.yaml"),
    repoName(),
    readFile(path.join(ROOT, ".github/pull_request_template.md"), "utf8"),
  ]);
  const report = await assertVerifiedBuild(gameDir(slug), slug);
  if (report.mode !== "full") {
    throw new UsageError(
      `Last verification of ${slug} ran in --fast mode (1 viewport only). Run full \`pnpm factory verify ${slug}\` on ${sha} before generating its PR body.`,
    );
  }
  if (dirty || report.dirty || report.commit !== sha || report.game !== slug) {
    throw new UsageError(
      `Commit your changes and run \`pnpm factory verify ${slug}\` on ${sha} first.`,
    );
  }
  if (replacedTests.length > 0) {
    const e2eDir = path.join(gameDir(slug), "e2e");
    const specFiles = (await listFiles(e2eDir))
      .filter(
        (file) =>
          file.endsWith(".spec.ts") &&
          file !== "contract.spec.ts" &&
          file !== "playthrough.spec.ts",
      )
      .sort();
    const headTitles: string[] = [];
    for (const rel of specFiles) {
      const abs = path.join(e2eDir, rel);
      headTitles.push(...extractTestTitles(await readFile(abs, "utf8"), abs));
    }
    for (const { from, to } of replacedTests) {
      if (headTitles.includes(from)) {
        throw new UsageError(
          `Replaced test "${from}" still exists in games/${slug}/e2e/*.spec.ts.`,
        );
      }
      if (!headTitles.includes(to)) {
        throw new UsageError(
          `Replacement test "${to}" does not exist in games/${slug}/e2e/*.spec.ts.`,
        );
      }
    }
  }
  const fields = {
    issue: String(issue),
    summary: summary.trim(),
    sha,
    slug,
    checks: evidenceUrl(repo, sha),
  };
  let body = template.replace(
    /\{\{(issue|summary|sha|slug|checks)\}\}/g,
    (_, field: keyof typeof fields) => fields[field],
  );
  if (replacedTests.length > 0) {
    const declarations = replacedTests
      .map(({ from, to }) => `Test thay thế: ${from} -> ${to}`)
      .join("\n\n");
    body = `${body.trimEnd()}\n\n${declarations}\n`;
  }
  parsePrBody(body, repo, slug, sha);
  return body;
}

export async function writePrBody(
  slug: string,
  issue: number,
  summary: string,
  output?: string,
  replacedSpecs: readonly string[] = [],
): Promise<string> {
  const destination = output ?? defaultPrBodyPath(slug);
  const body = await buildPrBody(slug, issue, summary, replacedSpecs);
  await mkdir(path.dirname(destination), { recursive: true });
  await writeFile(destination, body, "utf8");
  return destination;
}

import { assertValidQuarantineSource } from "./quarantine.ts";
import { extractTestTitles } from "./test-titles.ts";
import { UsageError } from "./workspace.ts";

export { extractTestTitles };

export interface TestReplacement {
  from: string;
  to: string;
}

export interface DiffFile {
  filename: string;
  additions?: number;
  patch?: string;
}

function validatePair(from: string, to: string, flagSyntax: boolean): TestReplacement {
  const hint = flagSyntax
    ? 'Use --replaced-test "<old title>=><new title>".'
    : "Use `Test thay thế: <old title> -> <new title>`.";
  if (!from || !to || /[\r\n]/.test(from) || /[\r\n]/.test(to)) {
    throw new UsageError(`Invalid replaced test declaration. ${hint}`);
  }
  if (from.includes("->") || to.includes("->")) {
    throw new UsageError(`Test titles in replacement declarations cannot contain "->". ${hint}`);
  }
  if (from === to) {
    throw new UsageError(`Replaced test "${from}" must map to a different test title.`);
  }
  return { from, to };
}

export function parseReplacedTestFlag(spec: string): TestReplacement {
  const parts = spec.split("=>");
  if (parts.length !== 2) {
    throw new UsageError('Use --replaced-test "<old title>=><new title>".');
  }
  return validatePair(parts[0]?.trim() ?? "", parts[1]?.trim() ?? "", true);
}

export function parseReplacementLine(line: string): TestReplacement | null {
  const trimmed = line.trim();
  if (!/^(?:-\s+)?Test thay thế:/.test(trimmed)) return null;
  const match = /^(?:-\s+)?Test thay thế:\s*(.+?)\s*->\s*(.+)$/.exec(trimmed);
  if (!match) {
    throw new UsageError("Use `Test thay thế: <old title> -> <new title>` in PR body.");
  }
  return validatePair(match[1]?.trim() ?? "", match[2]?.trim() ?? "", false);
}

export function assertUniqueReplacements(replacements: readonly TestReplacement[]): void {
  const seenFrom = new Set<string>();
  const seenTo = new Set<string>();
  for (const { from, to } of replacements) {
    validatePair(from, to, false);
    if (seenFrom.has(from)) {
      throw new UsageError(`Duplicate replacement declaration for test "${from}".`);
    }
    if (seenTo.has(to)) {
      throw new UsageError(
        `Duplicate replacement target "${to}": each removed test must map to its own new test.`,
      );
    }
    seenFrom.add(from);
    seenTo.add(to);
  }
}

function hasE2eConfigCast(code: string, prevCode: string): boolean {
  if (/^\s*(?:import|export)\b/.test(code)) return false;
  if (
    /\b(?:e2eConfig|__FANPLAY_E2E__)\b[^\n;]*?\bas\s+(?!const\b)/.test(code) ||
    /\bas\s+(?:unknown\s+as\s+)?(?:\(\s*)?(?:typeof\s+e2eConfig|E2EConfig)\b/.test(code) ||
    /<[^>\n]+>\s*(?:\(\s*)*(?:window\s*\.\s*)?(?:e2eConfig|__FANPLAY_E2E__)\b/.test(code) ||
    /\bE2EConfig\s*&|&\s*E2EConfig\b/.test(code)
  ) {
    return true;
  }
  return (
    (/\b(?:e2eConfig|__FANPLAY_E2E__)\s*\)?\s*$/.test(prevCode) &&
      /^\s*as\s+(?!const\b)/.test(code)) ||
    (/\bas\s*$/.test(prevCode) && /^\s*(?:\(\s*)?(?:typeof\s+e2eConfig|E2EConfig)\b/.test(code))
  );
}

function findForbiddenAddition(
  addedLine: string,
  prevLine: string,
  isE2eFile: boolean,
): string | null {
  const eslintMatch = /\beslint-disable(?:-(?:next-)?line)?\b/.exec(addedLine);
  if (eslintMatch) return eslintMatch[0];
  const code = addedLine.replace(/\/\/.*$/, "");
  const prevCode = prevLine.replace(/\/\/.*$/, "");
  const direct =
    /\b(test(?:\s*\.\s*describe)?|describe)\s*(?:\.\s*(skip|fixme|only)\b|\[\s*["'`](skip|fixme|only)["'`]\s*\])/.exec(
      code,
    );
  if (direct?.[1]) {
    return `${direct[1].replaceAll(/\s+/g, "")}.${direct[2] ?? direct[3] ?? ""}`;
  }
  const prevReceiver = /\b(test(?:\s*\.\s*describe)?|describe)\s*$/.exec(prevCode);
  const chained = /^\s*\.\s*(skip|fixme|only)\b/.exec(code);
  if (prevReceiver?.[1] && chained?.[1]) {
    return `${prevReceiver[1].replaceAll(/\s+/g, "")}.${chained[1]}`;
  }
  if (hasE2eConfigCast(code, prevCode)) return "e2eConfig type cast";
  if (
    isE2eFile &&
    (/\.\s*waitForTimeout\s*\(/.test(code) ||
      (/\.\s*$/.test(prevCode) && /^\s*waitForTimeout\s*\(/.test(code)))
  ) {
    return "waitForTimeout";
  }
  return null;
}

export function checkDiffAdditions(slug: string, files: readonly DiffFile[]): void {
  const prefix = `games/${slug}/`;
  const e2ePrefix = `games/${slug}/e2e/`;
  for (const file of files) {
    if (!file.filename.startsWith(prefix)) continue;
    const isE2eFile = file.filename.startsWith(e2ePrefix);
    if ((file.additions ?? 0) > 0 && file.patch === undefined) {
      throw new UsageError(`Could not inspect diff patch for ${file.filename}.`);
    }
    if (!file.patch) continue;
    let inHunk = false;
    let lineNumber = 0;
    let prevLine = "";
    for (const line of file.patch.replaceAll("\r\n", "\n").split("\n")) {
      if (line.startsWith("diff --git ")) {
        inHunk = false;
        prevLine = "";
        continue;
      }
      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/.exec(line);
      if (hunk?.[1]) {
        inHunk = true;
        lineNumber = Number(hunk[1]);
        prevLine = "";
        continue;
      }
      if (!inHunk) continue;
      if (line.startsWith("+")) {
        const added = line.slice(1);
        const forbidden = findForbiddenAddition(added, prevLine, isE2eFile);
        if (forbidden) {
          throw new UsageError(
            `Forbidden \`${forbidden}\` added in ${file.filename}:${lineNumber}. Do not skip, focus or weaken tests or lint.`,
          );
        }
        prevLine = added;
        lineNumber += 1;
      } else if (line.startsWith(" ")) {
        prevLine = line.slice(1);
        lineNumber += 1;
      }
    }
  }
}

export function verifyGameplayTests(
  specPath: string,
  baseSource: string | null,
  headSource: string | null,
  replacements: readonly TestReplacement[],
): void {
  assertUniqueReplacements(replacements);
  if (headSource === null) {
    throw new UsageError(`Missing ${specPath} at PR head. Do not delete gameplay tests.`);
  }
  assertValidQuarantineSource(headSource, specPath);
  const baseTitles = baseSource === null ? [] : extractTestTitles(baseSource);
  const headTitles = extractTestTitles(headSource);
  if (headTitles.length === 0) {
    throw new UsageError(`${specPath} must define at least one gameplay test.`);
  }
  const added = [...headTitles];
  const removed: string[] = [];
  for (const title of baseTitles) {
    const index = added.indexOf(title);
    if (index >= 0) added.splice(index, 1);
    else removed.push(title);
  }
  for (const { from, to } of replacements) {
    const removedIndex = removed.indexOf(from);
    if (removedIndex < 0) {
      throw new UsageError(
        `Invalid test replacement "${from} -> ${to}": "${from}" was not removed from ${specPath}.`,
      );
    }
    removed.splice(removedIndex, 1);
    if (!headTitles.includes(to)) {
      throw new UsageError(
        `Invalid test replacement "${from} -> ${to}": "${to}" does not exist in ${specPath} at head.`,
      );
    }
    const addedIndex = added.indexOf(to);
    if (addedIndex < 0) {
      throw new UsageError(
        `Invalid test replacement "${from} -> ${to}": "${to}" already existed in base and cannot replace "${from}".`,
      );
    }
    added.splice(addedIndex, 1);
  }
  if (removed.length > 0) {
    const list = removed.map((title) => `"${title}"`).join(", ");
    throw new UsageError(
      `Deleted test(s) in ${specPath} without replacement declaration: ${list}. Keep existing tests or declare \`Test thay thế: <old> -> <new>\` via \`pnpm factory pr-body --replaced-test "<old>=><new>"\`.`,
    );
  }
}

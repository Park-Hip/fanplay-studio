import { extractTestTitles, findForbiddenInSource } from "./test-ast.ts";
import { UsageError } from "./workspace.ts";

export { extractTestTitles };

export interface TestReplacement {
  from: string;
  to: string;
}

export interface DiffFile {
  filename: string;
  previous_filename?: string | undefined;
  additions?: number | undefined;
  patch?: string | undefined;
}

export interface SpecFilePair {
  path: string;
  baseSource: string | null;
  headSource: string | null;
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

export function collectSpecPaths(slug: string, files: readonly DiffFile[]): string[] {
  const e2ePrefix = `games/${slug}/e2e/`;
  const contractPath = `${e2ePrefix}contract.spec.ts`;
  const playthroughPath = `${e2ePrefix}playthrough.spec.ts`;
  const paths = new Set<string>([`${e2ePrefix}gameplay.spec.ts`]);
  for (const file of files) {
    for (const candidate of [file.filename, file.previous_filename]) {
      if (
        candidate?.startsWith(e2ePrefix) &&
        candidate.endsWith(".spec.ts") &&
        candidate !== contractPath &&
        candidate !== playthroughPath
      ) {
        paths.add(candidate);
      }
    }
  }
  return [...paths].sort();
}

function findForbiddenAddition(
  addedLine: string,
  prevLine: string,
  isE2eFile: boolean,
): string | null {
  const single = findForbiddenInSource(addedLine, { isE2eFile });
  if (single) return single.label;
  if (prevLine.trim() !== "") {
    const multiline = findForbiddenInSource(`${prevLine}\n${addedLine}`, {
      isE2eFile,
      requireLine: 2,
    });
    if (multiline) return multiline.label;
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

export function verifySpecFiles(
  slug: string,
  specs: readonly SpecFilePair[],
  replacements: readonly TestReplacement[],
): void {
  assertUniqueReplacements(replacements);
  const gameplayPath = `games/${slug}/e2e/gameplay.spec.ts`;
  const gameplayEntry = specs.find((spec) => spec.path === gameplayPath);
  if (gameplayEntry?.headSource === null) {
    throw new UsageError(`Missing ${gameplayPath} at PR head. Do not delete gameplay tests.`);
  }

  const allHeadTitles: string[] = [];
  const added: string[] = [];
  const removed: { title: string; path: string }[] = [];

  for (const spec of specs) {
    if (spec.headSource !== null) {
      const forbidden = findForbiddenInSource(spec.headSource, {
        isE2eFile: true,
        fileName: spec.path,
      });
      if (forbidden) {
        throw new UsageError(
          `Forbidden \`${forbidden.label}\` in ${spec.path}:${forbidden.line}. Do not skip, focus or weaken tests or lint.`,
        );
      }
    }
    const baseTitles =
      spec.baseSource === null ? [] : extractTestTitles(spec.baseSource, spec.path);
    const headTitles =
      spec.headSource === null ? [] : extractTestTitles(spec.headSource, spec.path);
    if (spec.path === gameplayPath && headTitles.length === 0) {
      throw new UsageError(`${spec.path} must define at least one gameplay test.`);
    }
    allHeadTitles.push(...headTitles);
    const fileAdded = [...headTitles];
    for (const title of baseTitles) {
      const index = fileAdded.indexOf(title);
      if (index >= 0) fileAdded.splice(index, 1);
      else removed.push({ title, path: spec.path });
    }
    added.push(...fileAdded);
  }

  for (let i = removed.length - 1; i >= 0; i -= 1) {
    const item = removed[i];
    if (!item) continue;
    const movedIndex = added.indexOf(item.title);
    if (movedIndex >= 0) {
      removed.splice(i, 1);
      added.splice(movedIndex, 1);
    }
  }

  const targetLabel =
    specs.length === 1 ? (specs[0]?.path ?? gameplayPath) : `games/${slug}/e2e/*.spec.ts`;
  for (const { from, to } of replacements) {
    const removedIndex = removed.findIndex((item) => item.title === from);
    if (removedIndex < 0) {
      throw new UsageError(
        `Invalid test replacement "${from} -> ${to}": "${from}" was not removed from ${targetLabel}.`,
      );
    }
    removed.splice(removedIndex, 1);
    if (!allHeadTitles.includes(to)) {
      throw new UsageError(
        `Invalid test replacement "${from} -> ${to}": "${to}" does not exist in ${targetLabel} at head.`,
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
    const paths = [...new Set(removed.map((item) => item.path))];
    const where = paths.length === 1 ? (paths[0] ?? targetLabel) : paths.join(", ");
    const list = removed.map((item) => `"${item.title}"`).join(", ");
    throw new UsageError(
      `Deleted test(s) in ${where} without replacement declaration: ${list}. Keep existing tests or declare \`Test thay thế: <old> -> <new>\` via \`pnpm factory pr-body --replaced-test "<old>=><new>"\`.`,
    );
  }
}

export function verifyGameplayTests(
  specPath: string,
  baseSource: string | null,
  headSource: string | null,
  replacements: readonly TestReplacement[],
): void {
  const slug = /^games\/([^/]+)\//.exec(specPath)?.[1] ?? "game";
  verifySpecFiles(slug, [{ path: specPath, baseSource, headSource }], replacements);
}

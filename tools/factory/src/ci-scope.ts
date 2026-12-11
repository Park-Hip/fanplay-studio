import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { runStep } from "./run.ts";
import { GAMES_DIR, listGames, ROOT, SLUG_PATTERN } from "./workspace.ts";

const exec = promisify(execFile);
const ZERO_SHA = /^0+$/;
const GAME_FILE_PATTERN = /^games\/([^/]+)\/.+$/;
const FULL_E2E_COMMAND = "pnpm test:e2e";

export interface ClassifyCiScopeInput {
  /** GitHub Actions event name (e.g. "pull_request", "push"). Defaults to "pull_request". */
  eventName?: string | undefined;
  /** Base commit or ref for PR comparison. Empty or all-zero SHA triggers full E2E. */
  base?: string | undefined;
  /** Repository-relative paths touched between base and head. */
  changedFiles: readonly string[];
  /** Game slugs currently present under `games/` at head. */
  existingGames: readonly string[];
}

export interface ResolveCiScopeOptions {
  eventName?: string | undefined;
  base?: string | undefined;
  head?: string | undefined;
  cwd?: string | undefined;
  gamesDir?: string | undefined;
}

export interface CiScopeResult {
  mode: "all" | "games";
  slugs: string[];
  command: string;
  reason: string;
}

function fullScope(reason: string): CiScopeResult {
  return { mode: "all", slugs: [], command: FULL_E2E_COMMAND, reason };
}

function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && slug.length >= 3 && slug.length <= 40;
}

function normalizeRepoPath(rawFile: string): string {
  return rawFile
    .trim()
    .replaceAll("\\", "/")
    .replace(/^(?:\.\/)+/, "");
}

export function buildCiE2eCommand(slugs: readonly string[]): string {
  if (slugs.length === 0) return FULL_E2E_COMMAND;
  const filters = slugs.map((slug) => `--filter ./games/${slug}`).join(" ");
  return `pnpm --workspace-concurrency=1 ${filters} run test:e2e`;
}

/**
 * Fail-safe E2E scope classifier: runs filtered E2E if and only if the event is `pull_request`,
 * a base ref is provided, every changed file is strictly under an existing `games/<slug>/` (plus
 * optional `pnpm-lock.yaml`), and at least one existing game slug is touched.
 */
export function classifyCiScope(input: ClassifyCiScopeInput): CiScopeResult {
  if (input.eventName !== undefined) {
    const eventName = input.eventName.trim();
    if (eventName !== "pull_request") {
      return fullScope(`event "${eventName}" always runs full E2E`);
    }
  }

  const base = input.base?.trim() ?? "";
  if (base.length === 0 || ZERO_SHA.test(base)) {
    return fullScope("missing base ref; running full E2E");
  }

  if (input.changedFiles.length === 0) {
    return fullScope("no changed files detected; running full E2E");
  }

  const existing = new Set(input.existingGames);
  const touchedSlugs = new Set<string>();

  for (const rawFile of input.changedFiles) {
    const file = normalizeRepoPath(rawFile);
    if (file.length === 0 || file.split("/").includes("..")) {
      return fullScope(`shared file changed: ${rawFile}`);
    }
    if (file === "pnpm-lock.yaml") continue;

    const match = GAME_FILE_PATTERN.exec(file);
    if (!match) {
      return fullScope(`shared file changed: ${file}`);
    }

    const slug = match[1] ?? "";
    if (!isValidSlug(slug) || !existing.has(slug)) {
      return fullScope(`game "${slug}" does not exist at head; running full E2E`);
    }
    touchedSlugs.add(slug);
  }

  if (touchedSlugs.size === 0) {
    return fullScope("no game files changed; running full E2E");
  }

  const slugs = [...touchedSlugs].sort();
  return {
    mode: "games",
    slugs,
    command: buildCiE2eCommand(slugs),
    reason: `only game files changed: ${slugs.join(", ")}`,
  };
}

export async function resolveCiScope(options: ResolveCiScopeOptions = {}): Promise<CiScopeResult> {
  if (options.eventName !== undefined && options.eventName.trim() !== "pull_request") {
    return fullScope(`event "${options.eventName.trim()}" always runs full E2E`);
  }

  const base = options.base?.trim() ?? "";
  if (base.length === 0 || ZERO_SHA.test(base)) {
    return fullScope("missing base ref; running full E2E");
  }

  const rawHead = options.head?.trim() ?? "";
  const head = rawHead.length > 0 && !ZERO_SHA.test(rawHead) ? rawHead : "HEAD";
  if (base.startsWith("-") || head.startsWith("-")) {
    return fullScope("invalid git ref; running full E2E");
  }

  const cwd = options.cwd ?? ROOT;
  const gamesDir = options.gamesDir ?? (cwd === ROOT ? GAMES_DIR : path.join(cwd, "games"));

  let changedFiles: string[];
  try {
    const { stdout } = await exec(
      "git",
      ["diff", "--no-renames", "--name-only", "-z", `${base}...${head}`],
      { cwd, maxBuffer: 16 * 1024 * 1024 },
    );
    changedFiles = stdout.split("\0").filter((entry) => entry.length > 0);
  } catch {
    return fullScope(`could not diff ${base}...${head}; running full E2E`);
  }

  const existingGames = await listGames(gamesDir);
  return classifyCiScope({
    eventName: options.eventName,
    base,
    changedFiles,
    existingGames,
  });
}

export async function runCiScope(
  options: ResolveCiScopeOptions = {},
): Promise<{ scope: CiScopeResult; exitCode: number }> {
  const cwd = options.cwd ?? ROOT;
  const scope = await resolveCiScope(options);
  const targetLabel = scope.mode === "all" ? "all (template + games)" : scope.slugs.join(", ");
  console.log(`CI E2E scope: ${targetLabel} - ${scope.reason}`);
  console.log(`▶ ${scope.command}`);
  const step = await runStep("ci-e2e", scope.command, cwd);
  return { scope, exitCode: step.exitCode };
}

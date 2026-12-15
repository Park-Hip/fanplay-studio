import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
export const TEMPLATE_DIR = path.join(ROOT, "templates", "game");
export const GAMES_DIR = path.join(ROOT, "games");
export const REF_DIR = path.join(ROOT, ".opencode", "references");
export const CONFIG_PATH = path.join(ROOT, "fanplay.config.json");

export class UsageError extends Error {}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function assertSlug(slug: string): void {
  if (!SLUG.test(slug) || slug.length > 40) {
    throw new UsageError(`"${slug}" is not a valid slug: use 1-40 chars of a-z, 0-9 and dashes.`);
  }
}

export function gameDir(slug: string): string {
  assertSlug(slug);
  return path.join(GAMES_DIR, slug);
}

/** Every path the pipeline tracks inside a game, relative and with forward slashes. */
export interface GamePaths {
  dir: string;
  prompt: string;
  gdd: string;
  spec: string;
  visualPlan: string;
  playtest: string;
  state: string;
  audit: string;
  verifyDir: string;
  verifyReport: string;
  criticReport: string;
  returnsDir: string;
  logsDir: string;
}

export function gamePaths(dir: string): GamePaths {
  const playtest = path.join(dir, ".playtest");
  return {
    dir,
    prompt: path.join(dir, "PROMPT.md"),
    gdd: path.join(dir, "GAME_DESIGN.md"),
    spec: path.join(dir, "design", "spec.json"),
    visualPlan: path.join(dir, "design", "visual-plan.json"),
    playtest,
    state: path.join(playtest, "state.json"),
    audit: path.join(playtest, "audit.jsonl"),
    verifyDir: path.join(playtest, "verify"),
    verifyReport: path.join(playtest, "verify", "report.json"),
    criticReport: path.join(playtest, "critic", "report.json"),
    returnsDir: path.join(playtest, "returns"),
    logsDir: path.join(playtest, "logs"),
  };
}

/** Build output, dependencies and evidence: never part of a game's sources. */
export const GENERATED_DIRS: ReadonlySet<string> = new Set([
  "node_modules",
  "dist",
  "test-results",
  "playwright-report",
  ".playtest",
]);

export function toPosix(relative: string): string {
  return relative.split(path.sep).join("/");
}

import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

/** Repo root the factory works on. FANPLAY_REPO_ROOT lets CI run main's tooling against another checkout. */
export function resolveRepoRoot(env: NodeJS.ProcessEnv, moduleUrl: string): string {
  const override = env.FANPLAY_REPO_ROOT?.trim();
  if (override) return path.resolve(override);
  return path.resolve(fileURLToPath(moduleUrl), "../../../..");
}

export const ROOT = resolveRepoRoot(process.env, import.meta.url);
export const TEMPLATE_DIR = path.join(ROOT, "templates", "game-shell");
export const GAMES_DIR = path.join(ROOT, "games");

/** Lowercase words joined by single hyphens, 3-40 characters. Becomes a folder and package name. */
export const SLUG_PATTERN = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

export function assertSlug(slug: string): void {
  if (!SLUG_PATTERN.test(slug) || slug.length < 3 || slug.length > 40) {
    throw new UsageError(
      `Invalid slug "${slug}". Use 3-40 lowercase letters, digits and single hyphens, e.g. "cho-dem-rush".`,
    );
  }
}

export function gameDir(slug: string): string {
  return path.join(GAMES_DIR, slug);
}

/** Metadata the factory keeps for each game in `games/<slug>/game.json`. */
export interface GameManifest {
  slug: string;
  title: string;
  /** draft → in-review → ready → submitted → live */
  status: "draft" | "in-review" | "ready" | "submitted" | "live";
  template: string;
  createdAt: string;
  /** The creator's channel, once known. Never store personal data here. */
  channel: string | null;
}

/** Slugs of every game under `gamesDir`, sorted. */
export async function listGames(gamesDir: string = GAMES_DIR): Promise<string[]> {
  // git does not keep empty folders, so games/ is missing until the first game exists.
  if (!existsSync(gamesDir)) return [];
  const entries = await readdir(gamesDir, { withFileTypes: true });
  return entries
    .filter(
      (entry) => entry.isDirectory() && existsSync(path.join(gamesDir, entry.name, "game.json")),
    )
    .map((entry) => entry.name)
    .sort();
}

export async function readManifest(slug: string): Promise<GameManifest> {
  const file = path.join(gameDir(slug), "game.json");
  if (!existsSync(file)) throw new UsageError(`No game "${slug}" (missing ${file}).`);
  return JSON.parse(await readFile(file, "utf8")) as GameManifest;
}

/** A mistake by the caller. The CLI prints it without a stack trace. */
export class UsageError extends Error {
  override readonly name = "UsageError";
}

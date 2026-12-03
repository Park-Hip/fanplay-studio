import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(fileURLToPath(import.meta.url), "../../../..");
export const TEMPLATE_DIR = path.join(ROOT, "templates", "game-phaser");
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

export async function readManifest(slug: string): Promise<GameManifest> {
  const file = path.join(gameDir(slug), "game.json");
  if (!existsSync(file)) throw new UsageError(`No game "${slug}" (missing ${file}).`);
  return JSON.parse(await readFile(file, "utf8")) as GameManifest;
}

/** A mistake by the caller. The CLI prints it without a stack trace. */
export class UsageError extends Error {
  override readonly name = "UsageError";
}

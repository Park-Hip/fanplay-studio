import type { Dirent } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { GENERATED_DIRS } from "./paths.ts";

/**
 * Directory names that never count as a game's own sources: build output, installed
 * dependencies and pipeline evidence, plus `.factory`, the legacy evidence directory left
 * behind by an older factory run (the same reason `.factory` is ignored by lint and format).
 * A directory holding only these is a leftover output folder, not a source game.
 */
export const NON_SOURCE_DIRS: ReadonlySet<string> = new Set([...GENERATED_DIRS, ".factory"]);

/** Whether a forward-slash relative path inside a game counts as source data. */
export function isSourceRelativePath(relative: string): boolean {
  const segments = relative.split(/[\\/]+/).filter((segment) => segment.length > 0);
  return segments.length > 0 && !segments.some((segment) => NON_SOURCE_DIRS.has(segment));
}

function isMissingPathError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error.code === "ENOENT" || error.code === "ENOTDIR")
  );
}

/**
 * Whether a directory holds any source file at any depth, stopping at the first one found.
 * Output-only directories are never descended into, so a leftover `node_modules` costs
 * nothing. A missing directory has no sources; any other read failure is thrown so a
 * broken game fails closed instead of being silently skipped by a gate.
 */
async function containsSourceFile(dir: string): Promise<boolean> {
  let entries: Dirent[];
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (error) {
    if (isMissingPathError(error)) return false;
    throw error;
  }
  for (const entry of entries) {
    if (NON_SOURCE_DIRS.has(entry.name)) continue;
    if (entry.isFile()) return true;
    if (entry.isDirectory() && (await containsSourceFile(path.join(dir, entry.name)))) {
      return true;
    }
  }
  return false;
}

/** Whether `gameDir` holds source data, even when `package.json` or a locked file is gone. */
export async function hasSourceFiles(gameDir: string): Promise<boolean> {
  return containsSourceFile(gameDir);
}

/**
 * Every directory under `gamesDir` that holds source files, as absolute paths sorted by slug.
 * Gates that enumerate all games use this so a directory containing only build output,
 * dependencies or evidence is not mistaken for a game, while a damaged game that still
 * holds sources (for example one missing `package.json`) stays on the list and is checked.
 */
export async function listSourceGames(gamesDir: string): Promise<string[]> {
  let entries: Dirent[];
  try {
    entries = await readdir(gamesDir, { withFileTypes: true });
  } catch (error) {
    if (isMissingPathError(error)) return [];
    throw error;
  }
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  const games: string[] = [];
  for (const name of names) {
    const dir = path.join(gamesDir, name);
    if (await hasSourceFiles(dir)) games.push(dir);
  }
  return games;
}

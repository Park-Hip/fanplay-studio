import type { Dirent } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import { GENERATED_DIRS } from "./paths.ts";

export const NON_SOURCE_DIRS: ReadonlySet<string> = new Set([...GENERATED_DIRS, ".factory"]);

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

export async function hasSourceFiles(gameDir: string): Promise<boolean> {
  return containsSourceFile(gameDir);
}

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

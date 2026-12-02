import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const IGNORED = new Set(["node_modules", "dist", "test-results", "playwright-report", ".factory"]);

/** Every file under `dir`, as sorted forward-slash relative paths. */
export async function listFiles(
  dir: string,
  ignore: ReadonlySet<string> = new Set(),
): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(dir, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"),
    )
    .filter((relative) => !relative.split("/").some((segment) => ignore.has(segment)))
    .sort();
}

/** Content hash of a directory: changes when any file is added, removed, renamed or edited. */
export async function hashDirectory(
  dir: string,
  ignore: ReadonlySet<string> = new Set(),
): Promise<string> {
  const hash = createHash("sha256");
  for (const relative of await listFiles(dir, ignore)) {
    hash
      .update(relative)
      .update("\0")
      .update(await readFile(path.join(dir, relative)))
      .update("\0");
  }
  return hash.digest("hex");
}

/** Hash of a game's sources, ignoring dependencies, build output and evidence. */
export function hashSources(gameDir: string): Promise<string> {
  return hashDirectory(gameDir, IGNORED);
}

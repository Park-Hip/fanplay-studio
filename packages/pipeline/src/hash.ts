import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { GENERATED_DIRS, toPosix } from "./paths.ts";

/** Every file under `dir` as sorted forward-slash relative paths, skipping `ignore` segments. */
export async function listFiles(
  dir: string,
  ignore: ReadonlySet<string> = new Set(),
): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(path.relative(dir, path.join(entry.parentPath, entry.name))))
    .filter((relative) => !relative.split("/").some((segment) => ignore.has(segment)))
    .sort();
}

export function sha256(data: string | Buffer): string {
  return createHash("sha256").update(data).digest("hex");
}

/** Content hash of a directory: changes when any file is added, removed, renamed or edited. */
async function hashDirectory(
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

/** Hash of a game's sources: everything except dependencies, build output and evidence. */
function hashSources(gameDir: string): Promise<string> {
  return hashDirectory(gameDir, GENERATED_DIRS);
}

export interface BuildIdentity {
  sourceHash: string;
  distHash: string;
  /** One value naming this exact build: sources plus the bundle built from them. */
  buildDigest: string;
}

export async function buildIdentity(gameDir: string): Promise<BuildIdentity> {
  const sourceHash = await hashSources(gameDir);
  const distHash = await hashDirectory(path.join(gameDir, "dist"));
  return { sourceHash, distHash, buildDigest: sha256(`${sourceHash}:${distHash}`) };
}

import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { exec } from "./exec.ts";
import { listFiles } from "./hash.ts";
import { GENERATED_DIRS, ROOT, toPosix } from "./paths.ts";

export type Writer = "design-agent" | "implement-agent" | "critic-agent";

/**
 * Files that every game keeps identical to `templates/game` (index.html and package.json up to
 * the title and name the pipeline writes). No agent may change them: they hold the Playables
 * runtime contract and the locked test wrappers.
 */
export const LOCKED_FILES: readonly string[] = [
  "AGENTS.md",
  "CLAUDE.md",
  "e2e/contract.spec.ts",
  "e2e/playthrough.spec.ts",
  "index.html",
  "package.json",
  "playwright.config.ts",
  "readiness.allow.json",
  "src/playables-bridge.ts",
  "src/viewport.ts",
  "tsconfig.json",
  "vite.config.ts",
];

/** Single writer per artifact, as in GCA: which agent may write a path inside a game. */
export function mayWrite(writer: Writer, relative: string): boolean {
  if (LOCKED_FILES.includes(relative)) return false;
  switch (writer) {
    case "design-agent":
      return relative === "GAME_DESIGN.md" || relative.startsWith("design/");
    case "implement-agent":
      return ["src/", "e2e/", "public/"].some((prefix) => relative.startsWith(prefix));
    case "critic-agent":
      return false;
  }
}

/** The content of every source file of a game, taken before an agent runs. */
interface Snapshot {
  gameDir: string;
  files: Map<string, Buffer>;
  /**
   * Repository paths outside the game that were already dirty (a workstation with work in
   * progress), with their content, so a change to them is still caught and restored.
   */
  dirtyOutside: Map<string, Buffer | undefined>;
}

/** Paths from `git status --porcelain=v1 -z`; a rename's second entry (old path) is skipped. */
export function parsePorcelainZ(stdout: string): string[] {
  const entries = stdout.split("\0");
  const paths: string[] = [];
  for (let i = 0; i < entries.length; i += 1) {
    const entry = entries[i] ?? "";
    if (entry.length < 4) continue;
    paths.push(entry.slice(3));
    if (/[RC]/.test(entry.slice(0, 2))) i += 1;
  }
  return paths;
}

async function dirtyRepoPaths(gameDir: string): Promise<string[]> {
  // Raw output: trimming would eat the leading space of a " M path" status column.
  const status = await exec("git", ["status", "--porcelain=v1", "-z", "--untracked-files=all"], {
    cwd: ROOT,
  });
  if (status.code !== 0) throw new Error(`git status failed: ${status.stderr.trim()}`);
  const prefix = `${toPosix(path.relative(ROOT, gameDir))}/`;
  return parsePorcelainZ(status.stdout).filter((file) => !file.startsWith(prefix));
}

export async function takeSnapshot(gameDir: string): Promise<Snapshot> {
  const files = new Map<string, Buffer>();
  for (const relative of await listFiles(gameDir, GENERATED_DIRS)) {
    files.set(relative, await readFile(path.join(gameDir, relative)));
  }
  const dirtyOutside = new Map<string, Buffer | undefined>();
  for (const file of await dirtyRepoPaths(gameDir)) {
    const absolute = path.join(ROOT, file);
    dirtyOutside.set(file, existsSync(absolute) ? await readFile(absolute) : undefined);
  }
  return { gameDir, files, dirtyOutside };
}

export interface OwnershipResult {
  /** Paths inside the game the writer changed, added or removed within its scope. */
  changed: string[];
  /** Paths written out of scope; each one has been restored to its snapshot state. */
  reverted: string[];
}

/**
 * Compares the game and the repository with `before`, keeps the writer's in-scope changes, and
 * restores everything else. An agent's tool list limits what it can do; this check limits what it
 * did, whatever tool it used.
 */
export async function enforceOwnership(writer: Writer, before: Snapshot): Promise<OwnershipResult> {
  const { gameDir } = before;
  const after = await listFiles(gameDir, GENERATED_DIRS);
  const touched = new Set<string>();
  for (const relative of after) {
    const old = before.files.get(relative);
    if (!old?.equals(await readFile(path.join(gameDir, relative)))) touched.add(relative);
  }
  for (const relative of before.files.keys()) {
    if (!after.includes(relative)) touched.add(relative);
  }

  const changed: string[] = [];
  const reverted: string[] = [];
  for (const relative of [...touched].sort()) {
    if (mayWrite(writer, relative)) {
      changed.push(relative);
      continue;
    }
    const target = path.join(gameDir, relative);
    const old = before.files.get(relative);
    if (old) {
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, old);
    } else {
      await rm(target, { force: true });
    }
    reverted.push(relative);
  }

  for (const file of await dirtyRepoPaths(gameDir)) {
    const absolute = path.join(ROOT, file);
    if (before.dirtyOutside.has(file)) {
      const old = before.dirtyOutside.get(file);
      const now = existsSync(absolute) ? await readFile(absolute) : undefined;
      if (old === undefined ? now === undefined : now?.equals(old) === true) continue;
      if (old === undefined) await rm(absolute, { force: true, recursive: true });
      else await writeFile(absolute, old);
    } else {
      const tracked = await exec("git", ["cat-file", "-e", `HEAD:${file}`], { cwd: ROOT });
      if (tracked.code === 0) await exec("git", ["checkout", "HEAD", "--", file], { cwd: ROOT });
      else if (existsSync(absolute)) await rm(absolute, { force: true, recursive: true });
    }
    reverted.push(`<repo>/${file}`);
  }
  return { changed, reverted };
}

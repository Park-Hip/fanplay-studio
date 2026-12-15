import { existsSync } from "node:fs";
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { exec, PNPM, tail } from "./exec.ts";
import { assertSlug, GAMES_DIR, GENERATED_DIRS, ROOT, TEMPLATE_DIR, UsageError } from "./paths.ts";

/** A filesystem-safe slug from free text, Vietnamese diacritics included ("Chuyển Đèn" -> "chuyen-den"). */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32)
    .replace(/-+$/g, "");
  return slug.length > 0 ? slug : "game";
}

/** The first free slug among `base`, `base-2`, `base-3`, ... given the taken ones. */
export function freeSlug(base: string, taken: ReadonlySet<string>): string {
  if (!taken.has(base)) return base;
  for (let n = 2; ; n += 1) {
    const candidate = `${base}-${String(n)}`;
    if (!taken.has(candidate)) return candidate;
  }
}

export async function localSlugs(): Promise<Set<string>> {
  if (!existsSync(GAMES_DIR)) return new Set();
  const entries = await readdir(GAMES_DIR, { withFileTypes: true });
  return new Set(entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name));
}

function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c,
  );
}

/**
 * Copies `templates/game` into `games/<slug>` and writes what only the pipeline owns: the package
 * name, the page title and `PROMPT.md`, the operator's idea kept verbatim.
 */
export async function scaffoldGame(
  slug: string,
  idea: string,
  target = path.join(GAMES_DIR, slug),
): Promise<string> {
  assertSlug(slug);
  if (existsSync(target)) throw new UsageError(`${target} already exists; pick another slug.`);
  await cp(TEMPLATE_DIR, target, {
    recursive: true,
    filter: (file) =>
      !path
        .relative(TEMPLATE_DIR, file)
        .split(/[\\/]/)
        .some((segment) => GENERATED_DIRS.has(segment)),
  });

  const packageFile = path.join(target, "package.json");
  const pkg = JSON.parse(await readFile(packageFile, "utf8")) as Record<string, unknown>;
  pkg.name = `@fanplay/game-${slug}`;
  pkg.description = `Fanplay game ${slug}`;
  await writeFile(packageFile, `${JSON.stringify(pkg, null, 2)}\n`);

  const indexFile = path.join(target, "index.html");
  const html = await readFile(indexFile, "utf8");
  await writeFile(
    indexFile,
    html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(slug)}</title>`),
  );

  await writeFile(path.join(target, "PROMPT.md"), `${idea.trim()}\n`);
  return target;
}

/** Links the new workspace package. Never frozen: a new game adds an importer to the lockfile. */
export async function installWorkspace(): Promise<void> {
  const result = await exec(PNPM, ["install", "--no-frozen-lockfile", "--prefer-offline"], {
    cwd: ROOT,
    timeoutMs: 10 * 60_000,
  });
  if (result.code !== 0) throw new Error(`pnpm install failed:\n${tail(result)}`);
}

import { existsSync } from "node:fs";
import { cp, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { blankBrief } from "./brief.ts";
import { assertSlug, gameDir, TEMPLATE_DIR, UsageError, type GameManifest } from "./workspace.ts";

/** Template files that are build output, caches or evidence, never copied into a new game. */
const SKIPPED = new Set(["node_modules", "dist", "test-results", "playwright-report", ".factory"]);

export function shouldCopy(relativePath: string): boolean {
  return !relativePath.split(/[\\/]/).some((segment) => SKIPPED.has(segment));
}

export interface NewGameOptions {
  slug: string;
  title: string;
  /** Override for tests. */
  templateDir?: string;
  targetDir?: string;
  now?: Date;
}

export async function createGame(options: NewGameOptions): Promise<string> {
  assertSlug(options.slug);
  const title = options.title.trim();
  if (title.length === 0) throw new UsageError("A game needs a --title.");

  const source = options.templateDir ?? TEMPLATE_DIR;
  const target = options.targetDir ?? gameDir(options.slug);
  if (existsSync(target)) throw new UsageError(`${target} already exists.`);

  await cp(source, target, {
    recursive: true,
    filter: (file) => shouldCopy(path.relative(source, file)),
  });

  const packageFile = path.join(target, "package.json");
  const pkg = JSON.parse(await readFile(packageFile, "utf8")) as Record<string, unknown>;
  pkg.name = `@fanplay/game-${options.slug}`;
  pkg.description = title;
  await writeFile(packageFile, `${JSON.stringify(pkg, null, 2)}\n`);

  const indexFile = path.join(target, "index.html");
  const html = await readFile(indexFile, "utf8");
  await writeFile(
    indexFile,
    html.replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)}</title>`),
  );

  // The title players see lives in the strings, not in index.html.
  const stringsFile = path.join(target, "src", "i18n.ts");
  await writeFile(stringsFile, withTitle(await readFile(stringsFile, "utf8"), title));

  await writeFile(path.join(target, "BRIEF.md"), blankBrief(title));

  const manifest: GameManifest = {
    slug: options.slug,
    title,
    status: "draft",
    template: path.basename(source),
    createdAt: (options.now ?? new Date()).toISOString(),
    channel: null,
  };
  await writeFile(path.join(target, "game.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  return target;
}

/**
 * Sets the `title` string of every language to `title`; the Builder translates it later if the
 * brief asks for a localized name. Fails loudly if the template's strings change shape.
 */
export function withTitle(strings: string, title: string): string {
  const pattern = /^(\s*title: )"(?:[^"\\]|\\.)*",$/gm;
  if (!pattern.test(strings)) {
    throw new Error('The template\'s src/i18n.ts has no `title: "…",` line to set the game title.');
  }
  return strings.replace(pattern, (_line, prefix: string) => `${prefix}${JSON.stringify(title)},`);
}

function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c,
  );
}

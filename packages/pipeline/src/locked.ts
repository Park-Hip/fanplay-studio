import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { LOCKED_FILES } from "./ownership.ts";

/** index.html and package.json differ from the template only in what the pipeline writes. */
function normalize(relative: string, content: string): string {
  if (relative === "index.html") return content.replace(/<title>[^<]*<\/title>/, "<title></title>");
  if (relative === "package.json") {
    const pkg = JSON.parse(content) as Record<string, unknown>;
    delete pkg.name;
    delete pkg.description;
    return JSON.stringify(pkg);
  }
  return content.replace(/\r\n/g, "\n");
}

/** Every locked file of a game that is missing or differs from `templates/game`. */
export async function lockedFileProblems(gameDir: string, templateDir: string): Promise<string[]> {
  const problems: string[] = [];
  for (const relative of LOCKED_FILES) {
    const file = path.join(gameDir, relative);
    if (!existsSync(file)) {
      problems.push(`${relative} is missing; restore it from templates/game`);
      continue;
    }
    const expected = normalize(relative, await readFile(path.join(templateDir, relative), "utf8"));
    if (normalize(relative, await readFile(file, "utf8")) !== expected) {
      problems.push(`${relative} differs from templates/game; locked files may not change`);
    }
  }
  return problems;
}

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { zipSync, type Zippable } from "fflate";
import { listFiles } from "./hash.ts";
import { assertVerifiedBuild, buildVersion } from "./verified-build.ts";

/**
 * Zips the exact build that `factory verify` passed, for upload to the Playables Developer
 * Portal. Refuses when the sources or the build changed since that verification.
 */
export async function packageGame(dir: string, slug: string): Promise<string> {
  const report = await assertVerifiedBuild(dir, slug);
  const distDir = path.join(dir, "dist");
  const files: Zippable = {};
  for (const relative of await listFiles(distDir)) {
    files[relative] = new Uint8Array(await readFile(path.join(distDir, relative)));
  }
  const output = path.join(dir, ".factory", `${slug}-${buildVersion(report)}.zip`);
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, zipSync(files, { level: 9 }));
  return output;
}

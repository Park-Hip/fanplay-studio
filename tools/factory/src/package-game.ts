import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { zipSync, type Zippable } from "fflate";
import { hashDirectory, hashSources, listFiles } from "./hash.ts";
import { readVerifyReport } from "./verify.ts";
import { UsageError } from "./workspace.ts";

/**
 * Zips the exact build that `factory verify` passed, for upload to the Playables Developer
 * Portal. Refuses when the sources or the build changed since that verification.
 */
export async function packageGame(dir: string, slug: string): Promise<string> {
  const report = await readVerifyReport(dir);
  if (!report)
    throw new UsageError(`No verification for ${slug}: run \`pnpm factory verify ${slug}\` first.`);
  if (report.verdict !== "PASS") {
    throw new UsageError(
      `Last verification of ${slug} is ${report.verdict}: ${report.reason ?? ""}`,
    );
  }
  if ((await hashSources(dir)) !== report.sourceHash) {
    throw new UsageError(
      `${slug} changed after it was verified: run \`pnpm factory verify ${slug}\` again.`,
    );
  }
  const distDir = path.join(dir, "dist");
  if ((await hashDirectory(distDir)) !== report.distHash) {
    throw new UsageError(
      `${slug}/dist differs from the verified build: run \`pnpm factory verify ${slug}\` again.`,
    );
  }

  const files: Zippable = {};
  for (const relative of await listFiles(distDir)) {
    files[relative] = new Uint8Array(await readFile(path.join(distDir, relative)));
  }
  // A commit only identifies the build if nothing was uncommitted when it was verified.
  const version =
    report.commit && !report.dirty
      ? report.commit.slice(0, 7)
      : `src-${report.sourceHash.slice(0, 7)}`;
  const output = path.join(dir, ".factory", `${slug}-${version}.zip`);
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, zipSync(files, { level: 9 }));
  return output;
}

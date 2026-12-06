import path from "node:path";
import { existsSync } from "node:fs";
import { hashDirectory, hashSources } from "./hash.ts";
import { readVerifyReport, type VerifyReport } from "./verify.ts";
import { readVerifyStatus } from "./verify-session.ts";
import { UsageError } from "./workspace.ts";

/**
 * The gate every build passes before it leaves the factory (`package`, `preview`): the last
 * verification is a PASS, and neither the sources nor `dist/` changed since.
 */
export async function assertVerifiedBuild(dir: string, slug: string): Promise<VerifyReport> {
  if (existsSync(path.join(dir, ".factory", "verify.lock"))) {
    throw new UsageError(
      `${slug} has an active or incomplete verify run. Check \`pnpm factory verify-status ${slug}\` before using a previous PASS.`,
    );
  }
  const status = readVerifyStatus(dir);
  if (status && status.state !== "PASS") {
    throw new UsageError(
      `Latest verify of ${slug} is ${status.state}: ${status.reason ?? "incomplete run"}. Run a complete verify before using a previous PASS.`,
    );
  }
  const report = await readVerifyReport(dir);
  if (!report)
    throw new UsageError(`No verification for ${slug}: run \`pnpm factory verify ${slug}\` first.`);
  if (report.verdict !== "PASS") {
    throw new UsageError(
      `Last verification of ${slug} is ${report.verdict}: ${report.reason ?? ""}`,
    );
  }
  if (report.mode !== "full") {
    throw new UsageError(
      `Last verification of ${slug} ran in --fast mode (1 viewport only). Run full \`pnpm factory verify ${slug}\` before shipping or generating a PR body.`,
    );
  }
  if ((await hashSources(dir)) !== report.sourceHash) {
    throw new UsageError(
      `${slug} changed after it was verified: run \`pnpm factory verify ${slug}\` again.`,
    );
  }
  if ((await hashDirectory(path.join(dir, "dist"))) !== report.distHash) {
    throw new UsageError(
      `${slug}/dist differs from the verified build: run \`pnpm factory verify ${slug}\` again.`,
    );
  }
  return report;
}

/** A short name for the verified build: the commit when it was clean, else the source hash. */
export function buildVersion(report: VerifyReport): string {
  return report.commit && !report.dirty
    ? report.commit.slice(0, 7)
    : `src-${report.sourceHash.slice(0, 7)}`;
}

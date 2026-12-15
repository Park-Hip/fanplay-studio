import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";
import {
  blockedAssetSmokeReport,
  runAssetSmoke,
  unexpectedAssetSmokeReport,
  writeAssetSmokePlan,
  type AssetSmokeReport,
} from "./asset-producer.ts";
import { createCloudflareFluxClient } from "./image-cloudflare.ts";

/**
 * Smoke executable for the Cloudflare FLUX adapter: exactly two sequential
 * real requests when everything succeeds (sample mockup, then asset from the
 * cropped mockup region).
 *
 * This CLI is the only place that reads `CLOUDFLARE_ACCOUNT_ID` and
 * `CLOUDFLARE_API_TOKEN` from the environment. It never prints their values.
 * When either is missing, the run is BLOCKED: the plan and a secret-free
 * report are still written and no provider call is attempted. The report is
 * written on every outcome so a failed workflow run still uploads evidence.
 * A filesystem or other unexpected failure that escapes before or during the
 * run also lands in a diagnostic report (status `failed`, empty `calls`,
 * `null` counts and `callCountsKnown: false`, since provider calls may
 * already have happened) whenever the report path itself is writable; the
 * stderr line always carries the redacted detail. Completed outcomes keep
 * their real counts instead.
 *
 * Usage: node packages/pipeline/src/image-smoke.ts [--out-dir <dir>] [--report <file>]
 */

export const ASSET_SMOKE_ACCOUNT_ENV = "CLOUDFLARE_ACCOUNT_ID";
export const ASSET_SMOKE_TOKEN_ENV = "CLOUDFLARE_API_TOKEN";
export const ASSET_SMOKE_DEFAULT_OUT_DIR = "asset-smoke-out";

async function writeReport(reportPath: string, report: AssetSmokeReport): Promise<void> {
  await mkdir(path.dirname(path.resolve(reportPath)), { recursive: true });
  await writeFile(reportPath, `${JSON.stringify(report, null, 2)}\n`);
}

function envValue(env: NodeJS.ProcessEnv, name: string): string {
  return env[name]?.trim() ?? "";
}

/** Strips the exact env credential values from an unexpected error message. */
function redactEnvSecrets(message: string, secrets: readonly string[]): string {
  let result = message;
  for (const secret of secrets) {
    if (secret.length > 0) result = result.split(secret).join("[redacted]");
  }
  return result.replace(/\s+/g, " ").trim().slice(0, 500);
}

/** Runs the smoke CLI. Returns the process exit code: 0 only on a contract-backed pass. */
export async function main(argv: string[], env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const { values } = parseArgs({
    args: argv,
    allowPositionals: false,
    options: {
      "out-dir": { type: "string" },
      report: { type: "string" },
    },
  });
  const outDir = values["out-dir"] ?? ASSET_SMOKE_DEFAULT_OUT_DIR;
  const reportPath = values.report ?? path.join(outDir, "report.json");

  const accountId = envValue(env, ASSET_SMOKE_ACCOUNT_ENV);
  const apiToken = envValue(env, ASSET_SMOKE_TOKEN_ENV);
  const missing: string[] = [];
  if (accountId.length === 0) missing.push(ASSET_SMOKE_ACCOUNT_ENV);
  if (apiToken.length === 0) missing.push(ASSET_SMOKE_TOKEN_ENV);

  try {
    if (missing.length > 0) {
      await writeAssetSmokePlan(outDir);
      const error = `BLOCKED: missing required environment variable(s): ${missing.join(", ")}`;
      const report = blockedAssetSmokeReport(new Date().toISOString(), error);
      await writeReport(reportPath, report);
      process.stderr.write(`${error}\n`);
      return 1;
    }

    const client = createCloudflareFluxClient({
      accountId,
      apiToken,
      transport: undefined,
    });
    const report = await runAssetSmoke(outDir, client);
    await writeReport(reportPath, report);
    process.stdout.write(
      `asset-smoke ${report.status}: ${String(report.callsSucceeded)} call(s) succeeded, ${String(report.callsFailed)} failed\n`,
    );
    if (report.error !== null) {
      process.stderr.write(`${report.error}\n`);
    }
    return report.status === "passed" ? 0 : 1;
  } catch (error: unknown) {
    // Unexpected failure (filesystem or otherwise) before a completed run:
    // keep a diagnostic report instead of losing the evidence entirely. The
    // run is failed, never passed, and call counts are not invented here.
    const detail = redactEnvSecrets(error instanceof Error ? error.message : String(error), [
      accountId,
      apiToken,
    ]);
    const diagnostic = unexpectedAssetSmokeReport(
      new Date().toISOString(),
      `unexpected failure escaped the smoke run (provider call counts are unavailable for this run): ${detail}`,
    );
    try {
      await writeReport(reportPath, diagnostic);
    } catch {
      // The report path itself may be the unwritable part; the stderr line
      // below is then the remaining diagnostic channel.
    }
    process.stderr.write(`${diagnostic.error ?? "unexpected failure"}\n`);
    return 1;
  }
}

const entryPoint = process.argv[1];
if (entryPoint !== undefined && import.meta.url === pathToFileURL(entryPoint).href) {
  main(process.argv.slice(2)).then(
    (code) => {
      process.exitCode = code;
    },
    (error: unknown) => {
      process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
      process.exitCode = 1;
    },
  );
}

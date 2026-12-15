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

function redactEnvSecrets(message: string, secrets: readonly string[]): string {
  let result = message;
  for (const secret of secrets) {
    if (secret.length > 0) result = result.split(secret).join("[redacted]");
  }
  return result.replace(/\s+/g, " ").trim().slice(0, 500);
}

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
    const detail = redactEnvSecrets(error instanceof Error ? error.message : String(error), [
      accountId,
      apiToken,
    ]);
    const diagnostic = unexpectedAssetSmokeReport(
      new Date().toISOString(),
      `unexpected failure escaped the smoke run (provider call counts are unavailable for this run): ${detail}`,
    );
    await writeReport(reportPath, diagnostic).catch(() => undefined);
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

import { spawn } from "node:child_process";
import { copyFile, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import path from "node:path";
import { REASONING_EFFORT } from "./pipeline-contract.ts";
import { stopProcessTree } from "./process-tree.ts";

export interface ModelCallInput<T> {
  model: string;
  prompt: string;
  images?: string[];
  schema: Record<string, unknown>;
  validate: (value: unknown) => T;
  timeoutMinutes: number;
  secretsToGuard: string[];
}

export interface ModelCallResult<T> {
  value: T;
  model: string;
  durationMs: number;
}

export class ModelTimeoutError extends Error {
  override readonly name = "ModelTimeoutError";
}

export class SecretLeakError extends Error {
  override readonly name = "SecretLeakError";
}

export type RunCodex = (
  args: string[],
  stdin: string,
  env: Record<string, string>,
  timeoutMs: number,
) => Promise<{ code: number; stderr: string }>;

const CHILD_ENV_KEYS = ["PATH", "HOME", "CODEX_HOME", "LANG"] as const;
const TOKEN_KEYS = [
  "access_token",
  "refresh_token",
  "id_token",
  "accessToken",
  "refreshToken",
  "idToken",
] as const;

function scrubbedEnv(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const key of CHILD_ENV_KEYS) {
    const value = process.env[key];
    if (value !== undefined) env[key] = value;
  }
  return env;
}

function collectTokenValues(node: unknown, out: string[], depth = 0): void {
  if (depth > 2 || typeof node !== "object" || node === null || Array.isArray(node)) return;
  const record = node as Record<string, unknown>;
  for (const key of TOKEN_KEYS) {
    const value = record[key];
    if (typeof value === "string" && value.length > 0) out.push(value);
  }
  collectTokenValues(record.tokens, out, depth + 1);
}

async function readAuthTokens(): Promise<string[]> {
  const envHome = process.env.CODEX_HOME ?? "";
  const codexHome = envHome.length > 0 ? envHome : path.join(homedir(), ".codex");
  try {
    const raw = await readFile(path.join(codexHome, "auth.json"), "utf8");
    const tokens: string[] = [];
    collectTokenValues(JSON.parse(raw) as unknown, tokens);
    return tokens;
  } catch {
    return [];
  }
}

function assertNoSecrets(raw: string, guarded: readonly string[]): void {
  for (const secret of guarded) {
    if (secret.length > 0 && raw.includes(secret)) {
      throw new SecretLeakError("model answer contains a guarded secret; refusing to return it");
    }
  }
}

function quoteForCmd(arg: string): string {
  return /[\s"&|<>^]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg;
}

function runCodex(
  args: string[],
  stdin: string,
  env: Record<string, string>,
  timeoutMs: number,
): Promise<{ code: number; stderr: string }> {
  return new Promise((resolve, reject) => {
    const onWindows = process.platform === "win32";
    const child = onWindows
      ? spawn("cmd.exe", ["/c", ["codex", ...args].map(quoteForCmd).join(" ")], {
          env,
          windowsHide: true,
          detached: true,
          stdio: ["pipe", "pipe", "pipe"],
        })
      : spawn("codex", args, {
          env,
          windowsHide: true,
          detached: true,
          stdio: ["pipe", "pipe", "pipe"],
        });
    let stderr = "";
    const killTimer = setTimeout(() => {
      const pid = child.pid;
      if (pid) void stopProcessTree(pid, { graceMs: 2_000 }).catch(() => undefined);
    }, timeoutMs);
    child.stdout.on("data", () => undefined);
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-65_536);
    });
    child.stdin.on("error", () => undefined);
    child.on("error", (error) => {
      clearTimeout(killTimer);
      reject(new Error(`cannot run codex: ${error.message}`));
    });
    child.on("close", (code) => {
      clearTimeout(killTimer);
      resolve({ code: code ?? 1, stderr });
    });
    child.stdin.write(stdin);
    child.stdin.end();
  });
}

function errorDetail(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function callModel<T>(
  input: ModelCallInput<T>,
  run?: RunCodex,
): Promise<ModelCallResult<T>> {
  const timeoutMs = input.timeoutMinutes * 60_000;
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
    throw new Error(`timeoutMinutes must be a positive number, got ${input.timeoutMinutes}`);
  }
  const started = Date.now();
  const tempDir = await mkdtemp(path.join(tmpdir(), "fanplay-codex-"));
  try {
    const schemaPath = path.join(tempDir, "schema.json");
    const answerPath = path.join(tempDir, "answer.json");
    await writeFile(schemaPath, `${JSON.stringify(input.schema, null, 2)}\n`, "utf8");
    const imageArgs: string[] = [];
    for (const [index, image] of (input.images ?? []).entries()) {
      const copied = path.join(tempDir, `image-${index}-${path.basename(image)}`);
      await copyFile(image, copied);
      imageArgs.push("-i", copied);
    }
    const args = [
      "exec",
      "--ephemeral",
      "--ignore-user-config",
      "--ignore-rules",
      "--skip-git-repo-check",
      "-s",
      "read-only",
      "-C",
      tempDir,
      "-m",
      input.model,
      "-c",
      `model_reasoning_effort=${REASONING_EFFORT}`,
      "--output-schema",
      schemaPath,
      "-o",
      answerPath,
      ...imageArgs,
      "-",
      "--color",
      "never",
    ];
    let timer: NodeJS.Timeout | undefined;
    const timedOut = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        reject(
          new ModelTimeoutError(
            `codex call for model ${input.model} exceeded ${input.timeoutMinutes} minutes`,
          ),
        );
      }, timeoutMs);
    });
    let outcome: { code: number; stderr: string };
    try {
      outcome = await Promise.race([
        (run ?? runCodex)(args, input.prompt, scrubbedEnv(), timeoutMs),
        timedOut,
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
    if (outcome.code !== 0) {
      const tail = outcome.stderr.trimEnd().split(/\r?\n/).slice(-20).join("\n");
      throw new Error(
        `codex exec failed with exit code ${outcome.code} for model ${input.model}` +
          (tail ? `:\n${tail}` : ""),
      );
    }
    let raw: string;
    try {
      raw = await readFile(answerPath, "utf8");
    } catch (error) {
      throw new Error(
        `codex did not write an answer file for model ${input.model}: ${errorDetail(error)}`,
        { cause: error },
      );
    }
    assertNoSecrets(raw, [...input.secretsToGuard, ...(await readAuthTokens())]);
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch (error) {
      throw new Error(`model ${input.model} returned invalid JSON: ${errorDetail(error)}`, {
        cause: error,
      });
    }
    const value = input.validate(parsed);
    const durationMs = Date.now() - started;
    console.log(
      `[model-call] model=${input.model} durationMs=${durationMs} answerBytes=${Buffer.byteLength(raw, "utf8")}`,
    );
    return { value, model: input.model, durationMs };
  } finally {
    await rm(tempDir, {
      recursive: true,
      force: true,
      maxRetries: 10,
      retryDelay: 100,
    }).catch(() => undefined);
  }
}

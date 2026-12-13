import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { CAPS } from "./pipeline-contract.ts";
import { stopProcessTree } from "./process-tree.ts";
import { jobKey, type WebhookJob } from "./webhook-events.ts";

export interface SpawnedCommandResult {
  code: number;
  timedOut: boolean;
  aborted: boolean;
}

export interface SpawnCommandOptions {
  cwd: string;
  env: NodeJS.ProcessEnv;
  timeoutMs: number;
  signal?: AbortSignal | undefined;
}

export type SpawnCommandFn = (
  argv: readonly string[],
  options: SpawnCommandOptions,
) => Promise<SpawnedCommandResult>;

const GIT_TIMEOUT_MS = 120_000;
const INSTALL_TIMEOUT_MS = 10 * 60_000;

function quoteForCmd(arg: string): string {
  return /[\s"&|<>^]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg;
}

/** Default spawner: detached child so timeouts and aborts can kill the whole tree. */
export function spawnCommand(
  argv: readonly string[],
  options: SpawnCommandOptions,
): Promise<SpawnedCommandResult> {
  const [command, ...args] = argv;
  if (!command) return Promise.resolve({ code: 1, timedOut: false, aborted: false });
  return new Promise((resolve) => {
    const onWindows = process.platform === "win32";
    const child = onWindows
      ? spawn("cmd.exe", ["/c", argv.map(quoteForCmd).join(" ")], {
          cwd: options.cwd,
          env: options.env,
          windowsHide: true,
          detached: true,
          stdio: ["ignore", "pipe", "pipe"],
        })
      : spawn(command, args, {
          cwd: options.cwd,
          env: options.env,
          windowsHide: true,
          detached: true,
          stdio: ["ignore", "pipe", "pipe"],
        });
    let timedOut = false;
    let aborted = false;
    let settled = false;
    const killTree = () => {
      const pid = child.pid;
      if (pid) void stopProcessTree(pid, { graceMs: 2_000 }).catch(() => undefined);
      else child.kill("SIGTERM");
    };
    const timer =
      options.timeoutMs > 0
        ? setTimeout(() => {
            timedOut = true;
            killTree();
          }, options.timeoutMs)
        : undefined;
    const onAbort = () => {
      aborted = true;
      killTree();
    };
    if (options.signal) {
      if (options.signal.aborted) onAbort();
      else options.signal.addEventListener("abort", onAbort, { once: true });
    }
    child.stdout.on("data", () => undefined);
    child.stderr.on("data", () => undefined);
    child.on("error", () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
      resolve({ code: 1, timedOut, aborted });
    });
    child.on("close", (code) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
      resolve({ code: code ?? 1, timedOut, aborted });
    });
  });
}

export function jobArgv(job: WebhookJob): string[] {
  if (job.kind === "plan") {
    return [
      "pnpm",
      "factory",
      "plan",
      "--idea",
      String(job.idea),
      "--sender",
      job.sender,
      "--json",
    ];
  }
  const argv = ["pnpm", "factory", "review", "--pr", String(job.pr)];
  if (job.sha) argv.push("--sha", job.sha);
  if (job.runId) argv.push("--run-id", job.runId);
  return [...argv, "--json"];
}

export function jobTimeoutMs(job: WebhookJob): number {
  const capMinutes = job.kind === "plan" ? CAPS.plannerCallMinutes : CAPS.reviewerCallMinutes;
  return (capMinutes + 15) * 60_000;
}

export interface WebhookRunnerOptions {
  checkout: string;
  spawnCommand?: SpawnCommandFn | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  logger?: ((line: string) => void) | undefined;
  now?: (() => number) | undefined;
}

async function lockfileHash(checkout: string): Promise<string> {
  try {
    const raw = await readFile(path.join(checkout, "pnpm-lock.yaml"));
    return createHash("sha256").update(raw).digest("hex");
  } catch {
    return "";
  }
}

/**
 * Runs one job in the service checkout: refresh `main`, install only when the
 * lockfile changed since the previous job, then spawn the plan/review command.
 * Logs exactly one start line and one end line per job, with no bodies or env.
 */
export function createWebhookJobRunner(options: WebhookRunnerOptions) {
  const spawnFn = options.spawnCommand ?? spawnCommand;
  const env = options.env ?? process.env;
  const logger =
    options.logger ??
    ((line: string) => {
      console.log(line);
    });
  const now = options.now ?? Date.now;
  let lastLockHash: string | undefined;

  return async function runWebhookJob(job: WebhookJob, signal: AbortSignal): Promise<number> {
    const key = jobKey(job);
    const startedAt = now();
    logger(`[webhook] start kind=${job.kind} key=${key}`);
    let exitCode = 1;
    try {
      const fetch = await spawnFn(["git", "fetch", "origin"], {
        cwd: options.checkout,
        env,
        timeoutMs: GIT_TIMEOUT_MS,
        signal,
      });
      if (fetch.code !== 0 || fetch.timedOut || fetch.aborted) {
        exitCode = fetch.code === 0 ? 1 : fetch.code;
      } else {
        const reset = await spawnFn(["git", "reset", "--hard", "origin/main"], {
          cwd: options.checkout,
          env,
          timeoutMs: GIT_TIMEOUT_MS,
          signal,
        });
        if (reset.code !== 0 || reset.timedOut || reset.aborted) {
          exitCode = reset.code === 0 ? 1 : reset.code;
        } else {
          const currentHash = await lockfileHash(options.checkout);
          if (currentHash !== lastLockHash) {
            const install = await spawnFn(["pnpm", "install", "--frozen-lockfile"], {
              cwd: options.checkout,
              env,
              timeoutMs: INSTALL_TIMEOUT_MS,
              signal,
            });
            if (install.code !== 0 || install.timedOut || install.aborted) {
              exitCode = install.code === 0 ? 1 : install.code;
            } else {
              lastLockHash = currentHash;
              const result = await spawnFn(jobArgv(job), {
                cwd: options.checkout,
                env,
                timeoutMs: jobTimeoutMs(job),
                signal,
              });
              exitCode = result.code;
            }
          } else {
            const result = await spawnFn(jobArgv(job), {
              cwd: options.checkout,
              env,
              timeoutMs: jobTimeoutMs(job),
              signal,
            });
            exitCode = result.code;
          }
        }
      }
    } catch {
      exitCode = 1;
    } finally {
      logger(
        `[webhook] end kind=${job.kind} key=${key} exit=${exitCode} durationMs=${now() - startedAt}`,
      );
    }
    return exitCode;
  };
}

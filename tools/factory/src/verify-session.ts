import { randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
  appendFileSync,
} from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { processExists, stopProcessTree } from "./process-tree.ts";
import { UsageError } from "./workspace.ts";

export interface VerifyStatus {
  id: string;
  pid: number;
  game: string;
  mode?: "full" | "fast";
  state: "running" | "PASS" | "FAIL" | "BLOCKED";
  startedAt: string;
  updatedAt: string;
  step: string | null;
  lastOutputAt: string | null;
  lastOutput: string | null;
  log: string;
  reason: string | null;
  workerPid: number | null;
  tests: { completed: number; total: number } | null;
}

export class VerifyBusyError extends Error {}

const filename = (dir: string, name: string) => path.join(dir, ".factory", name);

function lockOwner(lock: string): { id: string; pid: number } | undefined {
  try {
    return JSON.parse(readFileSync(lock, "utf8")) as { id: string; pid: number };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw new UsageError(`Cannot read verify lock ${lock}: ${String(error)}`);
  }
}

export function readVerifyStatus(dir: string): VerifyStatus | undefined {
  const file = filename(dir, "verify-status.json");
  if (!existsSync(file)) return undefined;
  const status = JSON.parse(readFileSync(file, "utf8")) as VerifyStatus;
  if (status.state === "running" && !processExists(status.pid)) {
    return {
      ...status,
      state: "BLOCKED",
      reason:
        "Verify owner exited before recording a result. Run verify-stop to release its stale lock.",
    };
  }
  return status;
}

export function startVerifySession(
  dir: string,
  game: string,
  timeoutMs: number,
  mode: "full" | "fast" = "full",
) {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2_147_483_647) {
    throw new UsageError("Verify timeout must be positive and no greater than 2147483647ms.");
  }
  mkdirSync(filename(dir, "verify-runs"), { recursive: true });
  const lock = filename(dir, "verify.lock");
  let fd: number;
  try {
    fd = openSync(lock, "wx");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    throw new VerifyBusyError(
      `Verify is already locked for ${game}. Use \`pnpm factory verify-status ${game}\` or \`pnpm factory verify-stop ${game}\`; do not start another run.`,
    );
  }
  const controller = new AbortController();
  const id = randomUUID();
  const cancelFile = filename(dir, `verify-cancel-${id}`);
  const status: VerifyStatus = {
    id,
    pid: process.pid,
    game,
    mode,
    state: "running",
    startedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    step: null,
    lastOutputAt: null,
    lastOutput: null,
    log: filename(dir, `verify-runs/${id}.log`),
    reason: null,
    workerPid: null,
    tests: null,
  };
  writeFileSync(fd, JSON.stringify({ id, pid: process.pid }));
  closeSync(fd);
  const persist = () => {
    status.updatedAt = new Date().toISOString();
    const temporary = filename(dir, `verify-status-${id}.tmp`);
    writeFileSync(temporary, `${JSON.stringify(status, null, 2)}\n`);
    renameSync(temporary, filename(dir, "verify-status.json"));
  };
  const log = (text: string) => {
    appendFileSync(status.log, text);
  };
  const interrupt = (signal: string) => {
    controller.abort(new Error(`Verify cancelled by ${signal}.`));
  };
  const sigint = () => {
    interrupt("SIGINT");
  };
  const sigterm = () => {
    interrupt("SIGTERM");
  };
  process.on("SIGINT", sigint);
  process.on("SIGTERM", sigterm);
  const poll = setInterval(() => {
    if (existsSync(cancelFile)) interrupt("verify-stop");
  }, 200);
  const deadline = setTimeout(() => {
    controller.abort(new Error(`Verify exceeded its ${timeoutMs / 1000}s deadline.`));
  }, timeoutMs);
  persist();
  log(`Verify ${game} ${id} started at ${status.startedAt}\n`);
  let lastPersist = 0;
  return {
    signal: controller.signal,
    status,
    step(name: string) {
      status.step = name;
      status.tests = null;
      status.lastOutput = null;
      status.lastOutputAt = null;
      persist();
    },
    worker(pid: number | null) {
      status.workerPid = pid;
      persist();
    },
    output(text: string, tests: VerifyStatus["tests"] = null) {
      log(text);
      status.tests = tests;
      status.lastOutputAt = new Date().toISOString();
      const lines = text.trim().split(/\r?\n/).filter(Boolean);
      status.lastOutput = lines.at(-1)?.slice(-300) ?? status.lastOutput;
      if (Date.now() - lastPersist > 500) {
        persist();
        lastPersist = Date.now();
      }
    },
    progress(text: string) {
      process.stdout.write(`${text}\n`);
      log(`${text}\n`);
      persist();
    },
    finish(state: "PASS" | "FAIL" | "BLOCKED", reason: string | null) {
      clearInterval(poll);
      clearTimeout(deadline);
      process.off("SIGINT", sigint);
      process.off("SIGTERM", sigterm);
      status.state = state;
      status.reason = reason;
      persist();
      log(`Verify ${state}${reason ? `: ${reason}` : ""}\n`);
      unlinkSync(lock);
      if (existsSync(cancelFile)) unlinkSync(cancelFile);
    },
  };
}

export async function stopVerify(dir: string): Promise<VerifyStatus | undefined> {
  const lock = filename(dir, "verify.lock");
  if (!existsSync(lock)) return readVerifyStatus(dir);
  const owner = lockOwner(lock);
  if (!owner) return readVerifyStatus(dir);
  if (!processExists(owner.pid)) {
    const status = readVerifyStatus(dir);
    const workerPid = status?.id === owner.id ? status.workerPid : null;
    await stopProcessTree(workerPid ?? 0, {
      runId: owner.id,
      excludePids: [process.pid],
    });
    if (workerPid && processExists(workerPid)) {
      throw new UsageError(
        "The abandoned run's worker is still cleaning up. Check verify-status before retrying.",
      );
    }
    if (status?.id === owner.id) {
      const settled: VerifyStatus = {
        ...status,
        state: "BLOCKED",
        workerPid: null,
        updatedAt: new Date().toISOString(),
        reason: "Verify owner exited before recording a result; orphaned worker stopped.",
      };
      const temporary = filename(dir, `verify-status-${owner.id}.tmp`);
      writeFileSync(temporary, `${JSON.stringify(settled, null, 2)}\n`);
      renameSync(temporary, filename(dir, "verify-status.json"));
    }
    if (existsSync(lock)) unlinkSync(lock);
    return readVerifyStatus(dir);
  }
  const cancelFile = filename(dir, `verify-cancel-${owner.id}`);
  writeFileSync(cancelFile, "cancel\n");
  const until = Date.now() + 10_000;
  while (existsSync(lock) && Date.now() < until) {
    if (lockOwner(lock)?.id !== owner.id) break;
    await delay(100);
  }
  if (existsSync(lock) && readVerifyStatus(dir)?.id === owner.id) {
    throw new UsageError(
      "Cancellation requested but cleanup has not finished. Check verify-status before retrying.",
    );
  }
  return readVerifyStatus(dir);
}

export function formatVerifyStatus(status: VerifyStatus | undefined): string {
  if (!status) return "No verify run recorded.";
  const modeSuffix = status.mode === "fast" ? " [fast]" : "";
  return [
    `Verify ${status.game}${modeSuffix}: ${status.state} (run ${status.id}, pid ${status.pid})`,
    `Step: ${status.step ?? "preflight"}; started ${status.startedAt}`,
    ...(status.tests ? [`Tests: ${status.tests.completed}/${status.tests.total} finished`] : []),
    `Last output: ${status.lastOutputAt ?? "none"}${status.lastOutput ? ` ${status.lastOutput}` : ""}`,
    `Log: ${status.log}`,
    ...(status.reason ? [`Reason: ${status.reason}`] : []),
  ].join("\n");
}

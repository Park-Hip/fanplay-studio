import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";

const exec = promisify(execFile);

export const VERIFY_RUN_ID_ENV = "FANPLAY_VERIFY_RUN_ID";
export const SIGTERM_GRACE_MS = 5_000;

export interface FindPidsOptions {
  procDir?: string | undefined;
  excludePids?: Iterable<number> | undefined;
}

export interface StopProcessTreeOptions {
  runId?: string | undefined;
  graceMs?: number | undefined;
  procDir?: string | undefined;
  excludePids?: Iterable<number> | undefined;
}

export function processExists(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

async function isLinuxZombie(pid: number, procDir: string): Promise<boolean> {
  try {
    const stat = await readFile(path.join(procDir, String(pid), "stat"), "utf8");
    const closeParen = stat.lastIndexOf(")");
    if (closeParen === -1) return false;
    const state = stat.slice(closeParen + 1).trimStart()[0];
    return state === "Z";
  } catch {
    return false;
  }
}

/**
 * Scans `/proc/<pid>/environ` on Linux for live processes carrying `envName=envValue`,
 * catching children that escaped into a separate PGID via `detached: true` (`setsid()`).
 */
export async function findPidsByEnv(
  envName: string,
  envValue: string,
  options: FindPidsOptions = {},
): Promise<number[]> {
  if (!envName || !envValue) return [];
  const procDir = options.procDir ?? "/proc";
  if (!existsSync(procDir)) return [];
  const excluded = new Set<number>([process.pid, ...(options.excludePids ?? [])]);
  const needle = `${envName}=${envValue}`;

  let entries: string[];
  try {
    entries = await readdir(procDir);
  } catch {
    return [];
  }

  const matched: number[] = [];
  for (const entry of entries) {
    if (!/^\d+$/.test(entry)) continue;
    const pid = Number(entry);
    if (!Number.isSafeInteger(pid) || pid <= 1 || excluded.has(pid)) continue;
    try {
      const raw = await readFile(path.join(procDir, entry, "environ"));
      if (raw.length === 0) continue;
      const vars = raw.toString("utf8").split("\0");
      if (vars.includes(needle) && !(await isLinuxZombie(pid, procDir))) {
        matched.push(pid);
      }
    } catch {
      // Process exited concurrently or belongs to another user.
    }
  }
  matched.sort((a, b) => a - b);
  return matched;
}

function signalPidOrGroup(
  targetPid: number,
  sig: NodeJS.Signals,
  excluded: ReadonlySet<number>,
): boolean {
  let delivered = false;
  if (targetPid > 1) {
    try {
      process.kill(-targetPid, sig);
      delivered = true;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ESRCH" && code !== "EPERM") throw error;
    }
  }
  if (targetPid > 1 && !excluded.has(targetPid)) {
    try {
      process.kill(targetPid, sig);
      delivered = true;
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code !== "ESRCH" && code !== "EPERM") throw error;
    }
  }
  return delivered;
}

function groupExists(pgid: number): boolean {
  if (pgid <= 1) return false;
  try {
    process.kill(-pgid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

async function isAlivePosix(pid: number, procDir: string): Promise<boolean> {
  if (pid <= 1) return false;
  if (processExists(pid) && !(await isLinuxZombie(pid, procDir))) return true;
  return groupExists(pid);
}

export async function stopProcessTree(
  pid: number,
  options: StopProcessTreeOptions = {},
): Promise<void> {
  if (process.platform === "win32") {
    if (pid > 0) {
      try {
        await exec("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true });
      } catch (error) {
        if (processExists(pid)) throw error;
      }
    }
    return;
  }

  const graceMs = options.graceMs ?? SIGTERM_GRACE_MS;
  const runId = options.runId?.trim() ?? "";
  const procDir = options.procDir ?? "/proc";
  const excluded = new Set<number>([process.pid, ...(options.excludePids ?? [])]);
  const tracked = new Set<number>();
  if (pid > 1 && !excluded.has(pid)) tracked.add(pid);

  if (runId) {
    for (const found of await findPidsByEnv(VERIFY_RUN_ID_ENV, runId, {
      procDir,
      excludePids: excluded,
    })) {
      tracked.add(found);
    }
  }

  let delivered = false;
  if (pid > 1 && signalPidOrGroup(pid, "SIGTERM", excluded)) delivered = true;
  for (const targetPid of tracked) {
    if (targetPid !== pid && signalPidOrGroup(targetPid, "SIGTERM", excluded)) {
      delivered = true;
    }
  }
  if (!delivered && tracked.size === 0) return;

  const deadline = Date.now() + graceMs;
  while (Date.now() < deadline) {
    await delay(50);
    for (const targetPid of [...tracked]) {
      if (!(await isAlivePosix(targetPid, procDir))) tracked.delete(targetPid);
    }
    const rootAlive = pid > 1 && !excluded.has(pid) && (await isAlivePosix(pid, procDir));
    if (!rootAlive && tracked.size === 0) {
      if (!runId) return;
      const late = await findPidsByEnv(VERIFY_RUN_ID_ENV, runId, {
        procDir,
        excludePids: excluded,
      });
      if (late.length === 0) return;
      for (const latePid of late) {
        tracked.add(latePid);
        signalPidOrGroup(latePid, "SIGTERM", excluded);
      }
    }
  }

  if (pid > 1) signalPidOrGroup(pid, "SIGKILL", excluded);
  if (runId) {
    for (const found of await findPidsByEnv(VERIFY_RUN_ID_ENV, runId, {
      procDir,
      excludePids: excluded,
    })) {
      tracked.add(found);
    }
  }
  for (const targetPid of tracked) {
    signalPidOrGroup(targetPid, "SIGKILL", excluded);
  }
  const killDeadline = Date.now() + 500;
  while (Date.now() < killDeadline) {
    const rootAlive = pid > 1 && !excluded.has(pid) && (await isAlivePosix(pid, procDir));
    const trackedAlive = await Promise.all([...tracked].map((p) => isAlivePosix(p, procDir)));
    if (!rootAlive && !trackedAlive.some(Boolean)) return;
    await delay(25);
  }
}

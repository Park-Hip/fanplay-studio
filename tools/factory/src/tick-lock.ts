import { randomUUID } from "node:crypto";
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { processExists } from "./process-tree.ts";
import { ROOT, UsageError } from "./workspace.ts";

export const BOT_SHELL_ENV_VARS = [
  "OMB_BOT_ID",
  "OMB_HARNESS_URL",
  "OMB_COMMS_TOKEN",
  "OMB_ENGINE_TAG",
  "OMB_HOOK_TOKEN_FILE",
  "OMB_HOOK_URL",
] as const;

export const DEFAULT_TICK_DIR = path.join(ROOT, ".factory", "tick");

/** Grace window for a newly opened lockfile whose owner metadata is still being written. */
const FRESH_EMPTY_LOCK_GRACE_MS = 2_000;

interface TickLockPayload {
  id: string;
  pid: number;
  slug: string;
  startedAt: string;
}

export interface AcquireTickLockOptions {
  stateDir?: string | undefined;
  pid?: number | undefined;
  now?: (() => number) | undefined;
  isProcessAlive?: ((pid: number) => boolean) | undefined;
}

export type TickLockResult =
  | { acquired: true; lockPath: string; release: () => void }
  | { acquired: false; lockPath: string; ownerPid: number | null };

export function assertOutsideBotShell(env: NodeJS.ProcessEnv = process.env): void {
  const present = BOT_SHELL_ENV_VARS.filter((key) => {
    const val = env[key];
    return typeof val === "string" && val !== "";
  });
  if (present.length > 0) {
    throw new UsageError(
      `Refusing to run \`pnpm factory tick\` inside an OpenMausBot bot shell (${present.join(", ")} detected). Run \`tick\` from systemd or an operator shell outside bot turns.`,
    );
  }
}

function readLockPayload(
  lockPath: string,
  nowMs: number,
): { status: "valid"; payload: TickLockPayload } | { status: "writing" } | { status: "stale" } {
  try {
    const raw = readFileSync(lockPath, "utf8").trim();
    if (raw === "") {
      const mtimeMs = statSync(lockPath).mtimeMs;
      return nowMs - mtimeMs < FRESH_EMPTY_LOCK_GRACE_MS
        ? { status: "writing" }
        : { status: "stale" };
    }
    const parsed = JSON.parse(raw) as Partial<TickLockPayload>;
    if (typeof parsed.id === "string" && typeof parsed.pid === "number" && parsed.pid > 0) {
      return {
        status: "valid",
        payload: {
          id: parsed.id,
          pid: parsed.pid,
          slug: typeof parsed.slug === "string" ? parsed.slug : "",
          startedAt: typeof parsed.startedAt === "string" ? parsed.startedAt : "",
        },
      };
    }
    return { status: "stale" };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { status: "stale" };
    return { status: "stale" };
  }
}

function tryCreateExclusiveLock(lockPath: string, payload: TickLockPayload): boolean {
  let fd: number;
  try {
    fd = openSync(lockPath, "wx");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  }
  try {
    writeFileSync(fd, `${JSON.stringify(payload)}\n`, "utf8");
  } finally {
    closeSync(fd);
  }
  return true;
}

/**
 * Acquires a non-blocking exclusive per-game lock at `<stateDir>/<slug>.lock`.
 * Works identically on Linux and Windows via `O_EXCL` (`wx`) plus stale-PID reclamation;
 * systemd units on Linux additionally wrap `ExecStart` with kernel `flock -n` on `<slug>.flock`.
 */
export function acquireTickLock(
  slug: string,
  options: AcquireTickLockOptions = {},
): TickLockResult {
  const stateDir = options.stateDir ?? DEFAULT_TICK_DIR;
  const now = options.now ?? Date.now;
  const pid = options.pid ?? process.pid;
  const isAlive = options.isProcessAlive ?? processExists;

  mkdirSync(stateDir, { recursive: true });
  const lockPath = path.join(stateDir, `${slug}.lock`);
  const id = randomUUID();
  const payload: TickLockPayload = {
    id,
    pid,
    slug,
    startedAt: new Date(now()).toISOString(),
  };

  let created = tryCreateExclusiveLock(lockPath, payload);
  if (!created) {
    const existing = readLockPayload(lockPath, now());
    if (existing.status === "writing") {
      return { acquired: false, lockPath, ownerPid: null };
    }
    if (existing.status === "valid" && isAlive(existing.payload.pid)) {
      return { acquired: false, lockPath, ownerPid: existing.payload.pid };
    }
    try {
      unlinkSync(lockPath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    }
    created = tryCreateExclusiveLock(lockPath, payload);
    if (!created) {
      const contender = readLockPayload(lockPath, now());
      return {
        acquired: false,
        lockPath,
        ownerPid: contender.status === "valid" ? contender.payload.pid : null,
      };
    }
  }

  let released = false;
  return {
    acquired: true,
    lockPath,
    release() {
      if (released) return;
      released = true;
      if (!existsSync(lockPath)) return;
      const current = readLockPayload(lockPath, now());
      if (current.status === "valid" && current.payload.id !== id) return;
      try {
        unlinkSync(lockPath);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    },
  };
}

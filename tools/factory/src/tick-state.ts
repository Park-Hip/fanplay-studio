import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import type { NextAction, PriorDispatchRecord } from "./next-state.ts";
import { DEFAULT_TICK_DIR } from "./tick-lock.ts";
import { UsageError } from "./workspace.ts";

export interface TickStateFile {
  version: 1;
  slug: string;
  channelId?: string | undefined;
  threadId?: string | undefined;
  lastDispatchedKey?: string | undefined;
  lastSendId?: string | undefined;
  dispatchedAt?: string | undefined;
  history?: PriorDispatchRecord[] | undefined;
}

const MAX_HISTORY_ENTRIES = 64;

export function tickStatePath(slug: string, stateDir: string = DEFAULT_TICK_DIR): string {
  return path.join(stateDir, `${slug}.json`);
}

export function readTickState(
  slug: string,
  stateDir: string = DEFAULT_TICK_DIR,
): TickStateFile | null {
  const filePath = tickStatePath(slug, stateDir);
  if (!existsSync(filePath)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(filePath, "utf8"));
  } catch (error) {
    throw new UsageError(`Corrupt tick state file at ${filePath}: ${String(error)}`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new UsageError(`Invalid tick state object at ${filePath}.`);
  }
  const obj = parsed as Record<string, unknown>;
  if (obj.version !== 1 || typeof obj.slug !== "string") {
    throw new UsageError(`Unsupported tick state version at ${filePath}.`);
  }
  const history = Array.isArray(obj.history)
    ? obj.history.filter(
        (item): item is PriorDispatchRecord =>
          typeof item === "object" &&
          item !== null &&
          typeof (item as Record<string, unknown>).action === "string",
      )
    : undefined;
  return {
    version: 1,
    slug: obj.slug,
    channelId: typeof obj.channelId === "string" ? obj.channelId : undefined,
    threadId: typeof obj.threadId === "string" ? obj.threadId : undefined,
    lastDispatchedKey:
      typeof obj.lastDispatchedKey === "string" ? obj.lastDispatchedKey : undefined,
    lastSendId: typeof obj.lastSendId === "string" ? obj.lastSendId : undefined,
    dispatchedAt: typeof obj.dispatchedAt === "string" ? obj.dispatchedAt : undefined,
    history,
  };
}

export function writeTickStateAtomic(
  state: TickStateFile,
  stateDir: string = DEFAULT_TICK_DIR,
): string {
  mkdirSync(stateDir, { recursive: true });
  const destination = tickStatePath(state.slug, stateDir);
  const tempPath = path.join(stateDir, `${state.slug}.${randomUUID()}.tmp`);
  try {
    writeFileSync(tempPath, `${JSON.stringify(state, null, 2)}\n`, "utf8");
    renameSync(tempPath, destination);
  } catch (error) {
    try {
      if (existsSync(tempPath)) unlinkSync(tempPath);
    } catch {
      // Ignore cleanup error after failed write/rename.
    }
    throw error;
  }
  return destination;
}

export function computeDedupKey(
  action: NextAction,
  prOrIssue: number,
  headSha: string,
  lastEventId: string,
): string {
  return `${action}:${prOrIssue}:${headSha}:${lastEventId}`;
}

/**
 * Deterministic OpenMausBot `sendId` matching `/^[A-Za-z0-9_-]{16,80}$/` (37 chars, `[a-f0-9-]`).
 */
export function computeSendId(slug: string, dedupKey: string): string {
  const digest = createHash("sha256").update(`${slug}:${dedupKey}`).digest("hex").slice(0, 32);
  return `tick-${digest}`;
}

export function appendDispatchHistory(
  existing: readonly PriorDispatchRecord[] | undefined,
  entry: PriorDispatchRecord,
): PriorDispatchRecord[] {
  const list = [...(existing ?? [])];
  const alreadyPresent = list.some(
    (item) =>
      item.action === entry.action &&
      (item.issue ?? null) === (entry.issue ?? null) &&
      (item.pr ?? null) === (entry.pr ?? null),
  );
  if (!alreadyPresent) list.push(entry);
  return list.slice(-MAX_HISTORY_ENTRIES);
}

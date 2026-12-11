import { botName, formatHandoff } from "./next-format.ts";
import {
  mentionsFromEnv,
  type Mentions,
  type NextAction,
  type NextDecision,
} from "./next-state.ts";
import { discoverActiveGameSlugs, inspectTickGithub } from "./tick-github.ts";
import { acquireTickLock, assertOutsideBotShell, DEFAULT_TICK_DIR } from "./tick-lock.ts";
import {
  DEFAULT_FACTORY_CHANNEL,
  isMausbotThreadBusy,
  postMausbotGroupMessage,
  resolveMausbotEndpoint,
  resolveMausbotTarget,
} from "./tick-mausbot.ts";
import {
  appendDispatchHistory,
  computeDedupKey,
  computeSendId,
  readTickState,
  writeTickStateAtomic,
  type TickStateFile,
} from "./tick-state.ts";
import { assertSlug, UsageError } from "./workspace.ts";

export type TickStatus =
  | "dispatched"
  | "dry_run"
  | "noop_locked"
  | "noop_done"
  | "noop_ci_pending"
  | "noop_same_key"
  | "noop_thread_busy";

export interface TickPlannedPayload {
  channelId: string;
  threadId: string;
  mentions: [string];
  sendId: string;
  text: string;
}

export interface TickResult {
  slug: string;
  timestamp: string;
  status: TickStatus;
  action: NextAction | "DONE" | null;
  targetBot: string | null;
  dedupKey: string | null;
  sendId: string | null;
  channelId: string | null;
  threadId: string | null;
  closedIssues: number[];
  reason: string;
  messageId?: string | null | undefined;
  dedupedByServer?: boolean | undefined;
  payload?: TickPlannedPayload | undefined;
}

export interface TickAllResult {
  timestamp: string;
  activeSlugs: string[];
  results: TickResult[];
  errors: { slug: string; exitCode: 1 | 2; error: string }[];
  exitCode: 0 | 1 | 2;
}

export interface TickOptions {
  threadId?: string | undefined;
  dryRun?: boolean | undefined;
  stateDir?: string | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  now?: (() => number) | undefined;
  pid?: number | undefined;
  isProcessAlive?: ((pid: number) => boolean) | undefined;
  fetchImpl?: typeof fetch | undefined;
  persistState?: ((state: TickStateFile, stateDir: string) => void) | undefined;
}

const MAX_TICK_TEXT_CHARS = 24_000;

const WORKER_FOOTER =
  "Kết thúc lượt bằng đúng khối bàn giao theo AGENTS.md (Verdict PASS | FAIL | BLOCKED, SHA đầy đủ 40 ký tự, link bằng chứng trên GitHub). Không gắn thẻ (@mention) bot nào và không gọi close_thread.";

export function targetMentionForAction(action: NextAction, mentions: Mentions): string {
  switch (action) {
    case "BUILD_ISSUE":
    case "FIX_PR":
    case "FIX_CI":
    case "FIX_REVIEW":
      return mentions.builder;
    case "REVIEW_PR":
    case "DIAGNOSE":
      return mentions.reviewer;
    case "SHIP_GAME":
    case "ESCALATE_HUMAN":
      return mentions.chief;
  }
}

function normalizeMentionTag(mention: string): string {
  const clean = botName(mention);
  return `@${clean}`;
}

function truncateText(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const suffix = "\n[đã cắt bớt, xem log đầy đủ trên GitHub]";
  return `${text.slice(0, limit - suffix.length)}${suffix}`;
}

export function buildTickMessageText(decision: NextDecision, mentions: Mentions): string {
  const rawMention = targetMentionForAction(decision.action, mentions);
  const headerTag = normalizeMentionTag(rawMention);
  const handoff = formatHandoff(decision, mentions, "dispatch");

  if (decision.action === "SHIP_GAME") {
    const body = [
      headerTag,
      `Action: ${decision.action}`,
      "",
      handoff,
      "",
      `Thực hiện \`skills/ship-game.md\` cho game \`${decision.slug}\` (không chạy lại full \`pnpm factory verify\` nếu CI trên \`${decision.sha}\` đã xanh) rồi gửi người link chơi thử và PR vào \`main\`. Không gọi \`close_thread\`.`,
    ].join("\n");
    return truncateText(body, MAX_TICK_TEXT_CHARS);
  }

  if (decision.action === "ESCALATE_HUMAN") {
    const body = [
      headerTag,
      `Action: ${decision.action}`,
      "",
      handoff,
      "",
      "Báo cáo nguyên văn tình trạng bị chặn và link liên quan cho người vận hành trong luồng này để người quyết định; không gọi coordinate_bots hay close_thread.",
    ].join("\n");
    return truncateText(body, MAX_TICK_TEXT_CHARS);
  }

  const body = [headerTag, `Action: ${decision.action}`, "", handoff, "", WORKER_FOOTER].join("\n");
  return truncateText(body, MAX_TICK_TEXT_CHARS);
}

export async function runTick(slug: string, options: TickOptions = {}): Promise<TickResult> {
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now;
  const stateDir = options.stateDir ?? DEFAULT_TICK_DIR;
  const dryRun = options.dryRun === true;
  const persist = options.persistState ?? writeTickStateAtomic;

  assertOutsideBotShell(env);
  assertSlug(slug);
  const endpoint = resolveMausbotEndpoint(env);

  const lock = acquireTickLock(slug, {
    stateDir,
    pid: options.pid,
    now,
    isProcessAlive: options.isProcessAlive,
  });
  if (!lock.acquired) {
    const pidLabel = lock.ownerPid !== null ? ` (pid ${lock.ownerPid})` : "";
    return {
      slug,
      timestamp: new Date(now()).toISOString(),
      status: "noop_locked",
      action: null,
      targetBot: null,
      dedupKey: null,
      sendId: null,
      channelId: null,
      threadId: null,
      closedIssues: [],
      reason: `Another tick is already running for ${slug}${pidLabel}.`,
    };
  }

  try {
    const state = readTickState(slug, stateDir);
    const githubState = await inspectTickGithub(slug, {
      env,
      dryRun,
      now,
      priorDispatches: state?.history,
    });

    if (githubState.kind === "done") {
      return {
        slug,
        timestamp: new Date(now()).toISOString(),
        status: "noop_done",
        action: "DONE",
        targetBot: null,
        dedupKey: null,
        sendId: null,
        channelId: state?.channelId ?? null,
        threadId: state?.threadId ?? null,
        closedIssues: githubState.closedIssues,
        reason: githubState.reason,
      };
    }

    if (githubState.kind === "ci_pending") {
      return {
        slug,
        timestamp: new Date(now()).toISOString(),
        status: "noop_ci_pending",
        action: null,
        targetBot: null,
        dedupKey: null,
        sendId: null,
        channelId: state?.channelId ?? null,
        threadId: state?.threadId ?? null,
        closedIssues: githubState.closedIssues,
        reason: githubState.reason,
      };
    }

    const { decision, lastEventId, closedIssues } = githubState;
    const mentions = mentionsFromEnv(env);
    const targetMention = targetMentionForAction(decision.action, mentions);
    const targetBotLabel = botName(targetMention);
    const prOrIssue = decision.pr ?? decision.issue ?? 0;
    const dedupKey = computeDedupKey(decision.action, prOrIssue, decision.sha, lastEventId);
    const sendId = computeSendId(slug, dedupKey);

    const explicitThread = options.threadId?.trim();
    const needsThreadBindingUpdate =
      explicitThread !== undefined && explicitThread !== "" && explicitThread !== state?.threadId;

    if (state?.lastDispatchedKey === dedupKey && !needsThreadBindingUpdate) {
      return {
        slug,
        timestamp: new Date(now()).toISOString(),
        status: "noop_same_key",
        action: decision.action,
        targetBot: targetBotLabel,
        dedupKey,
        sendId,
        channelId: state.channelId ?? null,
        threadId: state.threadId ?? null,
        closedIssues,
        reason: `Already dispatched key ${dedupKey}.`,
      };
    }

    const rawChannel = env.FACTORY_CHANNEL?.trim() ?? "";
    const channelRef = rawChannel !== "" ? rawChannel : DEFAULT_FACTORY_CHANNEL;
    const target = await resolveMausbotTarget({
      endpoint,
      slug,
      channelRef,
      targetBotName: targetBotLabel,
      explicitThreadId: explicitThread,
      savedThreadId: state?.threadId,
      fetchImpl: options.fetchImpl,
    });

    if (state?.lastDispatchedKey === dedupKey) {
      if (!dryRun && needsThreadBindingUpdate) {
        persist(
          {
            ...state,
            channelId: target.channelId,
            threadId: target.threadId,
          },
          stateDir,
        );
      }
      return {
        slug,
        timestamp: new Date(now()).toISOString(),
        status: "noop_same_key",
        action: decision.action,
        targetBot: target.botName,
        dedupKey,
        sendId,
        channelId: target.channelId,
        threadId: target.threadId,
        closedIssues,
        reason: `Already dispatched key ${dedupKey}.`,
      };
    }

    const busy = await isMausbotThreadBusy({
      endpoint,
      threadId: target.threadId,
      fetchImpl: options.fetchImpl,
    });
    if (busy) {
      return {
        slug,
        timestamp: new Date(now()).toISOString(),
        status: "noop_thread_busy",
        action: decision.action,
        targetBot: target.botName,
        dedupKey,
        sendId,
        channelId: target.channelId,
        threadId: target.threadId,
        closedIssues,
        reason: `Thread ${target.threadId} is currently busy or queued; deferring ${decision.action}.`,
      };
    }

    const text = buildTickMessageText(decision, mentions);
    const payload: TickPlannedPayload = {
      channelId: target.channelId,
      threadId: target.threadId,
      mentions: [target.botId],
      sendId,
      text,
    };

    if (dryRun) {
      return {
        slug,
        timestamp: new Date(now()).toISOString(),
        status: "dry_run",
        action: decision.action,
        targetBot: target.botName,
        dedupKey,
        sendId,
        channelId: target.channelId,
        threadId: target.threadId,
        closedIssues,
        reason: `Dry run: would dispatch ${decision.action} to ${target.botName}.`,
        payload,
      };
    }

    const receipt = await postMausbotGroupMessage({
      endpoint,
      channelId: target.channelId,
      threadId: target.threadId,
      targetBotId: target.botId,
      sendId,
      text,
      fetchImpl: options.fetchImpl,
    });

    const dispatchedAt = new Date(now()).toISOString();
    const updatedState: TickStateFile = {
      version: 1,
      slug,
      channelId: target.channelId,
      threadId: target.threadId,
      lastDispatchedKey: dedupKey,
      lastSendId: sendId,
      dispatchedAt,
      history: appendDispatchHistory(state?.history, {
        action: decision.action,
        issue: decision.issue,
        pr: decision.pr,
      }),
    };
    persist(updatedState, stateDir);

    return {
      slug,
      timestamp: dispatchedAt,
      status: "dispatched",
      action: decision.action,
      targetBot: target.botName,
      dedupKey,
      sendId,
      channelId: target.channelId,
      threadId: target.threadId,
      closedIssues,
      reason: decision.reason,
      messageId: receipt.messageId,
      dedupedByServer: receipt.deduped,
    };
  } finally {
    lock.release();
  }
}

export async function runTickAll(
  options: Omit<TickOptions, "threadId"> = {},
): Promise<TickAllResult> {
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now;
  assertOutsideBotShell(env);
  resolveMausbotEndpoint(env);

  const activeSlugs = await discoverActiveGameSlugs();
  const results: TickResult[] = [];
  const errors: { slug: string; exitCode: 1 | 2; error: string }[] = [];
  let exitCode: 0 | 1 | 2 = 0;

  for (const slug of activeSlugs) {
    try {
      results.push(await runTick(slug, options));
    } catch (error: unknown) {
      const isUsage = error instanceof UsageError;
      const code: 1 | 2 = isUsage ? 2 : 1;
      if (code > exitCode) exitCode = code;
      const message = error instanceof Error ? error.message : String(error);
      errors.push({ slug, exitCode: code, error: message });
    }
  }

  return {
    timestamp: new Date(now()).toISOString(),
    activeSlugs,
    results,
    errors,
    exitCode,
  };
}

export function formatTickOutput(result: TickResult, json = false): string {
  if (json) return JSON.stringify(result);
  const parts = [`[${result.timestamp}] tick ${result.slug}: ${result.status}`];
  if (result.action !== null) parts.push(`action=${result.action}`);
  if (result.targetBot !== null) parts.push(`bot=${result.targetBot}`);
  if (result.dedupKey !== null) parts.push(`key=${result.dedupKey}`);
  if (result.closedIssues.length > 0) {
    parts.push(`closed=${result.closedIssues.map((n) => `#${n}`).join(",")}`);
  }
  const summary = `${parts.join(" ")} - ${result.reason}`;
  if (result.status === "dry_run" && result.payload) {
    const { channelId, ...postBody } = result.payload;
    return `${summary}\nPOST /api/groups/${channelId}/messages\n${JSON.stringify(postBody, null, 2)}`;
  }
  return summary;
}

export function formatTickAllOutput(summary: TickAllResult, json = false): string {
  if (json) return JSON.stringify(summary);
  if (summary.activeSlugs.length === 0) {
    return `[${summary.timestamp}] tick --all: noop_done - no active game/* branches.`;
  }
  const lines = summary.results.map((r) => formatTickOutput(r, false));
  for (const err of summary.errors) {
    lines.push(
      `[${summary.timestamp}] tick ${err.slug}: error(exit=${err.exitCode}) - ${err.error}`,
    );
  }
  return lines.join("\n");
}

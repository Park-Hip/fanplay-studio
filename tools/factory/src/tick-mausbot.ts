import { UsageError } from "./workspace.ts";

export const DEFAULT_MAUSBOT_URL = "http://127.0.0.1:8799";
export const DEFAULT_FACTORY_CHANNEL = "Factory";

const BUSY_JOB_STATES = new Set(["running", "waiting", "needs-input"]);

export interface MausbotEndpoint {
  baseUrl: string;
  token: string | null;
}

export interface MausbotTarget {
  channelId: string;
  channelName: string;
  threadId: string;
  botId: string;
  botName: string;
}

export interface MausbotSendReceipt {
  ok: true;
  threadId: string;
  messageId: string | null;
  deduped: boolean;
}

function isLoopbackHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (lower === "localhost" || lower === "::1" || lower === "[::1]") return true;
  return /^127(?:\.\d{1,3}){3}$/.test(lower);
}

export function resolveMausbotEndpoint(env: NodeJS.ProcessEnv = process.env): MausbotEndpoint {
  const rawUrl = env.OPENMAUSBOT_URL?.trim() ?? "";
  const urlString = rawUrl !== "" ? rawUrl : DEFAULT_MAUSBOT_URL;
  let parsed: URL;
  try {
    parsed = new URL(urlString);
  } catch {
    throw new UsageError(`Invalid OPENMAUSBOT_URL "${urlString}".`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UsageError(
      `Unsupported protocol "${parsed.protocol}" in OPENMAUSBOT_URL "${urlString}".`,
    );
  }
  const token = env.OPENMAUSBOT_TOKEN?.trim() ?? "";
  if (!isLoopbackHost(parsed.hostname) && token === "") {
    throw new UsageError(
      `Refusing non-loopback OPENMAUSBOT_URL "${urlString}" without explicit OPENMAUSBOT_TOKEN.`,
    );
  }
  const normalized = parsed.toString().replace(/\/+$/, "");
  return { baseUrl: normalized, token: token !== "" ? token : null };
}

function authHeaders(token: string | null, withJsonBody = false): Record<string, string> {
  const headers: Record<string, string> = { Accept: "application/json" };
  if (token !== null) headers.Authorization = `Bearer ${token}`;
  if (withJsonBody) headers["Content-Type"] = "application/json";
  return headers;
}

async function requestJson(
  fetchImpl: typeof fetch,
  url: string,
  init: RequestInit,
): Promise<{ status: number; body: Record<string, unknown> }> {
  let res: Response;
  try {
    res = await fetchImpl(url, init);
  } catch (error) {
    throw new Error(`OpenMausBot request failed (${url}): ${String(error)}`, { cause: error });
  }
  const rawText = await res.text();
  if (res.status === 401 || res.status === 403) {
    throw new UsageError(
      `OpenMausBot authentication failed (HTTP ${res.status} on ${url}). Set OPENMAUSBOT_TOKEN if OMB_LOOPBACK_TRUST=service.`,
    );
  }
  if (res.status === 400 || res.status === 404 || res.status === 422) {
    throw new UsageError(
      `OpenMausBot rejected request (HTTP ${res.status} on ${url}): ${rawText.slice(0, 300)}`,
    );
  }
  if (res.status === 409 || res.status === 429 || res.status >= 500) {
    throw new Error(`OpenMausBot transient HTTP ${res.status} on ${url}: ${rawText.slice(0, 300)}`);
  }
  let parsed: unknown;
  try {
    parsed = rawText.trim() !== "" ? JSON.parse(rawText) : {};
  } catch {
    throw new Error(`OpenMausBot returned invalid JSON (HTTP ${res.status} on ${url}).`);
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error(`OpenMausBot returned non-object JSON (HTTP ${res.status} on ${url}).`);
  }
  return { status: res.status, body: parsed as Record<string, unknown> };
}

interface ParsedTask {
  id: string;
  title: string;
  archived: boolean;
}

interface ParsedBot {
  id: string;
  name: string;
}

interface ParsedGroup {
  id: string;
  name: string;
  memberIds: Set<string> | null;
  tasks: ParsedTask[];
}

function asObj(val: unknown): Record<string, unknown> | null {
  return typeof val === "object" && val !== null && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;
}

function matchesSlugPrefix(title: string, slug: string): boolean {
  const match = /^\[([a-z0-9-]+)\](?=$|[\s:\u2014\u2013-])/i.exec(title.trim());
  return match?.[1]?.toLowerCase() === slug.toLowerCase();
}

function parseBotsPayload(body: Record<string, unknown>): {
  bots: ParsedBot[];
  groups: ParsedGroup[];
} {
  const rawBots = Array.isArray(body.bots) ? body.bots : [];
  const bots: ParsedBot[] = [];
  for (const item of rawBots) {
    const obj = asObj(item);
    if (!obj) continue;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    if (id !== "" && name !== "") bots.push({ id, name });
  }

  const rawGroups = Array.isArray(body.groups)
    ? body.groups
    : Array.isArray(body.channels)
      ? body.channels
      : [];
  const groups: ParsedGroup[] = [];
  for (const item of rawGroups) {
    const obj = asObj(item);
    if (!obj) continue;
    const id = typeof obj.id === "string" ? obj.id.trim() : "";
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    if (id === "") continue;

    let memberIds: Set<string> | null = null;
    if (Array.isArray(obj.memberIds)) {
      memberIds = new Set(
        obj.memberIds.filter((m): m is string => typeof m === "string" && m.trim() !== ""),
      );
    } else if (Array.isArray(obj.members)) {
      memberIds = new Set<string>();
      for (const m of obj.members) {
        if (typeof m === "string" && m.trim() !== "") memberIds.add(m);
        const mObj = asObj(m);
        const mId =
          typeof mObj?.botId === "string"
            ? mObj.botId
            : typeof mObj?.id === "string"
              ? mObj.id
              : "";
        if (mId !== "") memberIds.add(mId);
      }
    }

    const rawTasks = Array.isArray(obj.tasks)
      ? obj.tasks
      : Array.isArray(obj.threads)
        ? obj.threads
        : [];
    const tasks: ParsedTask[] = [];
    for (const t of rawTasks) {
      const tObj = asObj(t);
      if (!tObj) continue;
      const tId =
        typeof tObj.id === "string"
          ? tObj.id.trim()
          : typeof tObj.threadId === "string"
            ? tObj.threadId.trim()
            : "";
      if (tId === "") continue;
      const title =
        typeof tObj.title === "string"
          ? tObj.title
          : typeof tObj.name === "string"
            ? tObj.name
            : "";
      const archived =
        (tObj.archivedAt !== undefined && tObj.archivedAt !== null && tObj.archivedAt !== "") ||
        tObj.archived === true;
      tasks.push({ id: tId, title, archived });
    }
    groups.push({ id, name, memberIds, tasks });
  }

  return { bots, groups };
}

async function searchFallbackThreads(
  fetchImpl: typeof fetch,
  endpoint: MausbotEndpoint,
  channelId: string,
  activeTaskIds: ReadonlySet<string>,
  slug: string,
): Promise<string[]> {
  const url = `${endpoint.baseUrl}/api/search?q=${encodeURIComponent(`game/${slug}`)}`;
  try {
    const res = await fetchImpl(url, {
      method: "GET",
      headers: authHeaders(endpoint.token),
    });
    if (!res.ok) return [];
    const parsed: unknown = await res.json();
    const obj = asObj(parsed);
    const items = Array.isArray(obj?.results)
      ? obj.results
      : Array.isArray(obj?.items)
        ? obj.items
        : Array.isArray(parsed)
          ? parsed
          : [];
    const matched = new Set<string>();
    for (const item of items) {
      const row = asObj(item);
      if (!row) continue;
      const rowGroup =
        typeof row.groupId === "string"
          ? row.groupId
          : typeof row.channelId === "string"
            ? row.channelId
            : "";
      if (rowGroup !== "" && rowGroup !== channelId) continue;
      const tId =
        typeof row.threadId === "string"
          ? row.threadId
          : typeof row.taskId === "string"
            ? row.taskId
            : "";
      if (tId !== "" && activeTaskIds.has(tId)) matched.add(tId);
    }
    return [...matched];
  } catch {
    return [];
  }
}

export async function resolveMausbotTarget(params: {
  endpoint: MausbotEndpoint;
  slug: string;
  channelRef: string;
  targetBotName: string;
  explicitThreadId?: string | undefined;
  savedThreadId?: string | undefined;
  fetchImpl?: typeof fetch | undefined;
}): Promise<MausbotTarget> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const { body } = await requestJson(fetchImpl, `${params.endpoint.baseUrl}/api/bots?messages=0`, {
    method: "GET",
    headers: authHeaders(params.endpoint.token),
  });
  const { bots, groups } = parseBotsPayload(body);

  const channelNeedle = params.channelRef.trim();
  const matchedGroups = groups.filter(
    (g) => g.id === channelNeedle || g.name.toLowerCase() === channelNeedle.toLowerCase(),
  );
  if (matchedGroups.length !== 1 || matchedGroups[0] === undefined) {
    throw new UsageError(
      matchedGroups.length === 0
        ? `Channel "${channelNeedle}" not found in OpenMausBot.`
        : `Multiple channels match "${channelNeedle}" in OpenMausBot; specify channel UUID in FACTORY_CHANNEL.`,
    );
  }
  const group = matchedGroups[0];

  const candidateBots =
    group.memberIds !== null && group.memberIds.size > 0
      ? bots.filter((b) => group.memberIds?.has(b.id))
      : bots;
  const botNeedle = params.targetBotName.replace(/^@+/, "").trim();
  const matchedBots = candidateBots.filter(
    (b) =>
      b.id === botNeedle ||
      b.name.replace(/^@+/, "").trim().toLowerCase() === botNeedle.toLowerCase(),
  );
  if (matchedBots.length !== 1 || matchedBots[0] === undefined) {
    throw new UsageError(
      matchedBots.length === 0
        ? `Target bot "${botNeedle}" not found in channel "${group.name}".`
        : `Multiple bots match "${botNeedle}" in channel "${group.name}".`,
    );
  }
  const bot = matchedBots[0];

  const explicit = params.explicitThreadId?.trim() ?? "";
  if (explicit !== "") {
    const task = group.tasks.find((t) => t.id === explicit);
    if (!task) {
      throw new UsageError(
        `Thread "${explicit}" does not belong to channel "${group.name}" (${group.id}).`,
      );
    }
    return {
      channelId: group.id,
      channelName: group.name,
      threadId: task.id,
      botId: bot.id,
      botName: bot.name,
    };
  }

  const saved = params.savedThreadId?.trim() ?? "";
  if (saved !== "") {
    const existing = group.tasks.find((t) => t.id === saved && !t.archived);
    if (existing) {
      return {
        channelId: group.id,
        channelName: group.name,
        threadId: existing.id,
        botId: bot.id,
        botName: bot.name,
      };
    }
  }

  const activeTasks = group.tasks.filter((t) => !t.archived);
  let matchedIds = activeTasks
    .filter((t) => matchesSlugPrefix(t.title, params.slug))
    .map((t) => t.id);

  if (matchedIds.length === 0) {
    const activeSet = new Set(activeTasks.map((t) => t.id));
    matchedIds = await searchFallbackThreads(
      fetchImpl,
      params.endpoint,
      group.id,
      activeSet,
      params.slug,
    );
  }

  if (matchedIds.length !== 1 || matchedIds[0] === undefined) {
    throw new UsageError(
      matchedIds.length === 0
        ? `No active thread starting with "[${params.slug}]" found in channel "${group.name}". Name the game thread "[${params.slug}] <Title>" or run \`pnpm factory tick ${params.slug} --thread <threadId>\`.`
        : `Found ${matchedIds.length} active threads matching "[${params.slug}]" in channel "${group.name}" (${matchedIds.join(", ")}). Pass \`--thread <threadId>\` to disambiguate.`,
    );
  }

  return {
    channelId: group.id,
    channelName: group.name,
    threadId: matchedIds[0],
    botId: bot.id,
    botName: bot.name,
  };
}

export async function isMausbotThreadBusy(params: {
  endpoint: MausbotEndpoint;
  threadId: string;
  fetchImpl?: typeof fetch | undefined;
}): Promise<boolean> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const url = `${params.endpoint.baseUrl}/api/threads/${encodeURIComponent(params.threadId)}/job`;
  const { body } = await requestJson(fetchImpl, url, {
    method: "GET",
    headers: authHeaders(params.endpoint.token),
  });
  const conversation = asObj(body.conversation);
  if (conversation?.busy === true) return true;
  if (typeof conversation?.queued === "number" && conversation.queued > 0) return true;

  const jobObj = asObj(body.job);
  const state =
    typeof body.state === "string"
      ? body.state
      : typeof jobObj?.state === "string"
        ? jobObj.state
        : "";
  return BUSY_JOB_STATES.has(state);
}

export async function postMausbotGroupMessage(params: {
  endpoint: MausbotEndpoint;
  channelId: string;
  threadId: string;
  targetBotId: string;
  sendId: string;
  text: string;
  fetchImpl?: typeof fetch | undefined;
}): Promise<MausbotSendReceipt> {
  const fetchImpl = params.fetchImpl ?? fetch;
  const url = `${params.endpoint.baseUrl}/api/groups/${encodeURIComponent(params.channelId)}/messages`;
  const { status, body } = await requestJson(fetchImpl, url, {
    method: "POST",
    headers: authHeaders(params.endpoint.token, true),
    body: JSON.stringify({
      threadId: params.threadId,
      mentions: [params.targetBotId],
      sendId: params.sendId,
      text: params.text,
    }),
  });
  if ((status !== 200 && status !== 202) || body.ok !== true) {
    throw new Error(
      `OpenMausBot did not accept message (HTTP ${status}): ${JSON.stringify(body).slice(0, 300)}`,
    );
  }
  const msgObj = asObj(body.message);
  return {
    ok: true,
    threadId: typeof body.threadId === "string" ? body.threadId : params.threadId,
    messageId: typeof msgObj?.id === "string" ? msgObj.id : null,
    deduped: body.deduped === true || body.replayed === true,
  };
}

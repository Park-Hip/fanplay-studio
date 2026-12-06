import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import {
  assertNoRedactionLeaks,
  redactJsonValue,
  redactLogText,
  type RedactOptions,
} from "./export-log-redact.ts";
import { assertSlug, ROOT, UsageError } from "./workspace.ts";

export interface ExportLogOptions extends RedactOptions {
  threadId?: string | undefined;
  mausbotDir?: string | undefined;
  outDir?: string | undefined;
  usagePaths?: readonly string[] | undefined;
  spansPaths?: readonly string[] | undefined;
  messagesDbPath?: string | undefined;
  chatPath?: string | undefined;
}

export interface ExportLogResult {
  slug: string;
  threadId: string | null;
  outDir: string;
  usageTurns: number;
  spanRecords: number;
  chatEntries: number;
  redactions: number;
  filesWritten: string[];
}

const plainObj = (val: unknown): Record<string, unknown> | null =>
  typeof val === "object" && val !== null && !Array.isArray(val)
    ? (val as Record<string, unknown>)
    : null;

function inferRole(obj: Record<string, unknown>): string | undefined {
  for (const key of ["role", "bot", "botName", "agent"]) {
    const raw = obj[key];
    if (typeof raw !== "string" || raw.trim() === "") continue;
    const v = raw.trim();
    const low = v.toLowerCase();
    if (low.includes("chief") || low === "tí") return "Chief";
    if (low.includes("review") || low === "ti") return "Reviewer";
    if (low.includes("build") || low === "tèo") return "Builder";
    if (key === "role" || key === "bot") return v;
  }
  return undefined;
}

function mentionsSlug(text: string, slug: string): boolean {
  const escaped = slug.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:games/|game/|game:|-${escaped}\\b|\\b${escaped}\\b)`, "i").test(text);
}

async function listJsonlInDir(dir: string): Promise<string[]> {
  if (!existsSync(dir)) return [];
  const entries = await readdir(dir, { withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && e.name.endsWith(".jsonl"))
    .map((e) => path.join(dir, e.name))
    .sort();
}

async function readJsonlRecords(files: readonly string[]): Promise<Record<string, unknown>[]> {
  const out: Record<string, unknown>[] = [];
  for (const file of files) {
    const raw = await readFile(file, "utf8");
    raw
      .replace(/^\uFEFF/, "")
      .split(/\r?\n/)
      .forEach((line, idx) => {
        const trimmed = line.trim();
        if (trimmed === "") return;
        let parsed: unknown;
        try {
          parsed = JSON.parse(trimmed);
        } catch {
          throw new UsageError(`Malformed JSON in "${file}" at line ${idx + 1}.`);
        }
        const obj = plainObj(parsed);
        if (!obj) throw new UsageError(`Expected JSON object in "${file}" at line ${idx + 1}.`);
        out.push(obj);
      });
  }
  return out;
}

function fmtHhMmSs(rawTs: unknown): string {
  if (typeof rawTs === "number" && Number.isFinite(rawTs)) {
    const ms = rawTs > 1e11 ? rawTs : rawTs * 1000;
    return new Date(ms).toISOString().slice(11, 19);
  }
  if (typeof rawTs === "string") {
    if (/^\d{2}:\d{2}:\d{2}$/.test(rawTs.trim())) return rawTs.trim();
    const ms = Date.parse(rawTs);
    if (!Number.isNaN(ms)) return new Date(ms).toISOString().slice(11, 19);
  }
  return "00:00:00";
}

const strField = (row: Record<string, unknown>, keys: readonly string[], fallback = ""): string => {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === "string") return val;
    if (typeof val === "number") return String(val);
  }
  return fallback;
};

function formatChatRows(
  slug: string,
  threadId: string | null,
  rows: readonly Record<string, unknown>[],
): { markdown: string; entryCount: number } {
  const lines: string[] = [
    "# Log chat MausBot",
    "",
    `> Xuất tự động bằng \`pnpm factory export-log ${slug}\`${threadId ? ` · Thread \`${threadId}\`` : ""}.`,
    "",
  ];
  let entryCount = 0;
  for (const row of rows) {
    const kind = strField(row, ["kind", "type"], "message").toLowerCase();
    if (kind === "digest") continue;
    const rowThread = row.thread_id ?? row.threadId;
    if (threadId && typeof rowThread === "string" && rowThread !== threadId) continue;

    const time = fmtHhMmSs(row.created_at ?? row.createdAt ?? row.startedAt ?? row.at ?? row.ts);
    const senderRaw = strField(row, ["sender", "author_name", "botName", "role"], "Người");
    const sender = senderRaw.trim() !== "" ? senderRaw : "Người";

    if (kind === "tool" || kind === "activity" || typeof row.command === "string") {
      const cmdRaw = strField(row, ["command", "detail", "content"])
        .replaceAll(/\r?\n/g, " ")
        .trim();
      const truncated = cmdRaw.length > 240 ? `${cmdRaw.slice(0, 240)}…` : cmdRaw;
      const errRaw = typeof row.error === "string" ? row.error.split(/\r?\n/, 1)[0]?.trim() : "";
      const suffix = errRaw ? ` → lỗi: \`${errRaw.slice(0, 160)}\`` : "";
      lines.push(`- ${time} · ${sender} · lệnh \`${truncated}\`${suffix}`);
      entryCount += 1;
      continue;
    }

    const body = strField(row, ["content", "body", "text"]).trim();
    if (body === "") continue;
    lines.push(`### ${time} · ${sender}`, "");
    for (const bLine of body.split(/\r?\n/)) {
      lines.push(bLine === "" ? ">" : `> ${bLine}`);
    }
    lines.push("");
    entryCount += 1;
  }
  return { markdown: `${lines.join("\n").trimEnd()}\n`, entryCount };
}

async function readMessagesFromSqlite(
  dbPath: string,
  threadId: string | null,
): Promise<Record<string, unknown>[]> {
  const sqlite = await import("node:sqlite");
  const db = new sqlite.DatabaseSync(dbPath, { readOnly: true });
  try {
    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'messages'")
      .all() as { name?: string }[];
    if (tables.length === 0) return [];
    const cols = db.prepare("PRAGMA table_info(messages)").all() as { name?: string }[];
    const colSet = new Set(cols.map((c) => c.name ?? ""));
    const hasThreadCol = colSet.has("thread_id");
    if (threadId && hasThreadCol) {
      return db.prepare("SELECT * FROM messages WHERE thread_id = ?").all(threadId);
    }
    return db.prepare("SELECT * FROM messages").all();
  } finally {
    db.close();
  }
}

export async function exportMausbotLogs(
  slug: string,
  options: ExportLogOptions = {},
): Promise<ExportLogResult> {
  assertSlug(slug);
  const baseDir =
    options.mausbotDir ?? process.env.MAUSBOT_DATA_DIR ?? path.join(homedir(), ".openmausbot");
  const outDir =
    options.outDir !== undefined && options.outDir.trim() !== ""
      ? path.resolve(options.outDir)
      : path.join(ROOT, "games", slug, ".factory", "logs");

  const usageFiles =
    options.usagePaths && options.usagePaths.length > 0
      ? [...options.usagePaths]
      : await listJsonlInDir(path.join(baseDir, "usage"));
  const spansFiles =
    options.spansPaths && options.spansPaths.length > 0
      ? [...options.spansPaths]
      : await listJsonlInDir(path.join(baseDir, "usage", "spans"));
  const dbCandidate =
    options.messagesDbPath ??
    (existsSync(path.join(baseDir, "messages.db")) ? path.join(baseDir, "messages.db") : undefined);

  if (usageFiles.length === 0 && spansFiles.length === 0 && !dbCandidate && !options.chatPath) {
    throw new UsageError(
      `No MausBot log sources found in "${baseDir}". Pass --mausbot-dir or --usage/--spans.`,
    );
  }

  const allUsage = await readJsonlRecords(usageFiles);
  const allSpans = await readJsonlRecords(spansFiles);
  const sqliteRows = dbCandidate ? await readMessagesFromSqlite(dbCandidate, null) : [];

  let threadId: string | null = options.threadId?.trim() ? options.threadId.trim() : null;
  if (!threadId) {
    const candidates = new Set<string>();
    for (const r of allUsage) {
      const tid = typeof r.threadId === "string" ? r.threadId : undefined;
      const rSlug = typeof r.slug === "string" ? r.slug : typeof r.game === "string" ? r.game : "";
      if (tid && rSlug === slug) candidates.add(tid);
    }
    for (const s of allSpans) {
      const tid = typeof s.threadId === "string" ? s.threadId : undefined;
      if (tid && mentionsSlug(JSON.stringify(s), slug)) candidates.add(tid);
    }
    for (const m of sqliteRows) {
      const tid =
        typeof m.thread_id === "string"
          ? m.thread_id
          : typeof m.threadId === "string"
            ? m.threadId
            : undefined;
      if (tid && mentionsSlug(JSON.stringify(m), slug)) candidates.add(tid);
    }
    if (candidates.size > 1) {
      throw new UsageError(
        `Multiple MausBot threads mention "${slug}" (${[...candidates].join(", ")}). Pass --thread <id>.`,
      );
    }
    threadId = [...candidates][0] ?? null;
  }

  const matchedTurnIds = new Set<string>();
  let redactions = 0;
  const filesWritten: string[] = [];
  await mkdir(outDir, { recursive: true });

  const filteredUsage = allUsage.filter((r) => {
    if (threadId && r.threadId !== threadId) return false;
    const rSlug = typeof r.slug === "string" ? r.slug : typeof r.game === "string" ? r.game : null;
    if (rSlug !== null && rSlug !== slug) return false;
    return true;
  });

  const usageLines = filteredUsage.map((raw) => {
    const clone: Record<string, unknown> = { ...raw };
    delete clone.section;
    const role = inferRole(clone);
    const ordered: Record<string, unknown> = role ? { role, ...clone } : clone;
    if (role) ordered.role = role;
    if (typeof ordered.turnId === "string") matchedTurnIds.add(ordered.turnId);
    const red = redactJsonValue(ordered, options);
    redactions += red.replacements;
    return JSON.stringify(red.value);
  });

  const usageContent = usageLines.length > 0 ? `${usageLines.join("\n")}\n` : "";
  assertNoRedactionLeaks(usageContent, "usage.jsonl");
  const usageOutPath = path.join(outDir, "usage.jsonl");
  await writeFile(usageOutPath, usageContent, "utf8");
  filesWritten.push(usageOutPath);

  let spanRecords = 0;
  if (spansFiles.length > 0) {
    const filteredSpans = allSpans.filter((s) => {
      if (threadId) return s.threadId === threadId;
      return typeof s.turnId === "string" ? matchedTurnIds.has(s.turnId) : true;
    });
    const spanLines = filteredSpans.map((raw) => {
      const clone: Record<string, unknown> = { ...raw };
      if (typeof clone.detail === "string" && clone.detail.length > 240) {
        clone.detail = `${clone.detail.slice(0, 240)}…`;
      }
      const red = redactJsonValue(clone, options);
      redactions += red.replacements;
      return JSON.stringify(red.value);
    });
    spanRecords = spanLines.length;
    const spansContent = spanLines.length > 0 ? `${spanLines.join("\n")}\n` : "";
    assertNoRedactionLeaks(spansContent, "spans.jsonl");
    const spansOutPath = path.join(outDir, "spans.jsonl");
    await writeFile(spansOutPath, spansContent, "utf8");
    filesWritten.push(spansOutPath);
  }

  let chatEntries = 0;
  if (options.chatPath) {
    const rawChat = await readFile(options.chatPath, "utf8");
    let formatted: string;
    if (options.chatPath.endsWith(".jsonl")) {
      const rows = await readJsonlRecords([options.chatPath]);
      const built = formatChatRows(slug, threadId, rows);
      formatted = built.markdown;
      chatEntries = built.entryCount;
    } else {
      formatted = rawChat;
      chatEntries = rawChat.split(/\r?\n/).filter((l) => l.startsWith("### ")).length;
    }
    const red = redactLogText(formatted, options);
    redactions += red.replacements;
    assertNoRedactionLeaks(red.text, "chat.md");
    const chatOutPath = path.join(outDir, "chat.md");
    await writeFile(chatOutPath, red.text, "utf8");
    filesWritten.push(chatOutPath);
  } else if (dbCandidate) {
    const rows = threadId ? sqliteRows.filter((r) => r.thread_id === threadId) : sqliteRows;
    const built = formatChatRows(slug, threadId, rows);
    chatEntries = built.entryCount;
    const red = redactLogText(built.markdown, options);
    redactions += red.replacements;
    assertNoRedactionLeaks(red.text, "chat.md");
    const chatOutPath = path.join(outDir, "chat.md");
    await writeFile(chatOutPath, red.text, "utf8");
    filesWritten.push(chatOutPath);
  }

  return {
    slug,
    threadId,
    outDir,
    usageTurns: usageLines.length,
    spanRecords,
    chatEntries,
    redactions,
    filesWritten,
  };
}

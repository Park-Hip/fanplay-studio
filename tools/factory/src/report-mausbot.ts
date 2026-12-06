import { readFile } from "node:fs/promises";
import { mergeTimeWindows, sumTimeWindowsMinutes } from "./report-timeline.ts";
import type {
  CostAggregateRow,
  IssueMetric,
  MausbotCostReport,
  PriceSource,
  TurnWindow,
} from "./report-types.ts";
import { UsageError } from "./workspace.ts";

interface PricingMatch {
  inPerM: number;
  cacheReadPerM: number;
  cacheWritePerM: number;
  outPerM: number;
  label: string;
  source: "estimated" | "fallback";
}

const KNOWN_RATES = {
  opus: { inPerM: 4, cacheReadPerM: 0.4, cacheWritePerM: 5, outPerM: 20, label: "Claude Opus 5.5" },
  sonnet: {
    inPerM: 2,
    cacheReadPerM: 0.2,
    cacheWritePerM: 2.5,
    outPerM: 10,
    label: "Claude Sonnet 5.5",
  },
  haiku: {
    inPerM: 0.8,
    cacheReadPerM: 0.08,
    cacheWritePerM: 1,
    outPerM: 4,
    label: "Claude Haiku",
  },
  terra: { inPerM: 1, cacheReadPerM: 0.05, cacheWritePerM: 1, outPerM: 5, label: "GPT-6.1-Terra" },
  luna: {
    inPerM: 0.1,
    cacheReadPerM: 0.01,
    cacheWritePerM: 0.1,
    outPerM: 0.5,
    label: "GPT-6-Luna",
  },
  deepseekFlash: {
    inPerM: 0.14,
    cacheReadPerM: 0.014,
    cacheWritePerM: 0.14,
    outPerM: 0.28,
    label: "deepseek/deepseek-v4.1-flash",
  },
  deepseekReasoner: {
    inPerM: 0.55,
    cacheReadPerM: 0.14,
    cacheWritePerM: 0.55,
    outPerM: 2.19,
    label: "DeepSeek Reasoner",
  },
  deepseek: {
    inPerM: 0.27,
    cacheReadPerM: 0.07,
    cacheWritePerM: 0.27,
    outPerM: 1.1,
    label: "DeepSeek",
  },
} as const;

export function resolveModelPricing(bot: string, model: string | undefined): PricingMatch {
  const m = (model ?? "").trim().toLowerCase();
  if (m !== "" && m !== "agent-default" && m !== "default" && m !== "unknown") {
    if (m.includes("opus")) return { ...KNOWN_RATES.opus, source: "estimated" };
    if (m.includes("sonnet")) return { ...KNOWN_RATES.sonnet, source: "estimated" };
    if (m.includes("haiku")) return { ...KNOWN_RATES.haiku, source: "estimated" };
    if (m.includes("terra")) return { ...KNOWN_RATES.terra, source: "estimated" };
    if (m.includes("luna")) return { ...KNOWN_RATES.luna, source: "estimated" };
    if (m.includes("deepseek") && m.includes("flash")) {
      return { ...KNOWN_RATES.deepseekFlash, source: "estimated" };
    }
    if (m.includes("deepseek") && (m.includes("reasoner") || m.includes("r1"))) {
      return { ...KNOWN_RATES.deepseekReasoner, source: "estimated" };
    }
    if (m.includes("deepseek")) return { ...KNOWN_RATES.deepseek, source: "estimated" };
  }
  const b = bot.toLowerCase();
  if (b.includes("chief") || b === "tí") {
    return { ...KNOWN_RATES.sonnet, label: "fallback (sonnet)", source: "fallback" };
  }
  if (b.includes("review") || b === "ti") {
    return { ...KNOWN_RATES.terra, label: "fallback (terra)", source: "fallback" };
  }
  return { ...KNOWN_RATES.luna, label: "fallback (luna)", source: "fallback" };
}

export interface ParseMausbotOptions {
  slug?: string | undefined;
  issues?: readonly IssueMetric[] | undefined;
  logPath?: string | undefined;
}

const roundUsd = (value: number): number => Math.round(value * 1_000_000) / 1_000_000;
const roundPct = (value: number): number => Math.round(value * 10) / 10;
const SOURCE_ORDER: readonly PriceSource[] = ["reported", "estimated", "fallback"];

function pickString(obj: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim() !== "") return val.trim();
  }
  return undefined;
}

function pickNumber(
  obj: Record<string, unknown>,
  keys: readonly string[],
  lineNo: number,
): { found: boolean; value: number } {
  for (const key of keys) {
    if (!(key in obj)) continue;
    const val = obj[key];
    if (val === undefined || val === null || (typeof val === "string" && val.trim() === "")) {
      continue;
    }
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      throw new UsageError(`Invalid numeric field "${key}" in MausBot log at line ${lineNo}.`);
    }
    return { found: true, value: val };
  }
  return { found: false, value: 0 };
}

function parseEpochMs(val: unknown): number | null {
  if (typeof val === "number" && Number.isFinite(val) && val > 0) {
    return val > 1e11 ? val : val * 1000;
  }
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Date.parse(val);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

function parseTurnWindow(obj: Record<string, unknown>, bot: string): TurnWindow | null {
  let startMs: number | null = null;
  for (const k of ["startedAt", "started_at", "start", "startTime"]) {
    startMs = parseEpochMs(obj[k]);
    if (startMs !== null) break;
  }
  let endMs: number | null = null;
  for (const k of ["endedAt", "ended_at", "end", "endTime"]) {
    endMs = parseEpochMs(obj[k]);
    if (endMs !== null) break;
  }
  if (startMs !== null && endMs !== null && endMs > startMs) return { startMs, endMs, bot };

  let durationMs: number | null = null;
  for (const [k, mult] of [
    ["durationMs", 1],
    ["duration_ms", 1],
    ["durationSeconds", 1000],
    ["duration_seconds", 1000],
    ["duration", 1000],
  ] as const) {
    const raw = obj[k];
    if (typeof raw === "number" && Number.isFinite(raw) && raw > 0) {
      durationMs = raw * mult;
      break;
    }
  }
  if (durationMs !== null) {
    if (startMs !== null) return { startMs, endMs: startMs + durationMs, bot };
    const anchor =
      endMs ?? parseEpochMs(pickString(obj, ["at", "timestamp", "ts", "created_at"]) ?? null);
    if (anchor !== null) return { startMs: anchor - durationMs, endMs: anchor, bot };
  }
  return null;
}

function inferPhaseFromTimestamp(
  timestamp: string | undefined,
  issues: readonly IssueMetric[] | undefined,
): string {
  if (!timestamp || !issues || issues.length === 0) return "Chưa phân loại";
  const ms = Date.parse(timestamp);
  if (Number.isNaN(ms)) return "Chưa phân loại";
  const sorted = [...issues].sort((a, b) => a.number - b.number);
  const firstStart = Date.parse(sorted[0]?.effectiveStartAt ?? "");
  if (Number.isFinite(firstStart) && ms < firstStart) return "Viết mô tả game và chia việc";
  for (const issue of sorted) {
    const start = Date.parse(issue.effectiveStartAt);
    const end = issue.closedAt ? Date.parse(issue.closedAt) : Number.POSITIVE_INFINITY;
    if (ms >= start && ms <= end) return `Issue #${issue.number}`;
  }
  const allClosed = sorted.every((i) => i.closedAt !== null);
  const lastEnd = Math.max(...sorted.map((i) => (i.closedAt ? Date.parse(i.closedAt) : 0)));
  if (allClosed && ms > lastEnd) return "Ship và đưa vào main";
  const latest = [...sorted].reverse().find((i) => ms >= Date.parse(i.effectiveStartAt));
  return latest ? `Issue #${latest.number}` : "Viết mô tả game và chia việc";
}

const plainRecord = (value: unknown): Record<string, unknown> | null =>
  typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

interface Bucket extends CostAggregateRow {
  modelSet: Set<string>;
  sourceSet: Set<PriceSource>;
  windows: TurnWindow[];
}

const emptyBucket = (key: string): Bucket => ({
  key,
  models: [],
  modelSet: new Set<string>(),
  sourceSet: new Set<PriceSource>(),
  windows: [],
  turns: 0,
  activeMinutes: 0,
  uncachedInputTokens: 0,
  cachedInputTokens: 0,
  cacheCreationTokens: 0,
  totalInputTokens: 0,
  outputTokens: 0,
  costUsd: 0,
  reportedCostUsd: 0,
  estimatedCostUsd: 0,
  fallbackCostUsd: 0,
  priceSources: [],
  nullCostTurns: 0,
  sharePercent: 0,
});

const UNCACHED_IN_KEYS = ["uncachedInput", "uncached_input", "uncached_input_tokens"];
const IN_KEYS = ["input", "input_tokens", "prompt_tokens"];
const TOTAL_CACHED_KEYS = ["cachedInput", "cached_input", "cached_tokens"];
const SEPARATE_CREAD_KEYS = ["cache_read", "cache_read_tokens", "cache_read_input_tokens"];
const CWRITE_KEYS = ["cache_creation", "cache_creation_tokens", "cache_creation_input_tokens"];
const OUT_KEYS = ["output", "output_tokens", "completion_tokens"];
const COST_KEYS = ["cost_usd", "costUsd", "cost"];
const BOT_KEYS = ["bot", "role", "botName", "agent"];

export function parseMausbotLog(
  content: string,
  options: ParseMausbotOptions = {},
): MausbotCostReport {
  const botMap = new Map<string, Bucket>();
  const phaseMap = new Map<string, Bucket>();
  const rawTurnWindows: TurnWindow[] = [];
  const totalSources = new Set<PriceSource>();
  let parsedCount = 0;
  let totalTurns = 0;
  let uncachedInputTokens = 0;
  let cachedInputTokens = 0;
  let cacheCreationTokens = 0;
  let outputTokens = 0;
  let reportedCostUsd = 0;
  let estimatedCostUsd = 0;
  let fallbackCostUsd = 0;
  let nullCostTurns = 0;

  content
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .forEach((rawLine, index) => {
      const trimmed = rawLine.trim();
      if (trimmed === "") return;
      const lineNo = index + 1;
      parsedCount += 1;
      let decoded: unknown;
      try {
        decoded = JSON.parse(trimmed);
      } catch {
        throw new UsageError(`Malformed JSON in MausBot log at line ${lineNo}.`);
      }
      const obj = plainRecord(decoded);
      if (!obj) throw new UsageError(`Expected JSON object in MausBot log at line ${lineNo}.`);
      const bot = pickString(obj, BOT_KEYS);
      if (!bot) {
        throw new UsageError(
          `Missing "bot", "role", or "botName" in MausBot log at line ${lineNo}.`,
        );
      }

      const usage = plainRecord(obj.usage) ?? plainRecord(obj.tokens) ?? obj;
      const explicitUncached = pickNumber(usage, UNCACHED_IN_KEYS, lineNo);
      const input = pickNumber(usage, IN_KEYS, lineNo);
      const totalCached = pickNumber(usage, TOTAL_CACHED_KEYS, lineNo);
      const separateCacheRead = pickNumber(usage, SEPARATE_CREAD_KEYS, lineNo);
      const cacheWrite = pickNumber(usage, CWRITE_KEYS, lineNo);
      const output = pickNumber(usage, OUT_KEYS, lineNo);
      const explicitCost = pickNumber(obj, COST_KEYS, lineNo);
      if (
        ![
          explicitUncached,
          input,
          totalCached,
          separateCacheRead,
          cacheWrite,
          output,
          explicitCost,
        ].some((f) => f.found)
      ) {
        throw new UsageError(`Missing token or cost fields in MausBot log at line ${lineNo}.`);
      }

      const entrySlug = pickString(obj, ["slug", "game"]);
      if (options.slug && entrySlug && entrySlug !== options.slug) return;

      const cachedIn = totalCached.found ? totalCached.value : separateCacheRead.value;
      const uncachedIn = explicitUncached.found
        ? explicitUncached.value
        : totalCached.found && input.value >= cachedIn
          ? input.value - cachedIn
          : input.value;

      const model = pickString(obj, ["model"]);
      const pricing = resolveModelPricing(bot, model);
      let priceSource: PriceSource;
      let turnCost: number;
      if (explicitCost.found) {
        const rawSrc = pickString(obj, ["costSource", "cost_source"])?.toLowerCase();
        priceSource =
          rawSrc === "fallback" ? "fallback" : rawSrc === "estimated" ? "estimated" : "reported";
        turnCost = explicitCost.value;
      } else {
        nullCostTurns += 1;
        priceSource = pricing.source;
        turnCost =
          (uncachedIn * pricing.inPerM +
            cachedIn * pricing.cacheReadPerM +
            cacheWrite.value * pricing.cacheWritePerM +
            output.value * pricing.outPerM) /
          1_000_000;
      }

      let explicitPhase = pickString(obj, ["phase", "stage"]);
      if (!explicitPhase && "issue" in obj && obj.issue !== undefined && obj.issue !== null) {
        if (typeof obj.issue !== "number" || !Number.isInteger(obj.issue) || obj.issue <= 0) {
          throw new UsageError(`Invalid "issue" field in MausBot log at line ${lineNo}.`);
        }
        explicitPhase = `Issue #${obj.issue}`;
      }
      const ts = pickString(obj, ["timestamp", "ts", "at", "created_at", "startedAt"]);
      const phase = explicitPhase ?? inferPhaseFromTimestamp(ts, options.issues);

      const turnWin = parseTurnWindow(obj, bot);
      if (turnWin) rawTurnWindows.push(turnWin);

      totalTurns += 1;
      uncachedInputTokens += uncachedIn;
      cachedInputTokens += cachedIn;
      cacheCreationTokens += cacheWrite.value;
      outputTokens += output.value;
      totalSources.add(priceSource);
      if (priceSource === "reported") reportedCostUsd += turnCost;
      else if (priceSource === "estimated") estimatedCostUsd += turnCost;
      else fallbackCostUsd += turnCost;

      for (const [map, key] of [
        [botMap, bot],
        [phaseMap, phase],
      ] as const) {
        const row = map.get(key) ?? emptyBucket(key);
        row.modelSet.add(model ?? pricing.label);
        row.sourceSet.add(priceSource);
        if (turnWin) row.windows.push(turnWin);
        row.turns += 1;
        row.uncachedInputTokens += uncachedIn;
        row.cachedInputTokens += cachedIn;
        row.cacheCreationTokens += cacheWrite.value;
        row.totalInputTokens += uncachedIn + cachedIn + cacheWrite.value;
        row.outputTokens += output.value;
        row.costUsd += turnCost;
        if (priceSource === "reported") row.reportedCostUsd += turnCost;
        else if (priceSource === "estimated") row.estimatedCostUsd += turnCost;
        else row.fallbackCostUsd += turnCost;
        if (!explicitCost.found) row.nullCostTurns += 1;
        map.set(key, row);
      }
    });

  if (parsedCount === 0) throw new UsageError("MausBot log contains no turn records.");

  const totalCostUsd = reportedCostUsd + estimatedCostUsd + fallbackCostUsd;
  const finalize = (row: Bucket): CostAggregateRow => ({
    key: row.key,
    models: [...row.modelSet],
    turns: row.turns,
    activeMinutes: sumTimeWindowsMinutes(row.windows),
    uncachedInputTokens: row.uncachedInputTokens,
    cachedInputTokens: row.cachedInputTokens,
    cacheCreationTokens: row.cacheCreationTokens,
    totalInputTokens: row.totalInputTokens,
    outputTokens: row.outputTokens,
    costUsd: roundUsd(row.costUsd),
    reportedCostUsd: roundUsd(row.reportedCostUsd),
    estimatedCostUsd: roundUsd(row.estimatedCostUsd),
    fallbackCostUsd: roundUsd(row.fallbackCostUsd),
    priceSources: SOURCE_ORDER.filter((s) => row.sourceSet.has(s)),
    nullCostTurns: row.nullCostTurns,
    sharePercent: totalCostUsd > 0 ? roundPct((row.costUsd / totalCostUsd) * 100) : 0,
  });

  const byBot = [...botMap.values()]
    .map(finalize)
    .sort(
      (a, b) =>
        b.totalInputTokens + b.outputTokens - (a.totalInputTokens + a.outputTokens) ||
        b.turns - a.turns ||
        a.key.localeCompare(b.key),
    );

  const warnings: string[] = [];
  if (nullCostTurns > 0) {
    const missingDetails = byBot
      .filter((b) => b.nullCostTurns > 0)
      .map(
        (b) =>
          `${b.key}: ${b.nullCostTurns}/${b.turns} lượt (${b.models.join(", ")}, nguồn giá \`${b.priceSources.join("+")}\`)`,
      )
      .join("; ");
    warnings.push(
      `Có ${nullCostTurns}/${totalTurns} lượt thiếu \`costUsd\` (${missingDetails}). Số USD của các lượt này chỉ là quy đổi tham khảo, không phải chi phí đã xác nhận từ engine.`,
    );
  }

  rawTurnWindows.sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  return {
    logPath: options.logPath,
    totalTurns,
    botActiveMinutes: sumTimeWindowsMinutes(rawTurnWindows),
    turnWindows: mergeTimeWindows(rawTurnWindows),
    rawTurnWindows,
    uncachedInputTokens,
    cachedInputTokens,
    cacheCreationTokens,
    totalInputTokens: uncachedInputTokens + cachedInputTokens + cacheCreationTokens,
    outputTokens,
    totalCostUsd: roundUsd(totalCostUsd),
    reportedCostUsd: roundUsd(reportedCostUsd),
    estimatedCostUsd: roundUsd(estimatedCostUsd),
    fallbackCostUsd: roundUsd(fallbackCostUsd),
    priceSources: SOURCE_ORDER.filter((s) => totalSources.has(s)),
    nullCostTurns,
    warnings,
    byBot,
    byPhase: [...phaseMap.values()].map(finalize),
  };
}

export async function loadMausbotLog(
  filePath: string,
  options: Omit<ParseMausbotOptions, "logPath"> = {},
): Promise<MausbotCostReport> {
  if (filePath.trim() === "") throw new UsageError("Provide a non-empty path for --mausbot-log.");
  let content: string;
  try {
    content = await readFile(filePath, "utf8");
  } catch (error: unknown) {
    const detail = error instanceof Error ? error.message : "unknown error";
    throw new UsageError(`Cannot read MausBot log "${filePath}": ${detail}`);
  }
  return parseMausbotLog(content, { ...options, logPath: filePath });
}

import { readFile } from "node:fs/promises";
import type { CostAggregateRow, IssueMetric, MausbotCostReport } from "./report-types.ts";
import { UsageError } from "./workspace.ts";

/** [inPerM, cacheReadPerM, cacheWritePerM, outPerM, defaultLabel] */
type ModelRates = readonly [number, number, number, number, string];

const RATES = {
  opus: [4, 0.4, 5, 20, "Claude Opus 5.5"],
  sonnet: [2, 0.2, 2.5, 10, "Claude Sonnet 5.5"],
  haiku: [0.8, 0.08, 1, 4, "Claude Haiku"],
  terra: [1, 0.1, 1, 5, "GPT-6.1-Terra"],
  luna: [0.1, 0.01, 0.1, 0.5, "GPT-6-Luna"],
} satisfies Record<string, ModelRates>;

export interface ParseMausbotOptions {
  slug?: string | undefined;
  issues?: readonly IssueMetric[] | undefined;
  logPath?: string | undefined;
}

const roundUsd = (value: number): number => Math.round(value * 1_000_000) / 1_000_000;
const roundPct = (value: number): number => Math.round(value * 10) / 10;

function resolveRates(bot: string, model: string | undefined): ModelRates {
  const m = (model ?? "").toLowerCase();
  if (m.includes("opus")) return RATES.opus;
  if (m.includes("sonnet")) return RATES.sonnet;
  if (m.includes("haiku")) return RATES.haiku;
  if (m.includes("terra")) return RATES.terra;
  if (m.includes("luna") || m.includes("codex")) return RATES.luna;
  const b = bot.toLowerCase();
  if (b.includes("chief")) return RATES.opus;
  if (b.includes("review")) return RATES.sonnet;
  if (b.includes("terra")) return RATES.terra;
  return RATES.luna;
}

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
    if (!(key in obj) || obj[key] === undefined || obj[key] === null) continue;
    const val = obj[key];
    if (typeof val !== "number" || !Number.isFinite(val) || val < 0) {
      throw new UsageError(`Invalid numeric field "${key}" in MausBot log at line ${lineNo}.`);
    }
    return { found: true, value: val };
  }
  return { found: false, value: 0 };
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

function plainRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

type Bucket = CostAggregateRow & { modelSet: Set<string> };
const emptyBucket = (key: string): Bucket => ({
  key,
  models: [],
  modelSet: new Set<string>(),
  turns: 0,
  inputTokens: 0,
  cacheReadTokens: 0,
  cacheCreationTokens: 0,
  outputTokens: 0,
  costUsd: 0,
  sharePercent: 0,
});

const IN_KEYS = ["input", "input_tokens", "prompt_tokens"];
const CREAD_KEYS = ["cache_read", "cache_read_tokens", "cache_read_input_tokens", "cached_tokens"];
const CWRITE_KEYS = ["cache_creation", "cache_creation_tokens", "cache_creation_input_tokens"];
const OUT_KEYS = ["output", "output_tokens", "completion_tokens"];
const COST_KEYS = ["cost_usd", "costUsd", "cost"];

export function parseMausbotLog(
  content: string,
  options: ParseMausbotOptions = {},
): MausbotCostReport {
  const botMap = new Map<string, Bucket>();
  const phaseMap = new Map<string, Bucket>();
  let parsedCount = 0;
  let totalTurns = 0;
  let inputTokens = 0;
  let cacheReadTokens = 0;
  let cacheCreationTokens = 0;
  let outputTokens = 0;
  let totalCostUsd = 0;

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
      const bot = pickString(obj, ["bot", "role", "agent"]);
      if (!bot) throw new UsageError(`Missing "bot" or "role" in MausBot log at line ${lineNo}.`);

      const usage = plainRecord(obj.usage) ?? plainRecord(obj.tokens) ?? obj;
      const input = pickNumber(usage, IN_KEYS, lineNo);
      const cacheRead = pickNumber(usage, CREAD_KEYS, lineNo);
      const cacheWrite = pickNumber(usage, CWRITE_KEYS, lineNo);
      const output = pickNumber(usage, OUT_KEYS, lineNo);
      const explicitCost = pickNumber(obj, COST_KEYS, lineNo);
      if (![input, cacheRead, cacheWrite, output, explicitCost].some((f) => f.found)) {
        throw new UsageError(`Missing token or cost fields in MausBot log at line ${lineNo}.`);
      }
      const entrySlug = pickString(obj, ["slug", "game"]);
      if (options.slug && entrySlug && entrySlug !== options.slug) return;

      const model = pickString(obj, ["model"]);
      const [inRate, cReadRate, cWriteRate, outRate, defaultLabel] = resolveRates(bot, model);
      const turnCost = explicitCost.found
        ? explicitCost.value
        : (input.value * inRate +
            cacheRead.value * cReadRate +
            cacheWrite.value * cWriteRate +
            output.value * outRate) /
          1_000_000;

      let explicitPhase = pickString(obj, ["phase", "stage"]);
      if (!explicitPhase && "issue" in obj && obj.issue !== undefined && obj.issue !== null) {
        if (typeof obj.issue !== "number" || !Number.isInteger(obj.issue) || obj.issue <= 0) {
          throw new UsageError(`Invalid "issue" field in MausBot log at line ${lineNo}.`);
        }
        explicitPhase = `Issue #${obj.issue}`;
      }
      const ts = pickString(obj, ["timestamp", "ts", "at", "created_at"]);
      const phase = explicitPhase ?? inferPhaseFromTimestamp(ts, options.issues);

      totalTurns += 1;
      inputTokens += input.value;
      cacheReadTokens += cacheRead.value;
      cacheCreationTokens += cacheWrite.value;
      outputTokens += output.value;
      totalCostUsd += turnCost;

      for (const [map, key] of [
        [botMap, bot],
        [phaseMap, phase],
      ] as const) {
        const row = map.get(key) ?? emptyBucket(key);
        row.modelSet.add(model ?? defaultLabel);
        row.turns += 1;
        row.inputTokens += input.value;
        row.cacheReadTokens += cacheRead.value;
        row.cacheCreationTokens += cacheWrite.value;
        row.outputTokens += output.value;
        row.costUsd += turnCost;
        map.set(key, row);
      }
    });

  if (parsedCount === 0) throw new UsageError("MausBot log contains no turn records.");

  const finalize = (row: Bucket): CostAggregateRow => ({
    key: row.key,
    models: [...row.modelSet],
    turns: row.turns,
    inputTokens: row.inputTokens,
    cacheReadTokens: row.cacheReadTokens,
    cacheCreationTokens: row.cacheCreationTokens,
    outputTokens: row.outputTokens,
    costUsd: roundUsd(row.costUsd),
    sharePercent: totalCostUsd > 0 ? roundPct((row.costUsd / totalCostUsd) * 100) : 0,
  });

  return {
    logPath: options.logPath,
    totalTurns,
    inputTokens,
    cacheReadTokens,
    cacheCreationTokens,
    outputTokens,
    totalCostUsd: roundUsd(totalCostUsd),
    byBot: [...botMap.values()]
      .map(finalize)
      .sort((a, b) => b.costUsd - a.costUsd || b.turns - a.turns || a.key.localeCompare(b.key)),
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

import { formatReportMarkdown } from "./report-format.ts";
import { loadGameGitHubData } from "./report-github.ts";
import { loadMausbotLog, parseMausbotLog } from "./report-mausbot.ts";
import { computeGameMetrics } from "./report-metrics.ts";
import { parsePauseWindow } from "./report-timeline.ts";
import type { FactoryReport, GameGitHubData, PauseWindow } from "./report-types.ts";

export interface ReportOptions {
  mausbotLogPath?: string | undefined;
  pauseSpecs?: readonly string[] | undefined;
  pauseWindows?: readonly PauseWindow[] | undefined;
}

export interface ReportResult {
  report: FactoryReport;
  markdown: string;
}

function resolvePauseWindows(options: ReportOptions): PauseWindow[] {
  const fromSpecs = (options.pauseSpecs ?? []).map(parsePauseWindow);
  return [...(options.pauseWindows ?? []), ...fromSpecs];
}

export function buildReportFromData(
  data: GameGitHubData,
  mausbotLogContent?: string,
  logPath?: string,
  pauseWindows: readonly PauseWindow[] = [],
): ReportResult {
  const prelim = computeGameMetrics(data, { pauseWindows });
  if (mausbotLogContent === undefined) {
    const report: FactoryReport = { ...prelim, cost: null };
    return { report, markdown: formatReportMarkdown(report) };
  }
  const cost = parseMausbotLog(mausbotLogContent, {
    slug: data.slug,
    issues: prelim.issues,
    logPath,
  });
  const base = computeGameMetrics(data, {
    rawTurnWindows: cost.rawTurnWindows,
    botActiveMinutes: cost.botActiveMinutes,
    pauseWindows,
  });
  const report: FactoryReport = { ...base, cost };
  return { report, markdown: formatReportMarkdown(report) };
}

export async function runReport(slug: string, options: ReportOptions = {}): Promise<ReportResult> {
  const pauseWindows = resolvePauseWindows(options);
  const data = await loadGameGitHubData(slug);
  const prelim = computeGameMetrics(data, { pauseWindows });
  if (options.mausbotLogPath === undefined) {
    const report: FactoryReport = { ...prelim, cost: null };
    return { report, markdown: formatReportMarkdown(report) };
  }
  const cost = await loadMausbotLog(options.mausbotLogPath, {
    slug: data.slug,
    issues: prelim.issues,
  });
  const base = computeGameMetrics(data, {
    rawTurnWindows: cost.rawTurnWindows,
    botActiveMinutes: cost.botActiveMinutes,
    pauseWindows,
  });
  const report: FactoryReport = { ...base, cost };
  return { report, markdown: formatReportMarkdown(report) };
}

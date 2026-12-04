import { formatReportMarkdown } from "./report-format.ts";
import { loadGameGitHubData } from "./report-github.ts";
import { loadMausbotLog, parseMausbotLog } from "./report-mausbot.ts";
import { computeGameMetrics } from "./report-metrics.ts";
import type { FactoryReport, GameGitHubData } from "./report-types.ts";

export interface ReportOptions {
  mausbotLogPath?: string | undefined;
}

export interface ReportResult {
  report: FactoryReport;
  markdown: string;
}

export function buildReportFromData(
  data: GameGitHubData,
  mausbotLogContent?: string,
  logPath?: string,
): ReportResult {
  const base = computeGameMetrics(data);
  const cost =
    mausbotLogContent !== undefined
      ? parseMausbotLog(mausbotLogContent, { slug: data.slug, issues: base.issues, logPath })
      : null;
  const report: FactoryReport = { ...base, cost };
  return { report, markdown: formatReportMarkdown(report) };
}

export async function runReport(slug: string, options: ReportOptions = {}): Promise<ReportResult> {
  const data = await loadGameGitHubData(slug);
  const base = computeGameMetrics(data);
  const cost =
    options.mausbotLogPath !== undefined
      ? await loadMausbotLog(options.mausbotLogPath, { slug: data.slug, issues: base.issues })
      : null;
  const report: FactoryReport = { ...base, cost };
  return { report, markdown: formatReportMarkdown(report) };
}

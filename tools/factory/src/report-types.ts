export interface RawReportComment {
  id: number;
  body: string;
  created_at: string;
  html_url?: string | undefined;
  user: { login: string };
}

export interface RawReportReview {
  id: number;
  state: string;
  body: string | null;
  commit_id: string | null;
  submitted_at: string | null;
  html_url?: string | undefined;
  user: { login: string } | null;
}

export interface RawReportIssue {
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  created_at: string;
  closed_at: string | null;
  html_url?: string | undefined;
  user: { login: string };
  labels: { name: string }[];
  pull_request?: object | undefined;
  comments: RawReportComment[];
}

export interface RawReportCommit {
  sha: string;
  date: string;
  author: string;
}

export interface RawReportPr {
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  draft?: boolean | undefined;
  merged: boolean;
  created_at: string;
  closed_at: string | null;
  merged_at: string | null;
  html_url?: string | undefined;
  user: { login: string };
  merged_by: { login: string } | null;
  base: { ref: string; sha: string };
  head: { ref: string; sha: string };
  commits: RawReportCommit[];
  comments: RawReportComment[];
  reviews?: RawReportReview[] | undefined;
}

export interface RawWorkflowRun {
  id: number;
  head_branch: string;
  head_sha: string;
  event?: string | undefined;
  status: string;
  conclusion: string | null;
  created_at: string;
  run_started_at?: string | undefined;
  updated_at: string;
  html_url?: string | undefined;
}

export interface GameGitHubData {
  repo: string;
  slug: string;
  issues: RawReportIssue[];
  prs: RawReportPr[];
  workflowRuns: RawWorkflowRun[];
}

export type VerdictStatus = "PASS" | "FAIL" | "BLOCKED";
export type PrKind = "issue" | "sync" | "ship";
export type PriceSource = "reported" | "estimated" | "fallback";

export interface TimeWindow {
  startMs: number;
  endMs: number;
}

export interface TurnWindow extends TimeWindow {
  bot: string;
}

export interface PauseWindow extends TimeWindow {
  reason?: string | undefined;
}

export interface VerdictRecord {
  commentId: number;
  prNumber: number;
  status: VerdictStatus;
  sha: string | null;
  author: string;
  createdAt: string;
  url: string;
}

export interface DiagnosisRecord {
  commentId: number;
  targetType: "issue" | "pr";
  targetNumber: number;
  issueNumber: number | null;
  summary: string;
  author: string;
  createdAt: string;
  url: string;
}

export interface IssueMetric {
  number: number;
  title: string;
  state: "open" | "closed";
  author: string;
  isExtra: boolean;
  dependencies: number[];
  createdAt: string;
  effectiveStartAt: string;
  closedAt: string | null;
  durationMinutes: number | null;
  pausedMinutes: number;
  prNumbers: number[];
  reviewFailCount: number;
  diagnosisCount: number;
}

export interface PrMetric {
  number: number;
  title: string;
  kind: PrKind;
  issueNumber: number | null;
  state: "open" | "closed";
  merged: boolean;
  author: string;
  mergedBy: string | null;
  baseRef: string;
  headRef: string;
  headSha: string;
  createdAt: string;
  mergedAt: string | null;
  closedAt: string | null;
  ciRuns: { total: number; success: number; failure: number; other: number };
  verdicts: VerdictRecord[];
  passedFirstReview: boolean | null;
  mergedBeforeVerdict: boolean;
  adminBypass: boolean;
}

export interface IdleGap {
  fromAt: string;
  toAt: string;
  fromEvent: string;
  toEvent: string;
  durationMinutes: number;
}

export interface HandoffLatencySummary {
  source: "turn-starts" | "github-events";
  sampleCount: number;
  p50Seconds: number | null;
  p95Seconds: number | null;
  maxSeconds: number | null;
}

export interface CiSummary {
  totalRuns: number;
  successRuns: number;
  failureRuns: number;
  otherRuns: number;
  totalMinutes: number;
}

export interface ReportSummary {
  firstEventAt: string | null;
  lastEventAt: string | null;
  wallClockMinutes: number;
  activeMinutes: number;
  botActiveMinutes: number | null;
  pauseCount: number;
  pausedMinutes: number;
  totalIssues: number;
  plannedIssues: number;
  extraIssues: number;
  closedIssues: number;
  openIssues: number;
  issueDurationSumMinutes: number;
  reviewedPrCount: number;
  firstPassApprovalCount: number;
  firstPassApprovalRate: number | null;
  mergedBeforeVerdictCount: number;
  adminBypassCount: number;
  diagnosisCount: number;
  handoffLatency: HandoffLatencySummary;
  idleGapCount: number;
  idleGapTotalMinutes: number;
  longestIdleGapMinutes: number;
}

export interface CostAggregateRow {
  key: string;
  models: string[];
  turns: number;
  activeMinutes: number;
  uncachedInputTokens: number;
  cachedInputTokens: number;
  cacheCreationTokens: number;
  totalInputTokens: number;
  outputTokens: number;
  costUsd: number;
  reportedCostUsd: number;
  estimatedCostUsd: number;
  fallbackCostUsd: number;
  priceSources: PriceSource[];
  nullCostTurns: number;
  sharePercent: number;
}

export interface MausbotCostReport {
  logPath?: string | undefined;
  totalTurns: number;
  botActiveMinutes: number;
  turnWindows: TimeWindow[];
  rawTurnWindows: TurnWindow[];
  uncachedInputTokens: number;
  cachedInputTokens: number;
  cacheCreationTokens: number;
  totalInputTokens: number;
  outputTokens: number;
  totalCostUsd: number;
  reportedCostUsd: number;
  estimatedCostUsd: number;
  fallbackCostUsd: number;
  priceSources: PriceSource[];
  nullCostTurns: number;
  warnings: string[];
  byBot: CostAggregateRow[];
  byPhase: CostAggregateRow[];
}

export interface FactoryReport {
  repo: string;
  slug: string;
  summary: ReportSummary;
  ci: CiSummary;
  issues: IssueMetric[];
  prs: PrMetric[];
  diagnoses: DiagnosisRecord[];
  idleGaps: IdleGap[];
  cost: MausbotCostReport | null;
}

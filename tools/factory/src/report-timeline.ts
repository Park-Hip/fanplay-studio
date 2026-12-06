import type {
  DiagnosisRecord,
  GameGitHubData,
  HandoffLatencySummary,
  IdleGap,
  PauseWindow,
  PrKind,
  RawReportComment,
  RawReportIssue,
  RawReportPr,
  RawWorkflowRun,
  TimeWindow,
  TurnWindow,
  VerdictRecord,
  VerdictStatus,
} from "./report-types.ts";
import { UsageError } from "./workspace.ts";

const IDLE_GAP_MS = 5 * 60_000;

export interface TimelineEvent {
  ms: number;
  at: string;
  label: string;
}

export const roundTenths = (value: number): number => Math.round(value * 10) / 10;

export function minutesBetween(startMs: number, endMs: number): number {
  return roundTenths(Math.max(0, endMs - startMs) / 60_000);
}

export function mergeTimeWindows(windows: readonly TimeWindow[]): TimeWindow[] {
  const valid = windows
    .filter((w) => Number.isFinite(w.startMs) && Number.isFinite(w.endMs) && w.endMs > w.startMs)
    .map((w) => ({ startMs: w.startMs, endMs: w.endMs }))
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);
  const merged: TimeWindow[] = [];
  for (const win of valid) {
    const last = merged.at(-1);
    if (!last || win.startMs > last.endMs) {
      merged.push({ ...win });
    } else if (win.endMs > last.endMs) {
      last.endMs = win.endMs;
    }
  }
  return merged;
}

export function sumTimeWindowsMinutes(windows: readonly TimeWindow[]): number {
  const ms = mergeTimeWindows(windows).reduce((sum, w) => sum + (w.endMs - w.startMs), 0);
  return roundTenths(ms / 60_000);
}

export function parsePauseWindow(spec: string): PauseWindow {
  const [rangePart, reasonPart] = spec.trim().split("|", 2);
  const parts = (rangePart ?? "").split(/\.\.|,/);
  if (parts.length !== 2) {
    throw new UsageError(
      `Invalid --pause interval "${spec}". Expected "<start-iso>..<end-iso>[|<reason>]".`,
    );
  }
  const startMs = Date.parse((parts[0] ?? "").trim());
  const endMs = Date.parse((parts[1] ?? "").trim());
  if (Number.isNaN(startMs) || Number.isNaN(endMs) || endMs <= startMs) {
    throw new UsageError(`Invalid --pause timestamps in "${spec}": end must be after start.`);
  }
  const reason = reasonPart?.trim();
  return reason ? { startMs, endMs, reason } : { startMs, endMs };
}

export function computePausedOverlap(
  rangeStartMs: number,
  rangeEndMs: number,
  pauseWindows: readonly PauseWindow[],
): { count: number; ms: number; minutes: number } {
  if (rangeEndMs <= rangeStartMs || pauseWindows.length === 0) {
    return { count: 0, ms: 0, minutes: 0 };
  }
  let count = 0;
  let ms = 0;
  for (const w of mergeTimeWindows(pauseWindows)) {
    const s = Math.max(rangeStartMs, w.startMs);
    const e = Math.min(rangeEndMs, w.endMs);
    if (e > s) {
      count += 1;
      ms += e - s;
    }
  }
  return { count, ms, minutes: roundTenths(ms / 60_000) };
}

export function computePercentile(
  sortedValues: readonly number[],
  percentile: number,
): number | null {
  if (sortedValues.length === 0) return null;
  const idx = (percentile / 100) * (sortedValues.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const loVal = sortedValues[lo] ?? 0;
  const hiVal = sortedValues[hi] ?? loVal;
  return roundTenths(loVal + (hiVal - loVal) * (idx - lo));
}

export function parseIssueDependencies(body: string | null): number[] {
  if (!body) return [];
  const deps = new Set<number>();
  const lineRe =
    /^[\t ]*(?:[-*][\t ]+)?(?:\*\*)?(?:Phụ thuộc|Depends on)(?:\*\*)?[\t ]*:[\t ]*(.+)$/gim;
  let match: RegExpExecArray | null;
  while ((match = lineRe.exec(body.replaceAll("\r\n", "\n"))) !== null) {
    const refRe = /#([1-9]\d*)/g;
    let ref: RegExpExecArray | null;
    while ((ref = refRe.exec(match[1] ?? "")) !== null) deps.add(Number(ref[1]));
  }
  return [...deps];
}

export function hasExplicitExtraMarker(issue: RawReportIssue): boolean {
  const extraLabels = new Set(["bug", "flaky", "follow-up", "extra", "regression"]);
  if (issue.labels.some(({ name }) => extraLabels.has(name.toLowerCase()))) return true;
  if (/\bflaky\b|chập chờn|phát sinh/i.test(issue.title)) return true;
  return /^##\s+Điều kiện tái hiện\b/im.test(issue.body ?? "");
}

export function classifyPr(
  pr: RawReportPr,
  slug: string,
  knownIssueNumbers: ReadonlySet<number>,
): { kind: PrKind; issueNumber: number | null } {
  if (pr.base.ref === "main" && pr.head.ref === `game/${slug}`) {
    return { kind: "ship", issueNumber: null };
  }
  if (pr.head.ref.startsWith("sync/")) return { kind: "sync", issueNumber: null };
  const branchIssue = /^issue\/([1-9]\d*)(?:-|$)/.exec(pr.head.ref)?.[1];
  if (branchIssue) return { kind: "issue", issueNumber: Number(branchIssue) };
  const bodyIssue = /(?:Refs|Closes|Fixes|Resolves)\s+#([1-9]\d*)\b/i.exec(pr.body ?? "")?.[1];
  const titleIssue = /#([1-9]\d*)\b/.exec(pr.title)?.[1];
  const candidate = Number(bodyIssue ?? titleIssue ?? "0");
  if (candidate > 0 && (knownIssueNumbers.size === 0 || knownIssueNumbers.has(candidate))) {
    return { kind: "issue", issueNumber: candidate };
  }
  return { kind: "sync", issueNumber: null };
}

function sortComments(comments: readonly RawReportComment[]): RawReportComment[] {
  return [...comments].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id,
  );
}

export function parseVerdicts(
  prNumber: number,
  comments: readonly RawReportComment[],
  repo: string,
): VerdictRecord[] {
  const records: VerdictRecord[] = [];
  for (const comment of sortComments(comments)) {
    const trimmed = comment.body.trimStart();
    const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? "";
    const match = /^VERDICT:\s*(PASS|FAIL|BLOCKED)\b/.exec(firstLine);
    if (!match?.[1]) continue;
    const sha = /^SHA:\s*([0-9a-fA-F]{7,40})\b/m.exec(trimmed)?.[1]?.toLowerCase() ?? null;
    records.push({
      commentId: comment.id,
      prNumber,
      status: match[1] as VerdictStatus,
      sha,
      author: comment.user.login,
      createdAt: comment.created_at,
      url:
        comment.html_url ??
        `https://github.com/${repo}/pull/${prNumber}#issuecomment-${comment.id}`,
    });
  }
  return records;
}

function shaMatchesHead(candidateSha: string | null | undefined, headSha: string): boolean {
  if (!candidateSha) return false;
  const cand = candidateSha.toLowerCase();
  const head = headSha.toLowerCase();
  return cand.length >= 7 && head.startsWith(cand);
}

export function hasValidApprovalOnMergedSha(
  pr: RawReportPr,
  verdicts: readonly VerdictRecord[],
): boolean {
  if (!pr.merged || !pr.merged_at) return true;
  const mergedMs = Date.parse(pr.merged_at);
  const decisions: { ms: number; order: number; approved: boolean }[] = [];
  let order = 0;
  for (const v of verdicts) {
    const ms = Date.parse(v.createdAt);
    if (Number.isNaN(ms) || ms > mergedMs || !shaMatchesHead(v.sha, pr.head.sha)) continue;
    decisions.push({ ms, order: order++, approved: v.status === "PASS" });
  }
  for (const r of pr.reviews ?? []) {
    const state = r.state.toUpperCase();
    if (state !== "APPROVED" && state !== "CHANGES_REQUESTED") continue;
    const ms = r.submitted_at ? Date.parse(r.submitted_at) : Number.NaN;
    if (Number.isNaN(ms) || ms > mergedMs || !shaMatchesHead(r.commit_id, pr.head.sha)) continue;
    decisions.push({ ms, order: order++, approved: state === "APPROVED" });
  }
  decisions.sort((a, b) => a.ms - b.ms || a.order - b.order);
  return decisions.at(-1)?.approved === true;
}

export function collectDiagnoses(
  issues: readonly RawReportIssue[],
  prs: readonly RawReportPr[],
  prIssueMap: ReadonlyMap<number, number | null>,
  repo: string,
): DiagnosisRecord[] {
  const seen = new Set<number>();
  const records: DiagnosisRecord[] = [];
  const pushFrom = (
    comment: RawReportComment,
    targetType: "issue" | "pr",
    targetNumber: number,
    issueNumber: number | null,
  ) => {
    if (seen.has(comment.id)) return;
    const trimmed = comment.body.trimStart();
    if (!trimmed.startsWith("DIAGNOSIS:")) return;
    seen.add(comment.id);
    const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? "";
    const summary = firstLine.slice("DIAGNOSIS:".length).trim() || "DIAGNOSIS";
    const pathPart = targetType === "issue" ? "issues" : "pull";
    records.push({
      commentId: comment.id,
      targetType,
      targetNumber,
      issueNumber,
      summary,
      author: comment.user.login,
      createdAt: comment.created_at,
      url:
        comment.html_url ??
        `https://github.com/${repo}/${pathPart}/${targetNumber}#issuecomment-${comment.id}`,
    });
  };
  for (const issue of issues) {
    for (const c of sortComments(issue.comments)) pushFrom(c, "issue", issue.number, issue.number);
  }
  for (const pr of prs) {
    const issueNum = prIssueMap.get(pr.number) ?? null;
    for (const c of sortComments(pr.comments)) pushFrom(c, "pr", pr.number, issueNum);
  }
  return records.sort(
    (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt) || a.commentId - b.commentId,
  );
}

export function matchRunsToPr(pr: RawReportPr, runs: readonly RawWorkflowRun[]): RawWorkflowRun[] {
  const shas = new Set<string>([pr.head.sha, ...pr.commits.map((c) => c.sha)]);
  return runs.filter(
    (run) => run.head_branch === pr.head.ref || (!run.head_branch && shas.has(run.head_sha)),
  );
}

export interface TimelineBuildOptions {
  turnWindows?: readonly TurnWindow[] | undefined;
  pauseWindows?: readonly PauseWindow[] | undefined;
}

export function buildTimelineAndGaps(
  data: GameGitHubData,
  prKinds: ReadonlyMap<number, PrKind>,
  options: TimelineBuildOptions = {},
): { githubEvents: TimelineEvent[]; idleGaps: IdleGap[] } {
  const githubEvents: TimelineEvent[] = [];
  const pushGh = (at: string | null | undefined, label: string) => {
    if (!at) return;
    const ms = Date.parse(at);
    if (!Number.isNaN(ms)) githubEvents.push({ ms, at, label });
  };
  const earliestIssueMs = data.issues.reduce(
    (min, i) => Math.min(min, Date.parse(i.created_at)),
    Number.POSITIVE_INFINITY,
  );

  for (const issue of data.issues) {
    pushGh(issue.created_at, `Issue #${issue.number} mở`);
    pushGh(issue.closed_at, `Issue #${issue.number} đóng`);
    for (const c of issue.comments) {
      const kind = c.body.trimStart().startsWith("DIAGNOSIS:") ? "DIAGNOSIS" : "Comment";
      pushGh(c.created_at, `${kind} #${issue.number} (${c.user.login})`);
    }
  }
  for (const pr of data.prs) {
    pushGh(pr.created_at, `PR #${pr.number} mở`);
    if (pr.merged_at) {
      pushGh(pr.merged_at, `PR #${pr.number} merge (${pr.merged_by?.login ?? "unknown"})`);
    } else if (pr.closed_at) {
      pushGh(pr.closed_at, `PR #${pr.number} đóng`);
    }
    if (prKinds.get(pr.number) === "issue") {
      for (const commit of pr.commits) {
        const ms = Date.parse(commit.date);
        if (Number.isFinite(earliestIssueMs) && ms < earliestIssueMs - 60_000) continue;
        pushGh(commit.date, `Commit ${commit.sha.slice(0, 7)} (PR #${pr.number})`);
      }
    }
    for (const c of pr.comments) {
      const trimmed = c.body.trimStart();
      const verdict = /^VERDICT:\s*(PASS|FAIL|BLOCKED)\b/.exec(trimmed)?.[1];
      const tag = verdict
        ? `VERDICT ${verdict}`
        : trimmed.startsWith("DIAGNOSIS:")
          ? "DIAGNOSIS"
          : "Comment";
      pushGh(c.created_at, `${tag} PR #${pr.number} (${c.user.login})`);
    }
    for (const r of pr.reviews ?? []) {
      const state = r.state.toUpperCase();
      if (state === "APPROVED" || state === "CHANGES_REQUESTED") {
        pushGh(r.submitted_at, `Review ${state} PR #${pr.number} (${r.user?.login ?? "unknown"})`);
      }
    }
  }

  const ciWindows: TimeWindow[] = [];
  for (const run of data.workflowRuns) {
    const startAt = run.run_started_at ?? run.created_at;
    pushGh(startAt, `CI chạy (${run.head_branch} @ ${run.head_sha.slice(0, 7)})`);
    if (run.status === "completed") {
      const conclusion = run.conclusion ?? "done";
      pushGh(run.updated_at, `CI ${conclusion} (${run.head_branch} @ ${run.head_sha.slice(0, 7)})`);
      const startMs = Date.parse(startAt);
      const endMs = Date.parse(run.updated_at);
      if (endMs > startMs) ciWindows.push({ startMs, endMs });
    }
  }

  githubEvents.sort((a, b) => a.ms - b.ms || a.label.localeCompare(b.label));
  const firstMs = githubEvents[0]?.ms;
  const lastMs = githubEvents.at(-1)?.ms;
  if (firstMs === undefined || lastMs === undefined) return { githubEvents, idleGaps: [] };

  const allEvents = [...githubEvents];
  for (const t of options.turnWindows ?? []) {
    const s = Math.max(firstMs, t.startMs);
    const e = Math.min(lastMs, t.endMs);
    if (e <= s) continue;
    allEvents.push({ ms: s, at: new Date(s).toISOString(), label: `Lượt ${t.bot} bắt đầu` });
    allEvents.push({ ms: e, at: new Date(e).toISOString(), label: `Lượt ${t.bot} kết thúc` });
  }
  for (const p of options.pauseWindows ?? []) {
    const s = Math.max(firstMs, p.startMs);
    const e = Math.min(lastMs, p.endMs);
    if (e <= s) continue;
    allEvents.push({ ms: s, at: new Date(s).toISOString(), label: "Tạm dừng chủ động" });
    allEvents.push({ ms: e, at: new Date(e).toISOString(), label: "Tiếp tục sau tạm dừng" });
  }
  allEvents.sort((a, b) => a.ms - b.ms || a.label.localeCompare(b.label));

  const covered = mergeTimeWindows([
    ...ciWindows,
    ...(options.turnWindows ?? []),
    ...(options.pauseWindows ?? []),
  ]);
  const idleGaps: IdleGap[] = [];
  for (let i = 1; i < allEvents.length; i++) {
    const prev = allEvents[i - 1];
    const curr = allEvents[i];
    if (!prev || !curr) continue;
    const diffMs = curr.ms - prev.ms;
    if (diffMs <= IDLE_GAP_MS) continue;
    if (covered.some((w) => w.startMs <= prev.ms && w.endMs >= curr.ms)) continue;
    idleGaps.push({
      fromAt: prev.at,
      toAt: curr.at,
      fromEvent: prev.label,
      toEvent: curr.label,
      durationMinutes: minutesBetween(prev.ms, curr.ms),
    });
  }
  return { githubEvents, idleGaps };
}

export function computeHandoffLatency(
  data: GameGitHubData,
  prKinds: ReadonlyMap<number, PrKind>,
  verdictsByPr: ReadonlyMap<number, readonly VerdictRecord[]>,
  diagnoses: readonly DiagnosisRecord[],
  rawTurnWindows: readonly TurnWindow[] | undefined,
  pauseWindows: readonly PauseWindow[],
): HandoffLatencySummary {
  const triggerSet = new Set<number>();
  for (const pr of data.prs) {
    if (prKinds.get(pr.number) !== "issue") continue;
    const mergedMs = pr.merged_at ? Date.parse(pr.merged_at) : Number.POSITIVE_INFINITY;
    for (const run of matchRunsToPr(pr, data.workflowRuns)) {
      if (run.status !== "completed") continue;
      const doneMs = Date.parse(run.updated_at);
      if (!Number.isNaN(doneMs) && doneMs <= mergedMs) triggerSet.add(doneMs);
    }
    for (const v of verdictsByPr.get(pr.number) ?? []) {
      const ms = Date.parse(v.createdAt);
      if (!Number.isNaN(ms)) triggerSet.add(ms);
    }
    for (const r of pr.reviews ?? []) {
      const state = r.state.toUpperCase();
      if (state !== "APPROVED" && state !== "CHANGES_REQUESTED") continue;
      const ms = r.submitted_at ? Date.parse(r.submitted_at) : Number.NaN;
      if (!Number.isNaN(ms)) triggerSet.add(ms);
    }
  }
  for (const d of diagnoses) {
    const ms = Date.parse(d.createdAt);
    if (!Number.isNaN(ms)) triggerSet.add(ms);
  }

  const triggers = [...triggerSet].sort((a, b) => a - b);
  const hasTurns = rawTurnWindows !== undefined && rawTurnWindows.length > 0;
  const source = hasTurns ? "turn-starts" : "github-events";
  const targets: number[] = [];
  if (hasTurns) {
    for (const t of rawTurnWindows) targets.push(t.startMs);
  } else {
    for (const i of data.issues) if (i.closed_at) targets.push(Date.parse(i.closed_at));
    for (const pr of data.prs) {
      targets.push(Date.parse(pr.created_at));
      if (pr.merged_at) targets.push(Date.parse(pr.merged_at));
      for (const c of pr.commits) targets.push(Date.parse(c.date));
      for (const v of verdictsByPr.get(pr.number) ?? []) targets.push(Date.parse(v.createdAt));
      for (const r of pr.reviews ?? []) {
        if (r.submitted_at) targets.push(Date.parse(r.submitted_at));
      }
    }
    for (const d of diagnoses) targets.push(Date.parse(d.createdAt));
  }
  const sortedTargets = targets.filter((ms) => Number.isFinite(ms)).sort((a, b) => a - b);

  const latenciesSec: number[] = [];
  for (const triggerMs of triggers) {
    const nextMs = sortedTargets.find((ms) => (hasTurns ? ms >= triggerMs : ms > triggerMs));
    if (nextMs === undefined) continue;
    const pausedMs = computePausedOverlap(triggerMs, nextMs, pauseWindows).ms;
    latenciesSec.push(roundTenths(Math.max(0, nextMs - triggerMs - pausedMs) / 1000));
  }
  latenciesSec.sort((a, b) => a - b);
  return {
    source,
    sampleCount: latenciesSec.length,
    p50Seconds: computePercentile(latenciesSec, 50),
    p95Seconds: computePercentile(latenciesSec, 95),
    maxSeconds: latenciesSec.at(-1) ?? null,
  };
}

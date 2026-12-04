import type {
  DiagnosisRecord,
  GameGitHubData,
  IdleGap,
  PrKind,
  RawReportComment,
  RawReportIssue,
  RawReportPr,
  RawWorkflowRun,
  VerdictRecord,
  VerdictStatus,
} from "./report-types.ts";

const IDLE_GAP_MS = 5 * 60_000;
const LONG_BREAK_MS = 60 * 60_000;

export interface TimelineEvent {
  ms: number;
  at: string;
  label: string;
}

export function roundTenths(value: number): number {
  return Math.round(value * 10) / 10;
}

export function minutesBetween(startMs: number, endMs: number): number {
  return roundTenths(Math.max(0, endMs - startMs) / 60_000);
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
    while ((ref = refRe.exec(match[1] ?? "")) !== null) {
      deps.add(Number(ref[1]));
    }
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
  if (pr.head.ref.startsWith("sync/")) {
    return { kind: "sync", issueNumber: null };
  }
  const branchIssue = /^issue\/([1-9]\d*)(?:-|$)/.exec(pr.head.ref)?.[1];
  if (branchIssue) {
    return { kind: "issue", issueNumber: Number(branchIssue) };
  }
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

export function buildTimelineAndGaps(
  data: GameGitHubData,
  prKinds: ReadonlyMap<number, PrKind>,
): { events: TimelineEvent[]; idleGaps: IdleGap[] } {
  const events: TimelineEvent[] = [];
  const push = (at: string | null | undefined, label: string) => {
    if (!at) return;
    const ms = Date.parse(at);
    if (!Number.isNaN(ms)) events.push({ ms, at, label });
  };
  const earliestIssueMs = data.issues.reduce(
    (min, i) => Math.min(min, Date.parse(i.created_at)),
    Number.POSITIVE_INFINITY,
  );

  for (const issue of data.issues) {
    push(issue.created_at, `Issue #${issue.number} mở`);
    push(issue.closed_at, `Issue #${issue.number} đóng`);
    for (const c of issue.comments) {
      const kind = c.body.trimStart().startsWith("DIAGNOSIS:") ? "DIAGNOSIS" : "Comment";
      push(c.created_at, `${kind} #${issue.number} (${c.user.login})`);
    }
  }
  for (const pr of data.prs) {
    push(pr.created_at, `PR #${pr.number} mở`);
    if (pr.merged_at) {
      push(pr.merged_at, `PR #${pr.number} merge (${pr.merged_by?.login ?? "unknown"})`);
    } else if (pr.closed_at) {
      push(pr.closed_at, `PR #${pr.number} đóng`);
    }
    if (prKinds.get(pr.number) === "issue") {
      for (const commit of pr.commits) {
        const ms = Date.parse(commit.date);
        if (Number.isFinite(earliestIssueMs) && ms < earliestIssueMs - 60_000) continue;
        push(commit.date, `Commit ${commit.sha.slice(0, 7)} (PR #${pr.number})`);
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
      push(c.created_at, `${tag} PR #${pr.number} (${c.user.login})`);
    }
  }

  const ciWindows: { startMs: number; endMs: number }[] = [];
  for (const run of data.workflowRuns) {
    const startAt = run.run_started_at ?? run.created_at;
    push(startAt, `CI chạy (${run.head_branch} @ ${run.head_sha.slice(0, 7)})`);
    if (run.status === "completed") {
      const conclusion = run.conclusion ?? "done";
      push(run.updated_at, `CI ${conclusion} (${run.head_branch} @ ${run.head_sha.slice(0, 7)})`);
      const startMs = Date.parse(startAt);
      const endMs = Date.parse(run.updated_at);
      if (endMs > startMs) ciWindows.push({ startMs, endMs });
    }
  }

  events.sort((a, b) => a.ms - b.ms || a.label.localeCompare(b.label));
  const idleGaps: IdleGap[] = [];
  for (let i = 1; i < events.length; i++) {
    const prev = events[i - 1];
    const curr = events[i];
    if (!prev || !curr) continue;
    const diffMs = curr.ms - prev.ms;
    if (diffMs <= IDLE_GAP_MS) continue;
    const coveredByCi = ciWindows.some((w) => w.startMs <= prev.ms && w.endMs >= curr.ms);
    if (coveredByCi) continue;
    idleGaps.push({
      fromAt: prev.at,
      toAt: curr.at,
      fromEvent: prev.label,
      toEvent: curr.label,
      durationMinutes: minutesBetween(prev.ms, curr.ms),
      isLongBreak: diffMs >= LONG_BREAK_MS,
    });
  }
  return { events, idleGaps };
}

export function matchRunsToPr(pr: RawReportPr, runs: readonly RawWorkflowRun[]): RawWorkflowRun[] {
  const shas = new Set<string>([pr.head.sha, ...pr.commits.map((c) => c.sha)]);
  return runs.filter(
    (run) => run.head_branch === pr.head.ref || (!run.head_branch && shas.has(run.head_sha)),
  );
}

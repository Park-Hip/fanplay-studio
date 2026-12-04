import {
  buildTimelineAndGaps,
  classifyPr,
  collectDiagnoses,
  hasExplicitExtraMarker,
  matchRunsToPr,
  minutesBetween,
  parseIssueDependencies,
  parseVerdicts,
  roundTenths,
} from "./report-timeline.ts";
import type {
  CiSummary,
  FactoryReport,
  GameGitHubData,
  IssueMetric,
  PrKind,
  PrMetric,
  ReportSummary,
} from "./report-types.ts";

export function computeGameMetrics(data: GameGitHubData): Omit<FactoryReport, "cost"> {
  const sortedIssues = [...data.issues].sort((a, b) => a.number - b.number);
  const sortedPrs = [...data.prs].sort((a, b) => a.number - b.number);
  const knownIssueNumbers = new Set(sortedIssues.map((i) => i.number));

  const prKindMap = new Map<number, PrKind>();
  const prIssueMap = new Map<number, number | null>();
  for (const pr of sortedPrs) {
    const { kind, issueNumber } = classifyPr(pr, data.slug, knownIssueNumbers);
    prKindMap.set(pr.number, kind);
    prIssueMap.set(pr.number, issueNumber);
  }

  let firstWorkMilestoneMs = Number.POSITIVE_INFINITY;
  for (const issue of sortedIssues) {
    if (issue.closed_at) {
      firstWorkMilestoneMs = Math.min(firstWorkMilestoneMs, Date.parse(issue.closed_at));
    }
  }
  for (const pr of sortedPrs) {
    if (prKindMap.get(pr.number) === "issue") {
      firstWorkMilestoneMs = Math.min(firstWorkMilestoneMs, Date.parse(pr.created_at));
    }
  }

  const issueFailedEarlierPr = new Set<number>();
  const prMetrics: PrMetric[] = sortedPrs.map((pr) => {
    const kind = prKindMap.get(pr.number) ?? "sync";
    const issueNumber = prIssueMap.get(pr.number) ?? null;
    const verdicts = parseVerdicts(pr.number, pr.comments, data.repo);
    const runs = matchRunsToPr(pr, data.workflowRuns);
    const success = runs.filter((r) => r.conclusion === "success").length;
    const failure = runs.filter((r) => r.conclusion === "failure").length;

    let passedFirstReview: boolean | null = null;
    if (kind === "issue" && verdicts.length > 0) {
      const hadPriorFail = issueNumber !== null && issueFailedEarlierPr.has(issueNumber);
      passedFirstReview = !hadPriorFail && verdicts[0]?.status === "PASS";
      if (verdicts.some((v) => v.status !== "PASS") && issueNumber !== null) {
        issueFailedEarlierPr.add(issueNumber);
      }
    }

    let mergedBeforeVerdict = false;
    if (kind === "issue" && pr.merged && pr.merged_at) {
      const firstPass = verdicts.find((v) => v.status === "PASS");
      mergedBeforeVerdict =
        firstPass === undefined || Date.parse(pr.merged_at) < Date.parse(firstPass.createdAt);
    }

    return {
      number: pr.number,
      title: pr.title,
      kind,
      issueNumber,
      state: pr.state,
      merged: pr.merged,
      author: pr.user.login,
      mergedBy: pr.merged ? (pr.merged_by?.login ?? "unknown") : null,
      baseRef: pr.base.ref,
      headRef: pr.head.ref,
      createdAt: pr.created_at,
      mergedAt: pr.merged_at,
      closedAt: pr.closed_at,
      ciRuns: {
        total: runs.length,
        success,
        failure,
        other: runs.length - success - failure,
      },
      verdicts,
      passedFirstReview,
      mergedBeforeVerdict,
    };
  });

  const diagnoses = collectDiagnoses(sortedIssues, sortedPrs, prIssueMap, data.repo);
  const closedMsByIssue = new Map<number, number>();
  for (const issue of sortedIssues) {
    if (issue.closed_at) closedMsByIssue.set(issue.number, Date.parse(issue.closed_at));
  }

  let prevSequentialEndMs = Number.NEGATIVE_INFINITY;
  const issueMetrics: IssueMetric[] = sortedIssues.map((issue) => {
    const createdMs = Date.parse(issue.created_at);
    const deps = parseIssueDependencies(issue.body);
    let depEndMs = Number.NEGATIVE_INFINITY;
    for (const dep of deps) {
      const ms = closedMsByIssue.get(dep);
      if (ms !== undefined) depEndMs = Math.max(depEndMs, ms);
    }
    const seqBaseMs = prevSequentialEndMs > createdMs ? prevSequentialEndMs : createdMs;
    const baselineStartMs = Math.max(createdMs, depEndMs, seqBaseMs);

    const rawPrs = sortedPrs.filter((p) => prIssueMap.get(p.number) === issue.number);
    let earliestOwnMs = Number.POSITIVE_INFINITY;
    for (const pr of rawPrs) {
      const prMs = Date.parse(pr.created_at);
      if (prMs >= createdMs) earliestOwnMs = Math.min(earliestOwnMs, prMs);
      for (const c of pr.commits) {
        const cMs = Date.parse(c.date);
        if (cMs >= createdMs) earliestOwnMs = Math.min(earliestOwnMs, cMs);
      }
    }
    const effectiveStartMs = Number.isFinite(earliestOwnMs)
      ? Math.min(baselineStartMs, earliestOwnMs)
      : baselineStartMs;
    const closedMs = issue.closed_at ? Date.parse(issue.closed_at) : null;
    if (closedMs !== null) prevSequentialEndMs = Math.max(prevSequentialEndMs, closedMs);

    const linkedPrs = prMetrics.filter((p) => p.issueNumber === issue.number);
    const isExtra =
      (Number.isFinite(firstWorkMilestoneMs) && createdMs > firstWorkMilestoneMs) ||
      hasExplicitExtraMarker(issue);

    return {
      number: issue.number,
      title: issue.title,
      state: issue.state,
      author: issue.user.login,
      isExtra,
      dependencies: deps,
      createdAt: new Date(createdMs).toISOString(),
      effectiveStartAt: new Date(effectiveStartMs).toISOString(),
      closedAt: issue.closed_at,
      durationMinutes:
        closedMs !== null
          ? minutesBetween(effectiveStartMs, Math.max(effectiveStartMs, closedMs))
          : null,
      prNumbers: linkedPrs.map((p) => p.number),
      reviewFailCount: linkedPrs.reduce(
        (sum, p) => sum + p.verdicts.filter((v) => v.status !== "PASS").length,
        0,
      ),
      diagnosisCount: diagnoses.filter((d) => d.issueNumber === issue.number).length,
    };
  });

  const { events, idleGaps } = buildTimelineAndGaps(data, prKindMap);
  const firstEvent = events[0];
  const lastEvent = events.at(-1);
  const wallClockMinutes =
    firstEvent && lastEvent ? minutesBetween(firstEvent.ms, lastEvent.ms) : 0;
  const longBreaks = idleGaps.filter((g) => g.isLongBreak);
  const longBreakMinutes = roundTenths(longBreaks.reduce((s, g) => s + g.durationMinutes, 0));
  const inSessionGaps = idleGaps.filter((g) => !g.isLongBreak);
  const idleGapTotalMinutes = roundTenths(idleGaps.reduce((s, g) => s + g.durationMinutes, 0));

  const reviewedPrs = prMetrics.filter((p) => p.kind === "issue" && p.passedFirstReview !== null);
  const firstPassApprovalCount = reviewedPrs.filter((p) => p.passedFirstReview === true).length;
  const reviewedPrCount = reviewedPrs.length;

  const ci: CiSummary = {
    totalRuns: data.workflowRuns.length,
    successRuns: data.workflowRuns.filter((r) => r.conclusion === "success").length,
    failureRuns: data.workflowRuns.filter((r) => r.conclusion === "failure").length,
    otherRuns: data.workflowRuns.filter(
      (r) => r.conclusion !== "success" && r.conclusion !== "failure",
    ).length,
    totalMinutes: roundTenths(
      data.workflowRuns.reduce((sum, r) => {
        if (r.status !== "completed") return sum;
        const start = Date.parse(r.run_started_at ?? r.created_at);
        const end = Date.parse(r.updated_at);
        return end > start ? sum + (end - start) / 60_000 : sum;
      }, 0),
    ),
  };

  const extraIssues = issueMetrics.filter((i) => i.isExtra).length;
  const closedIssues = issueMetrics.filter((i) => i.state === "closed").length;
  const summary: ReportSummary = {
    firstEventAt: firstEvent?.at ?? null,
    lastEventAt: lastEvent?.at ?? null,
    wallClockMinutes,
    activeMinutes: roundTenths(Math.max(0, wallClockMinutes - longBreakMinutes)),
    longBreakCount: longBreaks.length,
    longBreakMinutes,
    totalIssues: issueMetrics.length,
    plannedIssues: issueMetrics.length - extraIssues,
    extraIssues,
    closedIssues,
    openIssues: issueMetrics.length - closedIssues,
    issueDurationSumMinutes: roundTenths(
      issueMetrics.reduce((sum, i) => sum + (i.durationMinutes ?? 0), 0),
    ),
    reviewedPrCount,
    firstPassApprovalCount,
    firstPassApprovalRate:
      reviewedPrCount > 0 ? roundTenths((firstPassApprovalCount / reviewedPrCount) * 100) : null,
    mergedBeforeVerdictCount: prMetrics.filter((p) => p.mergedBeforeVerdict).length,
    diagnosisCount: diagnoses.length,
    idleGapCount: idleGaps.length,
    idleGapTotalMinutes,
    inSessionIdleGapCount: inSessionGaps.length,
    inSessionIdleGapMinutes: roundTenths(inSessionGaps.reduce((s, g) => s + g.durationMinutes, 0)),
    longestIdleGapMinutes: idleGaps.reduce((max, g) => Math.max(max, g.durationMinutes), 0),
  };

  return {
    repo: data.repo,
    slug: data.slug,
    summary,
    ci,
    issues: issueMetrics,
    prs: prMetrics,
    diagnoses,
    idleGaps,
  };
}

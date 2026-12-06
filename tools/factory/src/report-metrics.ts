import {
  buildTimelineAndGaps,
  classifyPr,
  collectDiagnoses,
  computeHandoffLatency,
  computePausedOverlap,
  hasExplicitExtraMarker,
  hasValidApprovalOnMergedSha,
  matchRunsToPr,
  minutesBetween,
  parseIssueDependencies,
  parseVerdicts,
  roundTenths,
  sumTimeWindowsMinutes,
} from "./report-timeline.ts";
import type {
  CiSummary,
  FactoryReport,
  GameGitHubData,
  IssueMetric,
  PauseWindow,
  PrKind,
  PrMetric,
  ReportSummary,
  TurnWindow,
  VerdictRecord,
} from "./report-types.ts";

export interface ComputeMetricsOptions {
  rawTurnWindows?: readonly TurnWindow[] | undefined;
  botActiveMinutes?: number | null | undefined;
  pauseWindows?: readonly PauseWindow[] | undefined;
}

export function computeGameMetrics(
  data: GameGitHubData,
  options: ComputeMetricsOptions = {},
): Omit<FactoryReport, "cost"> {
  const pauseWindows = options.pauseWindows ?? [];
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

  const verdictsByPr = new Map<number, VerdictRecord[]>();
  const issueFailedEarlierPr = new Set<number>();
  const prMetrics: PrMetric[] = sortedPrs.map((pr) => {
    const kind = prKindMap.get(pr.number) ?? "sync";
    const issueNumber = prIssueMap.get(pr.number) ?? null;
    const verdicts = parseVerdicts(pr.number, pr.comments, data.repo);
    verdictsByPr.set(pr.number, verdicts);
    const runs = matchRunsToPr(pr, data.workflowRuns);
    const success = runs.filter((r) => r.conclusion === "success").length;
    const failure = runs.filter((r) => r.conclusion === "failure").length;

    const nativeDecisions = (pr.reviews ?? [])
      .filter((r) => {
        const s = r.state.toUpperCase();
        return s === "APPROVED" || s === "CHANGES_REQUESTED";
      })
      .sort(
        (a, b) =>
          Date.parse(a.submitted_at ?? "") - Date.parse(b.submitted_at ?? "") || a.id - b.id,
      );

    let passedFirstReview: boolean | null = null;
    if (kind === "issue" && (verdicts.length > 0 || nativeDecisions.length > 0)) {
      const hadPriorFail = issueNumber !== null && issueFailedEarlierPr.has(issueNumber);
      const firstIsPass =
        verdicts.length > 0
          ? verdicts[0]?.status === "PASS"
          : nativeDecisions[0]?.state.toUpperCase() === "APPROVED";
      passedFirstReview = !hadPriorFail && firstIsPass;
      const anyFail =
        verdicts.some((v) => v.status !== "PASS") ||
        nativeDecisions.some((r) => r.state.toUpperCase() !== "APPROVED");
      if (anyFail && issueNumber !== null) issueFailedEarlierPr.add(issueNumber);
    }

    const adminBypass =
      kind === "issue" &&
      pr.merged &&
      Boolean(pr.merged_at) &&
      !hasValidApprovalOnMergedSha(pr, verdicts);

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
      headSha: pr.head.sha,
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
      mergedBeforeVerdict: adminBypass,
      adminBypass,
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
    const endForPause = closedMs !== null ? Math.max(effectiveStartMs, closedMs) : effectiveStartMs;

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
      durationMinutes: closedMs !== null ? minutesBetween(effectiveStartMs, endForPause) : null,
      pausedMinutes: computePausedOverlap(effectiveStartMs, endForPause, pauseWindows).minutes,
      prNumbers: linkedPrs.map((p) => p.number),
      reviewFailCount: linkedPrs.reduce(
        (sum, p) => sum + p.verdicts.filter((v) => v.status !== "PASS").length,
        0,
      ),
      diagnosisCount: diagnoses.filter((d) => d.issueNumber === issue.number).length,
    };
  });

  const { githubEvents, idleGaps } = buildTimelineAndGaps(data, prKindMap, {
    turnWindows: options.rawTurnWindows,
    pauseWindows,
  });
  const firstEvent = githubEvents[0];
  const lastEvent = githubEvents.at(-1);
  const wallClockMinutes =
    firstEvent && lastEvent ? minutesBetween(firstEvent.ms, lastEvent.ms) : 0;
  const pauseOverlap =
    firstEvent && lastEvent
      ? computePausedOverlap(firstEvent.ms, lastEvent.ms, pauseWindows)
      : { count: 0, ms: 0, minutes: 0 };
  const idleGapTotalMinutes = roundTenths(idleGaps.reduce((s, g) => s + g.durationMinutes, 0));
  const botActiveMinutes =
    options.botActiveMinutes !== undefined
      ? options.botActiveMinutes
      : options.rawTurnWindows !== undefined
        ? sumTimeWindowsMinutes(options.rawTurnWindows)
        : null;

  const reviewedPrs = prMetrics.filter((p) => p.kind === "issue" && p.passedFirstReview !== null);
  const firstPassApprovalCount = reviewedPrs.filter((p) => p.passedFirstReview === true).length;
  const reviewedPrCount = reviewedPrs.length;
  const adminBypassCount = prMetrics.filter((p) => p.adminBypass).length;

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
    activeMinutes: roundTenths(Math.max(0, wallClockMinutes - pauseOverlap.minutes)),
    botActiveMinutes,
    pauseCount: pauseOverlap.count,
    pausedMinutes: pauseOverlap.minutes,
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
    mergedBeforeVerdictCount: adminBypassCount,
    adminBypassCount,
    diagnosisCount: diagnoses.length,
    handoffLatency: computeHandoffLatency(
      data,
      prKindMap,
      verdictsByPr,
      diagnoses,
      options.rawTurnWindows,
      pauseWindows,
    ),
    idleGapCount: idleGaps.length,
    idleGapTotalMinutes,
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

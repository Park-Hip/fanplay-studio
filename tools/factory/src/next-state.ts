import {
  countConsecutiveCiFailures,
  extractLatestBlocked,
  extractLatestDiagnosis,
  extractReviews,
  isNewerEvent,
  parseIssueDependencies,
  type GameSnapshot,
  type NextAction,
  type NextDecision,
} from "./next-parse.ts";

export * from "./next-parse.ts";

function hasPriorDispatch(
  snapshot: GameSnapshot,
  action: NextAction,
  target: { issue?: number | null | undefined; pr?: number | null | undefined },
): boolean {
  return Boolean(
    snapshot.priorDispatches?.some(
      (item) =>
        item.action === action &&
        (target.issue !== undefined ? item.issue === target.issue : true) &&
        (target.pr !== undefined ? item.pr === target.pr : true),
    ),
  );
}

function reviewerMatcher(snapshot: GameSnapshot, authorLogin?: string) {
  const configured = snapshot.configuredReviewerLogin?.trim().toLowerCase() ?? "";
  const authorLower = authorLogin?.toLowerCase() ?? "";
  return (login: string): boolean => {
    const lower = login.toLowerCase();
    if (configured !== "") return lower === configured;
    return authorLower !== "" ? lower !== authorLower : false;
  };
}

function decideWithoutOpenPr(snapshot: GameSnapshot): NextDecision {
  const { slug, gameBranchSha, gameBranchUrl, issues } = snapshot;
  const stateMap = new Map<number, "open" | "closed">(snapshot.externalIssueStates);
  for (const issue of issues) stateMap.set(issue.number, issue.state);
  const openIssues = [...issues]
    .filter((issue) => issue.state === "open")
    .sort((a, b) => a.number - b.number);
  if (openIssues.length === 0) {
    return {
      action: "SHIP_GAME",
      slug,
      issue: null,
      pr: null,
      targetUrl: gameBranchUrl,
      sha: gameBranchSha,
      verdict: "PASS",
      ci: "xanh",
      rework: false,
      reason: `Mọi issue có nhãn game:${slug} đã đóng và không còn PR mở vào game/${slug}.`,
    };
  }
  const ready = openIssues.find((issue) =>
    parseIssueDependencies(issue.body).every(
      (dep) => dep !== issue.number && stateMap.get(dep) === "closed",
    ),
  );
  if (!ready) {
    const blockedList = openIssues.map((i) => `#${i.number}`).join(", ");
    return {
      action: "ESCALATE_HUMAN",
      slug,
      issue: openIssues[0]?.number ?? null,
      issueUrl: openIssues[0]?.url,
      pr: null,
      targetUrl: openIssues[0]?.url ?? gameBranchUrl,
      sha: gameBranchSha,
      verdict: "BLOCKED",
      ci: "xanh",
      rework: false,
      reason: `Còn issue mở (${blockedList}) nhưng chưa có issue nào thoả mãn hết phụ thuộc.`,
    };
  }

  const issueComments = snapshot.issueCommentsByNumber?.get(ready.number) ?? [];
  const isReviewer = reviewerMatcher(snapshot);
  const diagnosis = extractLatestDiagnosis([], issueComments, isReviewer, ready.url, ready.url);
  const blocked = extractLatestBlocked([], issueComments, isReviewer, ready.url, ready.url, null);
  if (
    blocked &&
    (!diagnosis ||
      !isNewerEvent(
        diagnosis.timestampMs,
        diagnosis.comment.id,
        blocked.timestampMs,
        blocked.comment.id,
      ))
  ) {
    return {
      action: "ESCALATE_HUMAN",
      slug,
      issue: ready.number,
      issueTitle: ready.title,
      issueUrl: ready.url,
      pr: null,
      targetUrl: ready.url,
      sha: gameBranchSha,
      verdict: "BLOCKED",
      ci: "xanh",
      rework: false,
      commentUrl: blocked.url,
      diagnosisUrl: diagnosis?.url,
      reason: `Báo cáo BLOCKED trên issue #${ready.number}: ${blocked.summary} (${blocked.url}).`,
    };
  }

  const rework =
    Boolean(snapshot.issuesWithPriorPrs?.has(ready.number)) ||
    issueComments.length > 0 ||
    hasPriorDispatch(snapshot, "BUILD_ISSUE", { issue: ready.number });

  return {
    action: "BUILD_ISSUE",
    slug,
    issue: ready.number,
    issueTitle: ready.title,
    issueUrl: ready.url,
    pr: null,
    headRef: `issue/${ready.number}-${slug}`,
    targetUrl: gameBranchUrl,
    sha: gameBranchSha,
    verdict: "BLOCKED",
    ci: "xanh",
    rework,
    diagnosisUrl: diagnosis?.url,
    reason: `Chưa có PR mở vào game/${slug}; issue #${ready.number} ("${ready.title}") đã đủ phụ thuộc.`,
  };
}

export function decideNextStep(snapshot: GameSnapshot): NextDecision {
  const { slug, gameBranchSha, gameBranchUrl, openPrCount, openPr } = snapshot;

  if (openPrCount > 1) {
    const list = snapshot.openPrNumbers.map((n) => `#${n}`).join(", ");
    return {
      action: "ESCALATE_HUMAN",
      slug,
      issue: null,
      pr: null,
      targetUrl: gameBranchUrl,
      sha: gameBranchSha,
      verdict: "BLOCKED",
      ci: "xanh",
      rework: false,
      reason: `Có nhiều PR đang mở cùng lúc vào game/${slug} (${list}); factory chỉ xử lý từng PR một.`,
    };
  }

  if (!openPr) return decideWithoutOpenPr(snapshot);

  const configured = snapshot.configuredReviewerLogin?.trim().toLowerCase() ?? "";
  const authorLower = openPr.authorLogin?.toLowerCase() ?? "";
  if (configured !== "" && authorLower !== "" && configured === authorLower) {
    const ciLabel = openPr.valid
      ? openPr.ci.status === "green"
        ? "xanh"
        : openPr.ci.status === "red"
          ? "đỏ"
          : "đang chạy"
      : "đỏ";
    return {
      action: "ESCALATE_HUMAN",
      slug,
      issue: openPr.issue,
      issueUrl: openPr.issueUrl,
      pr: openPr.number,
      headRef: openPr.headRef,
      targetUrl: openPr.url,
      sha: openPr.sha,
      verdict: "BLOCKED",
      ci: ciLabel,
      rework: false,
      reason: `FACTORY_REVIEWER_LOGIN (${configured}) trùng với tác giả PR #${openPr.number}.`,
    };
  }

  const isReviewer = reviewerMatcher(snapshot, openPr.authorLogin);
  const prComments = openPr.prComments ?? [];
  const issueComments = openPr.issueComments ?? [];
  const issueUrl = openPr.issueUrl ?? openPr.url;
  const diagnosis = extractLatestDiagnosis(
    prComments,
    issueComments,
    isReviewer,
    openPr.url,
    issueUrl,
  );
  const blocked = extractLatestBlocked(
    prComments,
    issueComments,
    isReviewer,
    openPr.url,
    issueUrl,
    openPr.sha,
    openPr.headCommitMs,
  );

  const baseFields = {
    slug,
    issue: openPr.issue,
    issueUrl: openPr.issueUrl,
    pr: openPr.number,
    headRef: openPr.headRef,
    targetUrl: openPr.url,
    sha: openPr.sha,
  };
  const currentCi: NextDecision["ci"] = openPr.valid
    ? openPr.ci.status === "green"
      ? "xanh"
      : openPr.ci.status === "red"
        ? "đỏ"
        : "đang chạy"
    : "đỏ";

  if (blocked) {
    if (blocked.byReviewer || openPr.issue === null) {
      return {
        ...baseFields,
        action: "ESCALATE_HUMAN",
        verdict: "BLOCKED",
        ci: currentCi,
        rework: false,
        commentUrl: blocked.url,
        reason: `Reviewer báo BLOCKED trên PR #${openPr.number} @ ${openPr.sha}: ${blocked.summary} (${blocked.url}).`,
      };
    }
    if (!diagnosis) {
      return {
        ...baseFields,
        action: "DIAGNOSE",
        verdict: "BLOCKED",
        ci: currentCi,
        rework: hasPriorDispatch(snapshot, "DIAGNOSE", { issue: openPr.issue }),
        commentUrl: blocked.url,
        reason: `Builder báo BLOCKED trên PR #${openPr.number} / issue #${openPr.issue}: ${blocked.summary} (${blocked.url}).`,
      };
    }
    if (
      !isNewerEvent(
        diagnosis.timestampMs,
        diagnosis.comment.id,
        blocked.timestampMs,
        blocked.comment.id,
      )
    ) {
      return {
        ...baseFields,
        action: "ESCALATE_HUMAN",
        verdict: "BLOCKED",
        ci: currentCi,
        rework: false,
        commentUrl: blocked.url,
        diagnosisUrl: diagnosis.url,
        reason: `Issue #${openPr.issue} đã có DIAGNOSIS (${diagnosis.url}) nhưng Builder vẫn báo BLOCKED (${blocked.url}).`,
      };
    }
  }

  if (!openPr.valid) {
    if (!openPr.fixable || openPr.issue === null) {
      return {
        ...baseFields,
        action: "ESCALATE_HUMAN",
        verdict: "BLOCKED",
        ci: "đỏ",
        rework: false,
        reason: `PR #${openPr.number} không qua cổng kiểm tra: ${openPr.reason}`,
      };
    }
    const ciStats = countConsecutiveCiFailures(openPr.ciRuns ?? []);
    if (
      diagnosis &&
      ciStats.count > 0 &&
      !isNewerEvent(
        diagnosis.timestampMs,
        diagnosis.comment.id,
        ciStats.latestFailedMs,
        ciStats.latestFailedId,
      )
    ) {
      return {
        ...baseFields,
        action: "ESCALATE_HUMAN",
        verdict: "FAIL",
        ci: "đỏ",
        rework: false,
        diagnosisUrl: diagnosis.url,
        reason: `Issue #${openPr.issue} đã có chẩn đoán (${diagnosis.url}) nhưng PR #${openPr.number} vẫn vi phạm pr-policy: ${openPr.reason}`,
      };
    }
    if (!diagnosis && ciStats.count >= 2) {
      return {
        ...baseFields,
        action: "DIAGNOSE",
        verdict: "FAIL",
        ci: "đỏ",
        rework:
          Boolean(diagnosis) || hasPriorDispatch(snapshot, "DIAGNOSE", { issue: openPr.issue }),
        reason: `PR #${openPr.number} vi phạm pr-policy ${ciStats.count} lượt liên tiếp: ${openPr.reason}`,
      };
    }
    return {
      ...baseFields,
      action: "FIX_PR",
      verdict: "FAIL",
      ci: "đỏ",
      rework: true,
      diagnosisUrl: diagnosis?.url,
      reason: `PR #${openPr.number} không qua cổng pr-policy: ${openPr.reason}`,
    };
  }

  if (openPr.ci.status === "timeout") {
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "BLOCKED",
      ci: "đang chạy",
      rework: false,
      reason: `CI trên PR #${openPr.number} @ ${openPr.sha} chạy quá thời hạn chờ mà chưa hoàn tất.`,
    };
  }

  if (openPr.ci.status === "red") {
    const ciStats = countConsecutiveCiFailures(openPr.ciRuns ?? []);
    const consecutiveCiFails = Math.max(1, ciStats.count);
    if (diagnosis) {
      const diagnosisAfterFail =
        ciStats.count === 0 ||
        isNewerEvent(
          diagnosis.timestampMs,
          diagnosis.comment.id,
          ciStats.latestFailedMs,
          ciStats.latestFailedId,
        );
      if (!diagnosisAfterFail) {
        return {
          ...baseFields,
          action: "ESCALATE_HUMAN",
          verdict: "FAIL",
          ci: "đỏ",
          rework: false,
          jobName: openPr.ci.jobName,
          logLines: openPr.ci.logLines,
          diagnosisUrl: diagnosis.url,
          reason: `Issue #${openPr.issue} đã có chẩn đoán (${diagnosis.url}) nhưng CI trên PR #${openPr.number} @ ${openPr.sha} vẫn đỏ ở job "${openPr.ci.jobName}".`,
        };
      }
      return {
        ...baseFields,
        action: "FIX_CI",
        verdict: "FAIL",
        ci: "đỏ",
        rework: true,
        jobName: openPr.ci.jobName,
        logLines: openPr.ci.logLines,
        diagnosisUrl: diagnosis.url,
        reason: `Reviewer đã đăng DIAGNOSIS cho issue #${openPr.issue} (${diagnosis.url}); sửa lỗi CI ở job "${openPr.ci.jobName}" trên PR #${openPr.number} @ ${openPr.sha}.`,
      };
    }
    if (consecutiveCiFails >= 2) {
      return {
        ...baseFields,
        action: "DIAGNOSE",
        verdict: "FAIL",
        ci: "đỏ",
        rework: hasPriorDispatch(snapshot, "DIAGNOSE", { issue: openPr.issue }),
        jobName: openPr.ci.jobName,
        logLines: openPr.ci.logLines,
        reason: `PR #${openPr.number} cho issue #${openPr.issue} đã trượt FIX_CI ${consecutiveCiFails} lần liên tiếp (mới nhất @ ${openPr.sha}, job "${openPr.ci.jobName}").`,
      };
    }
    return {
      ...baseFields,
      action: "FIX_CI",
      verdict: "FAIL",
      ci: "đỏ",
      rework: true,
      jobName: openPr.ci.jobName,
      logLines: openPr.ci.logLines,
      reason: `CI đỏ trên PR #${openPr.number} @ ${openPr.sha} ở job "${openPr.ci.jobName}".`,
    };
  }

  const reviews = extractReviews(openPr.reviews, isReviewer, openPr.url);
  const latestReview = reviews.at(-1);
  const headLower = openPr.sha.toLowerCase();
  const appliesToHead = latestReview?.commitId === headLower;

  if (!appliesToHead) {
    const rework =
      reviews.length > 0 || hasPriorDispatch(snapshot, "REVIEW_PR", { pr: openPr.number });
    return {
      ...baseFields,
      action: "REVIEW_PR",
      verdict: "BLOCKED",
      ci: "xanh",
      rework,
      reason: `PR #${openPr.number} @ ${openPr.sha} đã qua cổng kiểm tra và CI xanh, chờ review gốc trên SHA mới nhất.`,
    };
  }

  if (latestReview.kind === "APPROVED") {
    const waitingFor = openPr.maintainerOwnedPaths ?? [];
    if (waitingFor.length > 0) {
      return {
        ...baseFields,
        action: "ESCALATE_HUMAN",
        verdict: "BLOCKED",
        ci: "xanh",
        rework: false,
        commentUrl: latestReview.url,
        reason: `PR #${openPr.number} @ ${openPr.sha} đã có CI xanh và review APPROVED hợp lệ (${latestReview.url}) nhưng chờ Code Owner review của người bảo trì cho ${waitingFor.join(", ")}; bot không tự gộp được, người bảo trì cần duyệt PR.`,
      };
    }
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "PASS",
      ci: "xanh",
      rework: false,
      commentUrl: latestReview.url,
      reason: `PR #${openPr.number} @ ${openPr.sha} đã có CI xanh và review APPROVED hợp lệ (${latestReview.url}) nhưng chưa tự gộp; kiểm tra auto-merge hoặc xung đột nhánh.`,
    };
  }

  let consecutiveReviewFails = 0;
  for (let i = reviews.length - 1; i >= 0 && reviews[i]?.kind === "CHANGES_REQUESTED"; i -= 1) {
    consecutiveReviewFails += 1;
  }

  if (
    diagnosis &&
    !isNewerEvent(
      diagnosis.timestampMs,
      diagnosis.comment.id,
      latestReview.timestampMs,
      latestReview.review.id,
    )
  ) {
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "FAIL",
      ci: "xanh",
      rework: false,
      commentUrl: latestReview.url,
      diagnosisUrl: diagnosis.url,
      reason: `Issue #${openPr.issue} đã có chẩn đoán (${diagnosis.url}) nhưng PR #${openPr.number} @ ${openPr.sha} vẫn nhận CHANGES_REQUESTED (${latestReview.url}).`,
    };
  }

  if (
    diagnosis &&
    isNewerEvent(
      diagnosis.timestampMs,
      diagnosis.comment.id,
      latestReview.timestampMs,
      latestReview.review.id,
    )
  ) {
    return {
      ...baseFields,
      action: "FIX_REVIEW",
      verdict: "FAIL",
      ci: "xanh",
      rework: true,
      commentUrl: latestReview.url,
      diagnosisUrl: diagnosis.url,
      reason: `Reviewer đã đăng DIAGNOSIS cho issue #${openPr.issue} (${diagnosis.url}) sau review CHANGES_REQUESTED (${latestReview.url}).`,
    };
  }

  if (consecutiveReviewFails >= 2) {
    return {
      ...baseFields,
      action: "DIAGNOSE",
      verdict: "FAIL",
      ci: "xanh",
      rework: hasPriorDispatch(snapshot, "DIAGNOSE", { issue: openPr.issue }),
      commentUrl: latestReview.url,
      reason: `Issue #${openPr.issue} đã nhận ${consecutiveReviewFails} lần review CHANGES_REQUESTED liên tiếp trên PR #${openPr.number} (${latestReview.url}).`,
    };
  }

  return {
    ...baseFields,
    action: "FIX_REVIEW",
    verdict: "FAIL",
    ci: "xanh",
    rework: true,
    commentUrl: latestReview.url,
    reason: `Reviewer yêu cầu sửa (CHANGES_REQUESTED) trên PR #${openPr.number} @ ${openPr.sha} (${latestReview.url}).`,
  };
}

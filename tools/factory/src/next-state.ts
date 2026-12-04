import {
  compareComments,
  extractLatestDiagnosis,
  extractVerdicts,
  parseIssueDependencies,
  type GameSnapshot,
  type NextDecision,
} from "./next-parse.ts";

export * from "./next-parse.ts";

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
      reason: `Còn issue mở (${blockedList}) nhưng chưa có issue nào thoả mãn hết phụ thuộc.`,
    };
  }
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
      reason: `Có nhiều PR đang mở cùng lúc vào game/${slug} (${list}); factory chỉ xử lý từng PR một.`,
    };
  }

  if (!openPr) return decideWithoutOpenPr(snapshot);

  if (!openPr.valid) {
    return {
      action: "ESCALATE_HUMAN",
      slug,
      issue: openPr.issue,
      pr: openPr.number,
      targetUrl: openPr.url,
      sha: openPr.sha,
      verdict: "BLOCKED",
      ci: "đang chạy",
      reason: `PR #${openPr.number} không qua cổng kiểm tra: ${openPr.reason}`,
    };
  }

  const baseFields = {
    slug,
    issue: openPr.issue,
    issueUrl: openPr.issueUrl,
    pr: openPr.number,
    headRef: openPr.headRef,
    targetUrl: openPr.url,
    sha: openPr.sha,
  };

  const configured = snapshot.configuredReviewerLogin?.trim().toLowerCase() ?? "";
  const authorLower = openPr.authorLogin.toLowerCase();
  if (configured !== "" && configured === authorLower) {
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "BLOCKED",
      ci: openPr.ci.status === "green" ? "xanh" : openPr.ci.status === "red" ? "đỏ" : "đang chạy",
      reason: `FACTORY_REVIEWER_LOGIN (${configured}) trùng với tác giả PR #${openPr.number}.`,
    };
  }

  if (openPr.ci.status === "timeout") {
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "BLOCKED",
      ci: "đang chạy",
      reason: `CI trên PR #${openPr.number} @ ${openPr.sha} chạy quá thời hạn chờ mà chưa hoàn tất.`,
    };
  }

  if (openPr.ci.status === "red") {
    return {
      ...baseFields,
      action: "FIX_CI",
      verdict: "FAIL",
      ci: "đỏ",
      jobName: openPr.ci.jobName,
      logLines: openPr.ci.logLines,
      reason: `CI đỏ trên PR #${openPr.number} @ ${openPr.sha} ở job "${openPr.ci.jobName}".`,
    };
  }

  const isReviewer = (login: string): boolean =>
    configured !== "" ? login.toLowerCase() === configured : login.toLowerCase() !== authorLower;
  const verdicts = extractVerdicts(openPr.prComments, isReviewer, openPr.url);
  const latestVerdict = verdicts.at(-1);
  const headLower = openPr.sha.toLowerCase();
  const appliesToHead =
    latestVerdict !== undefined &&
    (latestVerdict.sha === null || headLower.startsWith(latestVerdict.sha));

  if (
    !appliesToHead ||
    (latestVerdict.kind === "PASS" && latestVerdict.strictLine2Sha !== headLower)
  ) {
    return {
      ...baseFields,
      action: "REVIEW_PR",
      verdict: "BLOCKED",
      ci: "xanh",
      reason: `PR #${openPr.number} @ ${openPr.sha} đã qua cổng kiểm tra và CI xanh, chờ verdict hợp lệ trên SHA mới nhất.`,
    };
  }

  if (latestVerdict.kind === "PASS") {
    return {
      ...baseFields,
      action: "MERGE_PR",
      verdict: "PASS",
      ci: "xanh",
      commentUrl: latestVerdict.url,
      reason: `PR #${openPr.number} @ ${openPr.sha} có CI xanh và VERDICT: PASS hợp lệ.`,
    };
  }

  if (latestVerdict.kind === "BLOCKED") {
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "BLOCKED",
      ci: "xanh",
      commentUrl: latestVerdict.url,
      reason: `Reviewer trả VERDICT: BLOCKED trên PR #${openPr.number} @ ${openPr.sha} (${latestVerdict.url}).`,
    };
  }

  let consecutiveFails = 0;
  for (let i = verdicts.length - 1; i >= 0 && verdicts[i]?.kind === "FAIL"; i -= 1) {
    consecutiveFails += 1;
  }
  const diagnosis = extractLatestDiagnosis(
    openPr.prComments,
    openPr.issueComments,
    isReviewer,
    openPr.url,
    openPr.issueUrl,
  );

  if (diagnosis && compareComments(diagnosis.comment, latestVerdict.comment) < 0) {
    return {
      ...baseFields,
      action: "ESCALATE_HUMAN",
      verdict: "FAIL",
      ci: "xanh",
      commentUrl: latestVerdict.url,
      diagnosisUrl: diagnosis.url,
      reason: `Issue #${openPr.issue} đã có chẩn đoán (${diagnosis.url}) nhưng PR #${openPr.number} @ ${openPr.sha} vẫn VERDICT: FAIL (${latestVerdict.url}).`,
    };
  }

  if (diagnosis && compareComments(diagnosis.comment, latestVerdict.comment) > 0) {
    return {
      ...baseFields,
      action: "FIX_REVIEW",
      verdict: "FAIL",
      ci: "xanh",
      commentUrl: latestVerdict.url,
      diagnosisUrl: diagnosis.url,
      reason: `Reviewer đã đăng DIAGNOSIS cho issue #${openPr.issue} (${diagnosis.url}) sau VERDICT: FAIL (${latestVerdict.url}).`,
    };
  }

  if (consecutiveFails >= 2) {
    return {
      ...baseFields,
      action: "DIAGNOSE",
      verdict: "FAIL",
      ci: "xanh",
      commentUrl: latestVerdict.url,
      reason: `Issue #${openPr.issue} đã nhận ${consecutiveFails} lần VERDICT: FAIL liên tiếp trên PR #${openPr.number} (${latestVerdict.url}).`,
    };
  }

  return {
    ...baseFields,
    action: "FIX_REVIEW",
    verdict: "FAIL",
    ci: "xanh",
    commentUrl: latestVerdict.url,
    reason: `Reviewer trả VERDICT: FAIL trên PR #${openPr.number} @ ${openPr.sha} (${latestVerdict.url}).`,
  };
}

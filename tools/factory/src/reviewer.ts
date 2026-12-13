import { callModel } from "./model-call.ts";
import { gameBranch, notifyMarker, parseTaskBranch, reviewMarker } from "./pipeline-contract.ts";
import { gatherAndCall } from "./reviewer-gather.ts";
import { effectiveVerdict, formatReviewBody, type ReviewVerdictValue } from "./reviewer-prompt.ts";
import { errorReason, resolveCiRun, resolveSecrets, scrubSecrets } from "./reviewer-resolve.ts";
import {
  MAX_DIFF_CHARS,
  MAX_ERROR_ATTEMPTS,
  REVIEWER_LOGIN,
  SHA_RE,
  reviewErrorMarker,
  type ReviewModelFn,
  type ReviewOptions,
  type ReviewOutcome,
  type ReviewerDeps,
} from "./reviewer-types.ts";

export {
  MAX_DIFF_CHARS,
  MAX_ERROR_ATTEMPTS,
  REVIEWER_LOGIN,
  reviewErrorMarker,
} from "./reviewer-types.ts";
export type {
  ReviewModelFn,
  ReviewOptions,
  ReviewOutcome,
  ReviewerDeps,
} from "./reviewer-types.ts";

export async function runReview(
  options: ReviewOptions,
  deps: ReviewerDeps,
): Promise<ReviewOutcome> {
  const startedAt = Date.now();
  const secrets = resolveSecrets(deps);
  const reviewerLogin = (deps.reviewerLogin ?? REVIEWER_LOGIN).toLowerCase();
  const callFn: ReviewModelFn = deps.callModelFn ?? ((input) => callModel(input));
  let knownSha: string | null =
    options.sha !== undefined && SHA_RE.test(options.sha) ? options.sha.toLowerCase() : null;
  let knownRunId: number | null = options.runId ?? null;
  let errorAttemptsBefore = 0;
  const finish = (outcome: Omit<ReviewOutcome, "durationMs">): ReviewOutcome => ({
    ...outcome,
    durationMs: Math.max(0, Date.now() - startedAt),
  });
  try {
    if (!Number.isSafeInteger(options.pr) || options.pr <= 0) {
      throw new Error("--pr must be a positive integer");
    }
    if (options.sha !== undefined && !SHA_RE.test(options.sha)) {
      throw new Error("--sha must be a 40-hex commit sha");
    }
    const pr = await deps.github.getPr(options.pr);
    if (pr.state !== "open" || pr.draft === true || pr.merged === true) {
      return finish({
        status: "skipped",
        pr: options.pr,
        sha: pr.head.sha.toLowerCase(),
        verdict: null,
        findingsCount: 0,
        runId: knownRunId,
        reason: "not open",
      });
    }
    const headSha = pr.head.sha.toLowerCase();
    if (options.sha !== undefined && headSha !== options.sha.toLowerCase()) {
      return finish({
        status: "stale",
        pr: options.pr,
        sha: options.sha.toLowerCase(),
        verdict: null,
        findingsCount: 0,
        runId: knownRunId,
        reason: "stale",
      });
    }
    knownSha = headSha;
    const comments = await deps.github.listComments(options.pr);
    errorAttemptsBefore = comments.filter(
      (comment) =>
        comment.user?.login?.toLowerCase() === reviewerLogin &&
        (comment.body ?? "").includes(reviewErrorMarker(headSha)),
    ).length;
    if (errorAttemptsBefore >= MAX_ERROR_ATTEMPTS && options.force !== true) {
      return finish({
        status: "skipped",
        pr: options.pr,
        sha: headSha,
        verdict: null,
        findingsCount: 0,
        runId: knownRunId,
        reason: "error cap reached",
      });
    }
    const parsed = parseTaskBranch(pr.head.ref);
    if (!parsed) {
      throw new Error(`PR #${options.pr} is not an open task PR`);
    }
    if (pr.base.ref !== gameBranch(parsed.slug)) {
      throw new Error(`PR #${options.pr} must target ${gameBranch(parsed.slug)}`);
    }
    const run = await resolveCiRun(deps.github, headSha, options.runId);
    knownRunId = run.id;
    const reviews = await deps.github.listReviews(options.pr);
    const alreadyReviewed = reviews.some(
      (review) =>
        review.user?.login?.toLowerCase() === reviewerLogin &&
        (review.body ?? "").includes(reviewMarker(headSha)),
    );
    if (alreadyReviewed) {
      return finish({
        status: "skipped",
        pr: options.pr,
        sha: headSha,
        verdict: null,
        findingsCount: 0,
        runId: run.id,
        reason: "already reviewed",
      });
    }
    const diff = await deps.github.getDiff(options.pr);
    let verdictValue: ReviewVerdictValue;
    if (diff.length > MAX_DIFF_CHARS) {
      verdictValue = {
        verdict: "request_changes",
        summary: "Việc này quá lớn để duyệt tự động trong một lượt.",
        findings: [
          {
            severity: "blocker",
            file: "",
            problem: `Diff dài ${diff.length} ký tự, vượt quá giới hạn ${MAX_DIFF_CHARS} ký tự để duyệt.`,
            fix: "Chia việc thành các phần nhỏ hơn rồi mở PR riêng cho từng phần.",
          },
        ],
      };
    } else {
      verdictValue = await gatherAndCall({
        deps,
        callFn,
        slug: parsed.slug,
        issue: parsed.issue,
        pr: options.pr,
        sha: headSha,
        runId: run.id,
        diff,
        secrets: resolveSecrets(deps),
      });
    }
    const verdict = effectiveVerdict(verdictValue);
    if (options.dryRun === true) {
      return finish({
        status: "dry_run",
        pr: options.pr,
        sha: headSha,
        verdict,
        findingsCount: verdictValue.findings.length,
        runId: run.id,
        summary: verdictValue.summary,
      });
    }
    const current = await deps.github.getPr(options.pr);
    if (current.head.sha.toLowerCase() !== headSha) {
      return finish({
        status: "stale",
        pr: options.pr,
        sha: headSha,
        verdict: null,
        findingsCount: 0,
        runId: run.id,
        reason: "stale",
      });
    }
    await deps.github.postReview(options.pr, {
      commitId: headSha,
      event: verdict === "approve" ? "APPROVE" : "REQUEST_CHANGES",
      body: formatReviewBody({
        summary: verdictValue.summary,
        findings: verdictValue.findings,
        sha: headSha,
      }),
    });
    return finish({
      status: verdict === "approve" ? "approved" : "request_changes",
      pr: options.pr,
      sha: headSha,
      verdict,
      findingsCount: verdictValue.findings.length,
      runId: run.id,
      summary: verdictValue.summary,
    });
  } catch (error) {
    const reason = errorReason(error, resolveSecrets(deps));
    let finalReason = reason;
    if (options.dryRun !== true) {
      try {
        const lines = [notifyMarker("error"), "", reason];
        if (knownSha) {
          lines.push("", `Commit: ${knownSha}`, reviewErrorMarker(knownSha));
          if (errorAttemptsBefore === MAX_ERROR_ATTEMPTS - 1) {
            lines.push(
              "",
              `Reviewer sẽ không tự động thử lại cho commit này nữa; hãy tạo commit mới hoặc chạy thủ công \`pnpm factory review --pr ${options.pr} --force\` trên VPS để thử lại.`,
            );
          }
        }
        await deps.github.postComment(options.pr, lines.join("\n"));
      } catch (commentError) {
        const detail = commentError instanceof Error ? commentError.message : String(commentError);
        finalReason = `${reason} (không đăng được comment lỗi: ${scrubSecrets(detail, secrets)})`;
      }
    }
    return finish({
      status: "error",
      pr: options.pr,
      sha: knownSha,
      verdict: null,
      findingsCount: 0,
      runId: knownRunId,
      reason: finalReason,
    });
  }
}

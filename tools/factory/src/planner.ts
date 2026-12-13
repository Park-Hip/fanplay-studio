import { LABELS, gameBranch, pickStateComment } from "./pipeline-contract.ts";
import { countPlanErrors, reportUnexpectedPlannerError } from "./planner-errors.ts";
import {
  dispatchTasks,
  errorNotifyBody,
  stopLuot,
  upsertStateComment,
} from "./planner-dispatch.ts";
import { planFreshIdea } from "./planner-fresh.ts";
import type { PlannerIssue } from "./planner-github.ts";
import { resumeBuildingDispatch, resumeFromBrief } from "./planner-resume.ts";
import { PushRejectedError } from "./planner-scaffold.ts";
import {
  MAX_PLAN_ERRORS,
  type PlannerDeps,
  type PlannerInput,
  type PlannerResult,
} from "./planner-types.ts";
import { buildResult } from "./planner-types.ts";
import { fallbackSlugForPlan, isWriter } from "./planner-validate.ts";

export type { PlannerDeps, PlannerInput, PlannerResult } from "./planner-types.ts";

/** Runs one Planner luot for a new idea issue; see factory/versions/v0.4/plan.md. */
export async function runPlanner(input: PlannerInput, deps: PlannerDeps): Promise<PlannerResult> {
  const startedMs = Date.now();
  const github = deps.github;

  const permission = await github.getPermission(input.sender);
  if (!isWriter(permission)) {
    return buildResult({
      idea: input.idea,
      slug: null,
      status: "skipped",
      reason: `Người gửi ${input.sender} không có quyền admin, maintain hoặc write trên repo.`,
      durationMs: Date.now() - startedMs,
    });
  }
  const issue = await github.getIssue(input.idea);
  if (!issue.labels.includes(LABELS.idea)) {
    return buildResult({
      idea: input.idea,
      slug: null,
      status: "skipped",
      reason: `Issue #${input.idea} không mang nhãn ${LABELS.idea}.`,
      durationMs: Date.now() - startedMs,
    });
  }

  try {
    return await runPlannerAfterGate(input, deps, issue, startedMs);
  } catch (error) {
    if (input.dryRun === true || error instanceof PushRejectedError) throw error;
    const reason = await reportUnexpectedPlannerError(deps, input.idea, error);
    throw new Error(reason, { cause: error });
  }
}

async function runPlannerAfterGate(
  input: PlannerInput,
  deps: PlannerDeps,
  issue: PlannerIssue,
  startedMs: number,
): Promise<PlannerResult> {
  const github = deps.github;
  const now = deps.now ?? (() => new Date());
  const comments = await github.listComments(input.idea);
  const picked = pickStateComment(comments, deps.botLogin);
  let commentId: number | null = picked?.id ?? null;
  const luotStartedAt =
    picked?.state.status === "planning" ? picked.state.luotStartedAt : now().toISOString();
  const handledCommentIds = picked?.state.handledCommentIds ?? [];

  if (input.dryRun !== true && countPlanErrors(comments, deps.botLogin) >= MAX_PLAN_ERRORS) {
    const slug = picked?.state.slug ?? (await fallbackSlugForPlan(github, null, input.idea));
    const message = "Planner thất bại hai lần nên đã dừng lượt này.";
    await stopLuot(deps, input.idea, {
      slug,
      message,
      kind: "error",
      notifyBody: errorNotifyBody(message),
      commentId,
      luotStartedAt,
      handledCommentIds,
    });
    return buildResult({
      idea: input.idea,
      slug,
      status: "stopped",
      reason: message,
      durationMs: Date.now() - startedMs,
    });
  }

  if (picked && picked.state.status !== "stopped") {
    const state = picked.state;
    if (state.status === "planning" && (await github.branchExists(gameBranch(state.slug)))) {
      return resumeFromBrief(
        deps,
        input.idea,
        state.slug,
        picked.id,
        state.luotStartedAt,
        state.handledCommentIds,
        input.dryRun === true,
        startedMs,
      );
    }
    if (state.status === "building") {
      return resumeBuildingDispatch(deps, input.idea, state, input.dryRun === true, startedMs);
    }
    if (state.status !== "planning") {
      return buildResult({
        idea: input.idea,
        slug: state.slug,
        status: "already-planned",
        reason: "Ý tưởng đã lập kế hoạch.",
        durationMs: Date.now() - startedMs,
      });
    }
  }

  const outcome = await planFreshIdea({
    deps,
    idea: input.idea,
    sender: input.sender,
    issueTitle: issue.title,
    issueBody: issue.body,
    comments,
    commentId,
    luotStartedAt,
    handledCommentIds,
    dryRun: input.dryRun === true,
    startedMs,
  });
  if (outcome.kind === "result") return outcome.result;

  const { slug, brief, plan } = outcome;
  const planningState = {
    version: 1 as const,
    idea: input.idea,
    slug,
    luot: 1,
    status: "planning" as const,
    luotStartedAt,
    tasks: [],
    handledCommentIds,
  };
  commentId = await upsertStateComment(deps, input.idea, commentId, planningState);

  try {
    await deps.scaffoldBranch({
      slug,
      titleEn: plan.titleEn,
      brief,
      idea: input.idea,
    });
  } catch (error) {
    if (!(error instanceof PushRejectedError)) throw error;
    await stopLuot(deps, input.idea, {
      slug,
      message: error.message,
      kind: "error",
      notifyBody: errorNotifyBody(error.message),
      commentId,
      luotStartedAt,
      handledCommentIds,
    });
    return buildResult({
      idea: input.idea,
      slug,
      status: "stopped",
      reason: error.message,
      durationMs: Date.now() - startedMs,
    });
  }

  const taskNumbers = await dispatchTasks(deps, input.idea, {
    slug,
    brief,
    tasks: plan.tasks,
    commentId,
    luotStartedAt,
    handledCommentIds,
  });
  return buildResult({
    idea: input.idea,
    slug,
    status: "building",
    taskNumbers,
    durationMs: Date.now() - startedMs,
  });
}

export { formatPlannerResult } from "./planner-types.ts";

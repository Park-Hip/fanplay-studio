import { LABELS, gameBranch, isValidSlug, pickStateComment } from "./pipeline-contract.ts";
import {
  dispatchTasks,
  errorNotifyBody,
  outOfScopeNotifyBody,
  stopLuot,
  upsertStateComment,
} from "./planner-dispatch.ts";
import { buildPlannerPrompt, type PlannerPlan } from "./planner-prompt.ts";
import { resumeBuildingDispatch, resumeFromBrief } from "./planner-resume.ts";
import { PushRejectedError } from "./planner-scaffold.ts";
import type { PlannerDeps, PlannerInput, PlannerResult } from "./planner-types.ts";
import { buildResult } from "./planner-types.ts";
import {
  fallbackSlugForPlan,
  isWriter,
  trustedComments,
  validatePlan,
  type ValidatedPlan,
} from "./planner-validate.ts";

export type { PlannerDeps, PlannerInput, PlannerResult } from "./planner-types.ts";

/** Runs one Planner luot for a new idea issue; see factory/versions/v0.4/plan.md. */
export async function runPlanner(input: PlannerInput, deps: PlannerDeps): Promise<PlannerResult> {
  const startedMs = Date.now();
  const now = deps.now ?? (() => new Date());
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

  const comments = await github.listComments(input.idea);
  const picked = pickStateComment(comments, deps.botLogin);
  let commentId: number | null = picked?.id ?? null;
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

  const luotStartedAt =
    picked?.state.status === "planning" ? picked.state.luotStartedAt : now().toISOString();
  const handledCommentIds = picked?.state.handledCommentIds ?? [];
  const trusted = await trustedComments(deps, input.sender, comments);
  const defaultsText = await deps.readDefaultsText();
  const basePrompt = buildPlannerPrompt({
    ideaNumber: input.idea,
    ideaTitle: issue.title,
    ideaBody: issue.body,
    trustedComments: trusted,
    defaultsText,
  });

  let plan: PlannerPlan | null = null;
  let validated: ValidatedPlan | null = null;
  let problems: string[] = [];
  let outOfScopeReason: string | null = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const prompt =
      attempt === 0
        ? basePrompt
        : `${basePrompt}\n\n## Kết quả lần trước chưa đạt\n${problems.map((problem) => `- ${problem}`).join("\n")}\nHãy sửa hết các vấn đề trên và trả JSON mới đầy đủ.`;
    plan = await deps.callModel(prompt);
    if (!plan.inScope) {
      if (plan.outOfScopeReason.trim() === "") {
        problems = ["outOfScopeReason không được để trống khi inScope=false"];
        validated = null;
        continue;
      }
      outOfScopeReason = plan.outOfScopeReason;
      break;
    }
    validated = await validatePlan(deps, plan, input.idea);
    problems = validated.problems;
    if (problems.length === 0) break;
  }

  const fallbackSlug = await fallbackSlugForPlan(github, plan, input.idea);
  if (input.dryRun === true) {
    if (outOfScopeReason !== null && plan) {
      return buildResult({
        idea: input.idea,
        slug: isValidSlug(plan.slug) ? plan.slug : null,
        status: "dry-run",
        reason: outOfScopeReason,
        durationMs: Date.now() - startedMs,
        plan: {
          slug: plan.slug,
          titleEn: plan.titleEn,
          titleVi: plan.titleVi,
          brief: plan.brief,
          tasks: plan.tasks,
        },
      });
    }
    if (problems.length > 0 || !validated || !plan) {
      return buildResult({
        idea: input.idea,
        slug: fallbackSlug,
        status: "dry-run",
        reason: `Kế hoạch chưa đạt kiểm tra: ${problems.join("; ")}`,
        durationMs: Date.now() - startedMs,
      });
    }
    return buildResult({
      idea: input.idea,
      slug: validated.slug,
      status: "dry-run",
      durationMs: Date.now() - startedMs,
      plan: {
        slug: validated.slug,
        titleEn: plan.titleEn,
        titleVi: plan.titleVi,
        brief: validated.brief,
        tasks: plan.tasks,
      },
    });
  }

  if (outOfScopeReason !== null) {
    await stopLuot(deps, input.idea, {
      slug: fallbackSlug,
      message: outOfScopeReason,
      kind: "out-of-scope",
      notifyBody: outOfScopeNotifyBody(input.idea, outOfScopeReason),
      commentId,
      luotStartedAt,
      handledCommentIds,
    });
    return buildResult({
      idea: input.idea,
      slug: fallbackSlug,
      status: "stopped",
      reason: outOfScopeReason,
      durationMs: Date.now() - startedMs,
    });
  }

  if (problems.length > 0 || !validated || !plan) {
    const message = `Mẫu trả kế hoạch không đạt sau 2 lần: ${problems.join("; ")}`;
    await stopLuot(deps, input.idea, {
      slug: fallbackSlug,
      message,
      kind: "error",
      notifyBody: errorNotifyBody(message),
      commentId,
      luotStartedAt,
      handledCommentIds,
    });
    return buildResult({
      idea: input.idea,
      slug: fallbackSlug,
      status: "stopped",
      reason: message,
      durationMs: Date.now() - startedMs,
    });
  }

  const slug = validated.slug;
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
      brief: validated.brief,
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
    brief: validated.brief,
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

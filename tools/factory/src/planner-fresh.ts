import { isValidSlug } from "./pipeline-contract.ts";
import { errorNotifyBody, outOfScopeNotifyBody, stopLuot } from "./planner-dispatch.ts";
import type { PlannerComment } from "./planner-github.ts";
import { buildPlannerPrompt, extractDefaultsTable, type PlannerPlan } from "./planner-prompt.ts";
import { buildResult, type PlannerDeps, type PlannerResult } from "./planner-types.ts";
import {
  fallbackSlugForPlan,
  trustedComments,
  validatePlan,
  type ValidatedPlan,
} from "./planner-validate.ts";

export interface FreshPlanRequest {
  deps: PlannerDeps;
  idea: number;
  sender: string;
  issueTitle: string;
  issueBody: string;
  comments: PlannerComment[];
  commentId: number | null;
  luotStartedAt: string;
  handledCommentIds: number[];
  dryRun: boolean;
  startedMs: number;
}

export type FreshPlanOutcome =
  | { kind: "result"; result: PlannerResult }
  | { kind: "validated"; slug: string; brief: string; plan: PlannerPlan };

function resultOutcome(result: PlannerResult): FreshPlanOutcome {
  return { kind: "result", result };
}

/**
 * Fresh planning without a usable state: build the prompt from trusted comments and the
 * defaults table, call the model (one retry on validation problems), then either return
 * a finished result (dry-run, out-of-scope, double validation failure) or the validated
 * plan for the caller to scaffold and dispatch.
 */
export async function planFreshIdea(request: FreshPlanRequest): Promise<FreshPlanOutcome> {
  const { deps, idea, sender, startedMs } = request;
  const github = deps.github;
  const trusted = await trustedComments(deps, sender, request.comments);
  const defaultsText = extractDefaultsTable(await deps.readDefaultsText());
  const basePrompt = buildPlannerPrompt({
    ideaNumber: idea,
    ideaTitle: request.issueTitle,
    ideaBody: request.issueBody,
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
    validated = await validatePlan(deps, plan, idea);
    problems = validated.problems;
    if (problems.length === 0) break;
  }

  const fallbackSlug = await fallbackSlugForPlan(github, plan, idea);
  if (request.dryRun) {
    if (outOfScopeReason !== null && plan) {
      return resultOutcome(
        buildResult({
          idea,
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
        }),
      );
    }
    if (problems.length > 0 || !validated || !plan) {
      return resultOutcome(
        buildResult({
          idea,
          slug: fallbackSlug,
          status: "dry-run",
          reason: `Kế hoạch chưa đạt kiểm tra: ${problems.join("; ")}`,
          durationMs: Date.now() - startedMs,
        }),
      );
    }
    return resultOutcome(
      buildResult({
        idea,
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
      }),
    );
  }

  if (outOfScopeReason !== null) {
    await stopLuot(deps, idea, {
      slug: fallbackSlug,
      message: outOfScopeReason,
      kind: "out-of-scope",
      notifyBody: outOfScopeNotifyBody(idea, outOfScopeReason),
      commentId: request.commentId,
      luotStartedAt: request.luotStartedAt,
      handledCommentIds: request.handledCommentIds,
    });
    return resultOutcome(
      buildResult({
        idea,
        slug: fallbackSlug,
        status: "stopped",
        reason: outOfScopeReason,
        durationMs: Date.now() - startedMs,
      }),
    );
  }

  if (problems.length > 0 || !validated || !plan) {
    const message = `Mẫu trả kế hoạch không đạt sau 2 lần: ${problems.join("; ")}`;
    await stopLuot(deps, idea, {
      slug: fallbackSlug,
      message,
      kind: "error",
      notifyBody: errorNotifyBody(message),
      commentId: request.commentId,
      luotStartedAt: request.luotStartedAt,
      handledCommentIds: request.handledCommentIds,
    });
    return resultOutcome(
      buildResult({
        idea,
        slug: fallbackSlug,
        status: "stopped",
        reason: message,
        durationMs: Date.now() - startedMs,
      }),
    );
  }

  return { kind: "validated", slug: validated.slug, brief: validated.brief, plan };
}

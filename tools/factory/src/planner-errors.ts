import { ModelTimeoutError, SecretLeakError } from "./model-call.ts";
import { notifyMarker } from "./pipeline-contract.ts";
import { sanitizeForComment } from "./planner-dispatch.ts";
import type { PlannerComment } from "./planner-github.ts";
import { MAX_PLAN_ERRORS, PLAN_ERROR_MARKER, type PlannerDeps } from "./planner-types.ts";

const TIMEOUT_REASON = "Planner quá thời gian chờ khi gọi mô hình.";
const SECRET_LEAK_REASON =
  "Planner từ chối kết quả vì mô hình trả về nội dung chứa bí mật được bảo vệ.";
const UNKNOWN_REASON = "Planner gặp lỗi không xác định.";
const WILL_NOT_RETRY_LINE = "Planner sẽ không tự thử lại lượt này.";

/** Counts bot comments carrying the plan-error marker. */
export function countPlanErrors(comments: PlannerComment[], botLogin: string): number {
  return comments.filter(
    (comment) => comment.authorLogin === botLogin && comment.body.includes(PLAN_ERROR_MARKER),
  ).length;
}

/** Short plain reason safe to post and print; known model errors use fixed sentences. */
export function planErrorReason(error: unknown, deps: PlannerDeps): string {
  if (error instanceof ModelTimeoutError) return TIMEOUT_REASON;
  if (error instanceof SecretLeakError) return SECRET_LEAK_REASON;
  let cleaned = error instanceof Error ? error.message : String(error);
  for (const secret of deps.secretsToGuard ?? []) {
    if (secret.length > 0) cleaned = cleaned.replaceAll(secret, "***");
  }
  cleaned = cleaned.replace(/\s+/g, " ").trim().slice(0, 300);
  return cleaned.length > 0 ? cleaned : UNKNOWN_REASON;
}

/** Error comment body with both markers; adds the no-retry line when this error reaches the cap. */
export function planErrorBody(error: unknown, deps: PlannerDeps, existingCount: number): string {
  const lines = [notifyMarker("error"), PLAN_ERROR_MARKER, planErrorReason(error, deps)];
  if (existingCount + 1 >= MAX_PLAN_ERRORS) lines.push(WILL_NOT_RETRY_LINE);
  return lines.join("\n");
}

async function currentPlanErrorCount(deps: PlannerDeps, idea: number): Promise<number> {
  try {
    return countPlanErrors(await deps.github.listComments(idea), deps.botLogin);
  } catch {
    return 0;
  }
}

/**
 * Posts one plan-error comment for an unexpected failure and returns the scrubbed reason.
 * If the comment itself cannot be posted, the scrubbed reason is printed instead.
 */
export async function reportUnexpectedPlannerError(
  deps: PlannerDeps,
  idea: number,
  error: unknown,
): Promise<string> {
  const reason = planErrorReason(error, deps);
  try {
    const existingCount = await currentPlanErrorCount(deps, idea);
    await deps.github.createComment(
      idea,
      sanitizeForComment(planErrorBody(error, deps, existingCount), deps),
    );
  } catch {
    console.error(reason);
  }
  return reason;
}

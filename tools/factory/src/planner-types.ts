import type { PlannerGitHub } from "./planner-github.ts";
import type { PlannerPlan } from "./planner-prompt.ts";
import type { ScaffoldBranchFn } from "./planner-scaffold.ts";

/** Maximum unexpected Planner failures on one idea before the Planner stops retrying it. */
export const MAX_PLAN_ERRORS = 2;

/** Marker on bot comments posted for an unexpected Planner failure. */
export const PLAN_ERROR_MARKER = "<!-- fanplay:plan-error -->";

export interface PlannerDeps {
  github: PlannerGitHub;
  botLogin: string;
  ownerRepo: string;
  callModel: (prompt: string) => Promise<PlannerPlan>;
  scaffoldBranch: ScaffoldBranchFn;
  readDefaultsText: () => Promise<string>;
  /** Secrets scrubbed from every outbound comment and stop reason. */
  secretsToGuard?: string[];
  now?: () => Date;
}

export interface PlannerInput {
  idea: number;
  sender: string;
  dryRun?: boolean;
}

export interface PlannerResultPlan {
  slug: string;
  titleEn: string;
  titleVi: string;
  brief: string;
  tasks: PlannerPlan["tasks"];
}

export interface PlannerResult {
  idea: number;
  slug: string | null;
  status: "building" | "stopped" | "skipped" | "already-planned" | "dry-run";
  reason?: string;
  tasks: number[];
  taskIssues: number[];
  durationMs: number;
  plan?: PlannerResultPlan;
}

/** One compact human line set for terminal use; --json prints the result object instead. */
export function formatPlannerResult(result: PlannerResult): string {
  const lines = [
    `Plan issue #${result.idea}: ${result.status}${result.slug ? ` slug=${result.slug}` : ""} tasks=[${result.tasks.join(", ")}] durationMs=${result.durationMs}`,
  ];
  if (result.reason) lines.push(result.reason);
  if (result.plan) lines.push(`BRIEF:\n${result.plan.brief}`);
  return lines.join("\n");
}

/** Builds a result with both task-number fields filled from one list. */
export function buildResult(
  partial: Omit<PlannerResult, "tasks" | "taskIssues" | "durationMs"> & {
    taskNumbers?: number[];
    durationMs: number;
  },
): PlannerResult {
  const taskNumbers = partial.taskNumbers ?? [];
  return {
    idea: partial.idea,
    slug: partial.slug,
    status: partial.status,
    ...(partial.reason !== undefined ? { reason: partial.reason } : {}),
    tasks: taskNumbers,
    taskIssues: taskNumbers,
    durationMs: partial.durationMs,
    ...(partial.plan !== undefined ? { plan: partial.plan } : {}),
  };
}

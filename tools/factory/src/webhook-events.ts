import { LABELS, parseTaskBranch } from "./pipeline-contract.ts";

export interface PlanJob {
  kind: "plan";
  idea: number;
  sender: string;
}

export interface ReviewJob {
  kind: "review";
  pr: number;
  sha?: string | undefined;
  runId?: string | undefined;
}

export type WebhookJob = PlanJob | ReviewJob;

/** Stable identity of a job: identical pending jobs collapse onto one queue entry. */
export function jobKey(job: WebhookJob): string {
  if (job.kind === "plan") return `plan:${job.idea}`;
  return job.sha ? `review:${job.pr}:${job.sha.toLowerCase()}` : `review:${job.pr}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveInt(value: unknown): number | null {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : null;
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function planJob(payload: Record<string, unknown>): PlanJob | null {
  if (payload.action !== "labeled") return null;
  const label = isRecord(payload.label) ? payload.label : null;
  if (label?.name !== LABELS.idea) return null;
  const issue = isRecord(payload.issue) ? payload.issue : null;
  const idea = positiveInt(issue?.number);
  const sender = nonEmptyString(isRecord(payload.sender) ? payload.sender.login : null);
  if (idea === null || sender === null) return null;
  return { kind: "plan", idea, sender };
}

const SHA_RE = /^[0-9a-fA-F]{40}$/;

function reviewJob(payload: Record<string, unknown>): ReviewJob | null {
  if (payload.action !== "completed") return null;
  const run = isRecord(payload.workflow_run) ? payload.workflow_run : null;
  if (!run) return null;
  if (run.name !== "CI" || run.event !== "pull_request" || run.conclusion !== "success") {
    return null;
  }
  const headBranch = nonEmptyString(run.head_branch);
  if (headBranch === null || !parseTaskBranch(headBranch)) return null;
  const sha = nonEmptyString(run.head_sha);
  if (sha === null || !SHA_RE.test(sha)) return null;
  if (!Array.isArray(run.pull_requests) || run.pull_requests.length !== 1) return null;
  const only: unknown = run.pull_requests[0];
  const pr = positiveInt(isRecord(only) ? only.number : null);
  if (pr === null) return null;
  const runIdValue = run.id;
  const runId =
    typeof runIdValue === "number" && Number.isSafeInteger(runIdValue)
      ? String(runIdValue)
      : nonEmptyString(runIdValue);
  if (runId === null) return null;
  return { kind: "review", pr, sha, runId };
}

/** Maps one GitHub webhook event to at most one job; everything else is ignored. */
export function mapWebhookEvent(eventName: string, payload: unknown): WebhookJob | null {
  if (!isRecord(payload)) return null;
  if (eventName === "issues") return planJob(payload);
  if (eventName === "workflow_run") return reviewJob(payload);
  return null;
}

import type { ModelCallInput, ModelCallResult } from "./model-call.ts";
import { REVIEWER_LOGIN } from "./pipeline-contract.ts";
import type { ReviewerGitHub } from "./reviewer-github.ts";
import type { ReviewVerdictName, ReviewVerdictValue } from "./reviewer-prompt.ts";

export { REVIEWER_LOGIN };
export const MAX_DIFF_CHARS = 300_000;
export const MAX_ERROR_ATTEMPTS = 2;
export const SHA_RE = /^[0-9a-fA-F]{40}$/;

export function reviewErrorMarker(sha: string): string {
  return `<!-- fanplay:review-error sha=${sha.toLowerCase()} -->`;
}

export interface ReviewOptions {
  pr: number;
  sha?: string | undefined;
  runId?: number | undefined;
  dryRun?: boolean | undefined;
  force?: boolean | undefined;
}

export type ReviewStatus =
  "approved" | "request_changes" | "dry_run" | "skipped" | "stale" | "error";

export interface ReviewOutcome {
  status: ReviewStatus;
  pr: number;
  sha: string | null;
  verdict: ReviewVerdictName | null;
  findingsCount: number;
  durationMs: number;
  runId: number | null;
  summary?: string | undefined;
  reason?: string | undefined;
}

export type ReviewModelFn = (
  input: ModelCallInput<ReviewVerdictValue>,
) => Promise<ModelCallResult<ReviewVerdictValue>>;

export interface ReviewerDeps {
  github: ReviewerGitHub;
  callModelFn?: ReviewModelFn | undefined;
  secretsToGuard?: string[] | (() => string[]) | undefined;
  reviewerLogin?: string | undefined;
}

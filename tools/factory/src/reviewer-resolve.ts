import { ModelTimeoutError, SecretLeakError } from "./model-call.ts";
import type { CiRunSummary, ReviewerGitHub } from "./reviewer-github.ts";
import type { ReviewerDeps } from "./reviewer-types.ts";

export function resolveSecrets(deps: ReviewerDeps): string[] {
  const raw =
    typeof deps.secretsToGuard === "function" ? deps.secretsToGuard() : deps.secretsToGuard;
  return (raw ?? []).filter((secret) => secret.length > 0);
}

export function scrubSecrets(text: string, secrets: string[]): string {
  let scrubbed = text;
  for (const secret of secrets) scrubbed = scrubbed.replaceAll(secret, "***");
  return scrubbed;
}

export function errorReason(error: unknown, secrets: string[]): string {
  if (error instanceof ModelTimeoutError) {
    return "Mô hình duyệt quá thời gian cho phép nên chưa thể kết luận.";
  }
  if (error instanceof SecretLeakError) {
    return "Câu trả lời của mô hình chứa dữ liệu nhạy cảm nên hệ thống đã hủy kết quả.";
  }
  const message = error instanceof Error ? error.message : String(error);
  const clean = scrubSecrets(message, secrets).replace(/\s+/g, " ").trim().slice(0, 300);
  if (message.startsWith("missing e2e-evidence")) {
    return "Thiếu artifact e2e-evidence từ CI nên chưa thể duyệt.";
  }
  return `Không thể hoàn tất việc duyệt tự động: ${clean}`;
}

export async function resolveCiRun(
  github: ReviewerGitHub,
  sha: string,
  runId: number | undefined,
): Promise<CiRunSummary> {
  const isWorkflowRun = (run: CiRunSummary): boolean =>
    run.name === undefined || run.name === "CI" || run.path === ".github/workflows/ci.yml";
  const isUsable = (run: CiRunSummary): boolean =>
    run.head_sha.toLowerCase() === sha &&
    run.event === "pull_request" &&
    run.conclusion === "success" &&
    isWorkflowRun(run);
  if (runId !== undefined) {
    const run = await github.getRun(runId);
    if (!isUsable(run)) {
      throw new Error(`CI run ${runId} is not a successful pull_request CI run for ${sha}`);
    }
    return run;
  }
  const runs = await github.listRunsForHead(sha);
  const usable = runs.filter(isUsable).sort((a, b) => b.id - a.id);
  const latest = usable[0];
  if (!latest) throw new Error(`no successful CI run for ${sha}`);
  return latest;
}

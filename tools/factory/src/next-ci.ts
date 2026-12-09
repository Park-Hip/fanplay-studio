import {
  checkGameFiles,
  checkGameIssue,
  checkGameTests,
  headCiRunsEndpoint,
  loadGamePr,
  selectLatestCiRun,
  type GamePr,
  type PullRequest,
  type PullRequestFile,
  type WorkflowRun,
} from "./game-pr.ts";
import { api, apiPages, gh } from "./github.ts";
import { maintainerOwnedPaths } from "./maintainer-owned.ts";
import {
  cleanFailureLog,
  type CiOutcome,
  type CiRunRecord,
  type IssueSnapshot,
  type OpenPrEvaluation,
} from "./next-state.ts";
import { UsageError } from "./workspace.ts";

export type { WorkflowRun } from "./game-pr.ts";

export interface PrCheck {
  name: string;
  state: string;
  link: string;
  bucket: string;
}

function inferPrIssueNumber(pr: PullRequest, issues: readonly IssueSnapshot[]): number | null {
  const openNums = new Set(issues.filter((i) => i.state === "open").map((i) => i.number));
  const branchMatch = /^issue\/([1-9]\d*)(?:-|$)/.exec(pr.head.ref)?.[1];
  if (branchMatch) {
    const num = Number(branchMatch);
    if (openNums.size === 0 || openNums.has(num)) return num;
  }
  const bodyMatch = /(?:Refs|Closes)\s+#([1-9]\d*)\b/i.exec(pr.body ?? "")?.[1];
  if (bodyMatch) {
    const num = Number(bodyMatch);
    if (openNums.has(num)) return num;
  }
  const titleMatch = /#([1-9]\d*)\b/.exec(pr.title ?? "")?.[1];
  if (titleMatch) {
    const num = Number(titleMatch);
    if (openNums.has(num)) return num;
  }
  return null;
}

export async function fetchBranchCiRuns(repo: string, headRef: string): Promise<CiRunRecord[]> {
  try {
    const branch = encodeURIComponent(headRef);
    const { workflow_runs } = await api<{ workflow_runs: WorkflowRun[] }>(
      `repos/${repo}/actions/workflows/ci.yml/runs?event=pull_request&branch=${branch}&per_page=20`,
    );
    const records = workflow_runs
      .filter(
        (r) => r.head_branch === headRef && (r.status === undefined || r.status === "completed"),
      )
      .map((r) => ({
        id: r.id,
        headSha: r.head_sha,
        conclusion: r.conclusion,
        updatedAt: r.updated_at,
        url: r.html_url,
      }));
    return await foldPolicyFailures(repo, records);
  } catch {
    return [];
  }
}

export async function validateOpenPr(
  repo: string,
  prNumber: number,
  issues: readonly IssueSnapshot[] = [],
): Promise<{ ok: true; game: GamePr } | { ok: false; invalid: OpenPrEvaluation }> {
  try {
    const game = await loadGamePr(prNumber);
    await checkGameIssue(game);
    const files = await checkGameFiles(game);
    await checkGameTests(game, files);
    return { ok: true, game };
  } catch (error: unknown) {
    if (!(error instanceof UsageError)) throw error;
    const raw = await api<PullRequest>(`repos/${repo}/pulls/${prNumber}`);
    const sameRepo = raw.base.repo.full_name === repo && raw.head.repo?.full_name === repo;
    const isSync = raw.head.ref.startsWith("sync/");
    const issue = sameRepo && !isSync ? inferPrIssueNumber(raw, issues) : null;
    const fixable = sameRepo && !isSync && issue !== null;
    return {
      ok: false,
      invalid: {
        valid: false,
        fixable,
        number: prNumber,
        url: raw.html_url ?? `https://github.com/${repo}/pull/${prNumber}`,
        sha: raw.head.sha,
        headRef: raw.head.ref,
        issue,
        issueUrl: issue !== null ? `https://github.com/${repo}/issues/${issue}` : undefined,
        authorLogin: raw.user.login,
        reason: error.message,
      },
    };
  }
}

/** Files of the PR that only the maintainer can approve (lockfile, locked game files). */
export async function fetchMaintainerOwnedPaths(repo: string, prNumber: number): Promise<string[]> {
  const files = await apiPages<PullRequestFile>(`repos/${repo}/pulls/${prNumber}/files`);
  return maintainerOwnedPaths(
    files.flatMap(({ filename, previous_filename }) =>
      previous_filename ? [filename, previous_filename] : [filename],
    ),
  );
}

/**
 * The workflow run behind a failed PR check. Checks from other workflows (the base-sourced
 * `policy` job, ADR-010) belong to their own run, not to the green ci.yml run, so the log must
 * come from the run the check's link names. Only a link into this repository's Actions runs
 * counts, and that run must belong to the PR head; anything else (an external status, another
 * repository, a run of another commit) yields a run without an id, so the failure points at the
 * link instead of showing an unrelated log.
 */
export async function runForFailedCheck(
  repo: string,
  ciRun: WorkflowRun,
  check: PrCheck,
  headSha: string,
): Promise<WorkflowRun> {
  const prefix = `https://github.com/${repo}/actions/runs/`;
  const inRepo = check.link.toLowerCase().startsWith(prefix.toLowerCase());
  const idText = inRepo ? check.link.slice(prefix.length).split("/")[0] : undefined;
  const id = idText !== undefined && /^[0-9]+$/.test(idText) ? Number(idText) : undefined;
  if (id !== undefined && id === ciRun.id) return ciRun;
  const base = {
    conclusion: ciRun.conclusion,
    head_sha: ciRun.head_sha,
    head_branch: ciRun.head_branch,
  };
  const linkOnly: WorkflowRun = { ...base, html_url: check.link || ciRun.html_url };
  if (id === undefined) return linkOnly;
  try {
    const run = await api<{ head_sha?: string }>(`repos/${repo}/actions/runs/${id}`);
    if (run.head_sha?.toLowerCase() !== headSha.toLowerCase()) return linkOnly;
  } catch {
    return linkOnly;
  }
  return { ...base, id, html_url: `${check.link.slice(0, prefix.length)}${id}` };
}

/**
 * Folds the base-sourced `policy` check (ADR-010) into the CI history. `policy` runs outside
 * ci.yml, so a commit whose ci.yml run is green but whose `policy` check failed would otherwise
 * never count as a failure and repeated policy failures would never reach DIAGNOSE.
 */
async function foldPolicyFailures(repo: string, records: CiRunRecord[]): Promise<CiRunRecord[]> {
  const shas = [
    ...new Set(records.filter((r) => r.conclusion === "success").map((r) => r.headSha)),
  ];
  const failedAt = new Map<string, string | undefined>();
  await Promise.all(
    shas.map(async (sha) => {
      try {
        const { check_runs } = await api<{
          check_runs: { conclusion: string | null; completed_at?: string | null }[];
        }>(`repos/${repo}/commits/${sha}/check-runs?check_name=policy&filter=latest`);
        const latest = check_runs[0];
        if (latest?.conclusion === "failure" || latest?.conclusion === "timed_out") {
          failedAt.set(sha, latest.completed_at ?? undefined);
        }
      } catch {
        // No policy information for this commit: keep the ci.yml result.
      }
    }),
  );
  return records.map((r) => {
    if (r.conclusion !== "success" || !failedAt.has(r.headSha)) return r;
    const completed = failedAt.get(r.headSha);
    const later =
      completed !== undefined && (r.updatedAt === undefined || completed > r.updatedAt)
        ? completed
        : r.updatedAt;
    return { ...r, conclusion: "failure", updatedAt: later };
  });
}

export async function fetchCiFailure(
  repo: string,
  run: WorkflowRun,
  fallbackJob = "check",
): Promise<{ jobName: string; logLines: string[] }> {
  let jobName = fallbackJob;
  if (run.id !== undefined) {
    try {
      interface JobInfo {
        name: string;
        conclusion: string | null;
        steps?: { name: string; conclusion: string | null }[];
      }
      const { jobs } = await api<{ jobs: JobInfo[] }>(`repos/${repo}/actions/runs/${run.id}/jobs`);
      const failed = jobs.find(
        (j) => j.conclusion !== null && j.conclusion !== "success" && j.conclusion !== "skipped",
      );
      if (failed) {
        const step = failed.steps?.find((s) => s.conclusion === "failure");
        jobName = step ? `${failed.name} (${step.name})` : failed.name;
      }
    } catch {
      // Fall back to default job name when job metadata is unavailable.
    }
  }
  let logLines: string[] = [];
  if (run.id !== undefined) {
    try {
      const rawLog = await gh("run", "view", String(run.id), "--repo", repo, "--log-failed");
      logLines = cleanFailureLog(rawLog, 30);
    } catch {
      logLines = [];
    }
  }
  if (logLines.length === 0) logLines = [`Xem chi tiết log tại ${run.html_url}`];
  return { jobName, logLines };
}

export async function pollCi(
  initial: GamePr,
  issues: readonly IssueSnapshot[],
  timeoutMs: number,
  intervalMs: number,
  now: () => number,
  sleep: (ms: number) => Promise<void>,
  onWait: (message: string) => void,
): Promise<{ ok: true; game: GamePr; ci: CiOutcome } | { ok: false; invalid: OpenPrEvaluation }> {
  let game = initial;
  let waited = false;
  const deadline = now() + timeoutMs;

  const refreshHead = async () => {
    const latest = await api<{ head: { sha: string } }>(`repos/${game.repo}/pulls/${game.number}`);
    if (latest.head.sha === game.pr.head.sha) return "unchanged" as const;
    const rechecked = await validateOpenPr(game.repo, game.number, issues);
    if (!rechecked.ok) return rechecked.invalid;
    game = rechecked.game;
    return "changed" as const;
  };

  for (;;) {
    const sha = game.pr.head.sha;
    const { workflow_runs } = await api<{ workflow_runs: WorkflowRun[] }>(
      headCiRunsEndpoint(game.repo, sha, game.pr.head.ref),
    );
    const run = selectLatestCiRun(workflow_runs, sha, game.pr.head.ref);
    const completed =
      run !== undefined &&
      (run.status === undefined || run.status === "completed") &&
      run.conclusion !== null;

    if (completed && run.conclusion !== "success") {
      const headState = await refreshHead();
      if (typeof headState === "object") return { ok: false, invalid: headState };
      if (headState === "changed") continue;
      const failure = await fetchCiFailure(game.repo, run);
      return { ok: true, game, ci: { status: "red", ...failure, runUrl: run.html_url } };
    }

    if (completed && run.conclusion === "success") {
      const checksOut = await gh(
        "pr",
        "checks",
        String(game.number),
        "--repo",
        game.repo,
        "--json",
        "name,state,link,bucket",
      );
      const checks = JSON.parse(checksOut) as PrCheck[];
      const failedCheck = checks.find((c) => c.bucket === "fail" || c.bucket === "cancel");
      if (failedCheck) {
        const headState = await refreshHead();
        if (typeof headState === "object") return { ok: false, invalid: headState };
        if (headState === "changed") continue;
        const failure = await fetchCiFailure(
          game.repo,
          await runForFailedCheck(game.repo, run, failedCheck, sha),
          failedCheck.name,
        );
        return {
          ok: true,
          game,
          ci: {
            status: "red",
            jobName: failedCheck.name,
            logLines: failure.logLines,
            runUrl: failedCheck.link || run.html_url,
          },
        };
      }
      const pending = checks.some((c) => c.bucket !== "pass" && c.bucket !== "skipping");
      const hasCheckJob = checks.some(
        (c) =>
          c.name === "check" && c.state === "SUCCESS" && c.link.startsWith(`${run.html_url}/job/`),
      );
      if (!pending && hasCheckJob) {
        if (waited) {
          const headState = await refreshHead();
          if (typeof headState === "object") return { ok: false, invalid: headState };
          if (headState === "changed") continue;
        }
        return { ok: true, game, ci: { status: "green", runUrl: run.html_url } };
      }
    }

    const remaining = deadline - now();
    if (remaining <= 0) {
      return { ok: true, game, ci: { status: "timeout", runUrl: run?.html_url ?? null } };
    }
    waited = true;
    onWait(`Waiting for CI on PR #${game.number} @ ${sha.slice(0, 7)}...`);
    await sleep(Math.min(intervalMs, remaining));
    const headState = await refreshHead();
    if (typeof headState === "object") return { ok: false, invalid: headState };
  }
}

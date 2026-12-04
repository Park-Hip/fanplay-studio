import {
  checkGameFiles,
  checkGameIssue,
  checkGameTests,
  loadGamePr,
  type GamePr,
} from "./game-pr.ts";
import { api, gh } from "./github.ts";
import { cleanFailureLog, type CiOutcome, type OpenPrEvaluation } from "./next-state.ts";
import { UsageError } from "./workspace.ts";

interface WorkflowRun {
  id?: number;
  status?: string;
  conclusion: string | null;
  head_sha: string;
  head_branch: string;
  html_url: string;
}

interface PrCheck {
  name: string;
  state: string;
  link: string;
  bucket: string;
}

export async function validateOpenPr(
  repo: string,
  prNumber: number,
): Promise<{ ok: true; game: GamePr } | { ok: false; invalid: OpenPrEvaluation }> {
  try {
    const game = await loadGamePr(prNumber);
    await checkGameIssue(game);
    const files = await checkGameFiles(game);
    await checkGameTests(game, files);
    return { ok: true, game };
  } catch (error: unknown) {
    if (!(error instanceof UsageError)) throw error;
    const raw = await api<{ html_url?: string; head: { sha: string } }>(
      `repos/${repo}/pulls/${prNumber}`,
    );
    return {
      ok: false,
      invalid: {
        valid: false,
        number: prNumber,
        url: raw.html_url ?? `https://github.com/${repo}/pull/${prNumber}`,
        sha: raw.head.sha,
        issue: null,
        reason: error.message,
      },
    };
  }
}

async function fetchCiFailure(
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
    const rechecked = await validateOpenPr(game.repo, game.number);
    if (!rechecked.ok) return rechecked.invalid;
    game = rechecked.game;
    return "changed" as const;
  };

  for (;;) {
    const sha = game.pr.head.sha;
    const branch = encodeURIComponent(game.pr.head.ref);
    const {
      workflow_runs: [run],
    } = await api<{ workflow_runs: WorkflowRun[] }>(
      `repos/${game.repo}/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${sha}&branch=${branch}&per_page=1`,
    );
    const completed =
      run !== undefined &&
      (run.status === undefined || run.status === "completed") &&
      run.conclusion !== null &&
      run.head_sha === sha &&
      run.head_branch === game.pr.head.ref;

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
        const failure = await fetchCiFailure(game.repo, run, failedCheck.name);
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

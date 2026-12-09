import { api, apiPages, gh, repoName } from "./github.ts";
import { fetchBranchCiRuns, fetchMaintainerOwnedPaths, pollCi, validateOpenPr } from "./next-ci.ts";
import { buildDispatch, formatNextOutput, type Dispatch } from "./next-dispatch.ts";
import { formatHandoff } from "./next-format.ts";
import {
  decideNextStep,
  extractReviews,
  mentionsFromEnv,
  parseIssueDependencies,
  type IssueSnapshot,
  type Mentions,
  type NextDecision,
  type OpenPrEvaluation,
  type RawComment,
  type RawReview,
} from "./next-state.ts";
import { assertSlug, UsageError } from "./workspace.ts";

export const DEFAULT_CI_TIMEOUT_SECONDS = 20 * 60;
export const DEFAULT_CI_INTERVAL_SECONDS = 20;

export interface NextOptions {
  timeoutSeconds?: number | undefined;
  intervalSeconds?: number | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  now?: (() => number) | undefined;
  sleep?: ((ms: number) => Promise<void>) | undefined;
  onWait?: ((message: string) => void) | undefined;
}

export interface NextResult {
  decision: NextDecision;
  mentions: Mentions;
  handoff: string;
  dispatch: Dispatch | null;
  output: string;
}

interface PullSummary {
  number: number;
  state?: "open" | "closed" | undefined;
  merged_at?: string | null | undefined;
  head?: { ref?: string | undefined } | undefined;
}

function isNotFound(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const details = [
    error.message,
    "stderr" in error && typeof error.stderr === "string" ? error.stderr : "",
    "stdout" in error && typeof error.stdout === "string" ? error.stdout : "",
  ].join("\n");
  return /\bHTTP 404\b|"status":\s*"404"/.test(details);
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

async function fetchBranchSha(repo: string, slug: string): Promise<string> {
  try {
    const branch = await api<{ commit: { sha: string } }>(`repos/${repo}/branches/game/${slug}`);
    return branch.commit.sha;
  } catch (error: unknown) {
    if (isNotFound(error)) {
      throw new UsageError(
        `Branch game/${slug} does not exist on ${repo}. Create it first with skills/new-game.md.`,
      );
    }
    throw error;
  }
}

async function fetchExternalDeps(
  repo: string,
  issues: readonly IssueSnapshot[],
): Promise<Map<number, "open" | "closed">> {
  const known = new Set(issues.map((i) => i.number));
  const missing = new Set<number>();
  for (const issue of issues) {
    if (issue.state !== "open") continue;
    for (const dep of parseIssueDependencies(issue.body)) {
      if (!known.has(dep)) missing.add(dep);
    }
  }
  const external = new Map<number, "open" | "closed">();
  await Promise.all(
    [...missing].map(async (dep) => {
      try {
        const data = await api<{ state: "open" | "closed"; pull_request?: object }>(
          `repos/${repo}/issues/${dep}`,
        );
        external.set(dep, data.pull_request ? "open" : data.state);
      } catch (error: unknown) {
        if (isNotFound(error)) external.set(dep, "open");
        else throw error;
      }
    }),
  );
  return external;
}

async function waitAutoMergeIfApproved(params: {
  repo: string;
  prNumber: number;
  headSha: string;
  deadlineMs: number;
  intervalMs: number;
  now: () => number;
  sleep: (ms: number) => Promise<void>;
  onWait: (message: string) => void;
}): Promise<boolean> {
  const { repo, prNumber, headSha, deadlineMs, intervalMs, now, sleep, onWait } = params;
  for (;;) {
    const latest = await api<{
      state: "open" | "closed";
      merged: boolean;
      auto_merge?: object | null;
      head: { sha: string };
    }>(`repos/${repo}/pulls/${prNumber}`);
    if (latest.merged) return true;
    if (latest.state !== "open" || !latest.auto_merge || latest.head.sha !== headSha) return false;
    const remaining = deadlineMs - now();
    if (remaining <= 0) return false;
    onWait(`Waiting for GitHub auto-merge on PR #${prNumber} @ ${headSha.slice(0, 7)}...`);
    await sleep(Math.min(intervalMs, remaining));
  }
}

export async function runNext(slug: string, options: NextOptions = {}): Promise<NextResult> {
  assertSlug(slug);
  const timeoutSec = options.timeoutSeconds ?? DEFAULT_CI_TIMEOUT_SECONDS;
  const intervalSec = options.intervalSeconds ?? DEFAULT_CI_INTERVAL_SECONDS;
  if (!Number.isFinite(timeoutSec) || timeoutSec < 0) {
    throw new UsageError("--timeout must be a non-negative number of seconds.");
  }
  if (!Number.isFinite(intervalSec) || intervalSec <= 0) {
    throw new UsageError("--interval must be a positive number of seconds.");
  }
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? defaultSleep;
  const onWait =
    options.onWait ??
    ((msg: string) => {
      process.stderr.write(`${msg}\n`);
    });

  const repo = await repoName();
  const label = encodeURIComponent(`game:${slug}`);
  const base = encodeURIComponent(`game/${slug}`);

  interface RawIssue {
    number: number;
    title: string;
    state: "open" | "closed";
    body: string | null;
    html_url?: string;
    pull_request?: object;
  }
  const [initialBranchSha, rawIssues, gamePulls] = await Promise.all([
    fetchBranchSha(repo, slug),
    apiPages<RawIssue>(`repos/${repo}/issues?labels=${label}&state=all`),
    apiPages<PullSummary>(`repos/${repo}/pulls?state=all&base=${base}`),
  ]);
  let gameBranchSha = initialBranchSha;

  const issues: IssueSnapshot[] = rawIssues
    .filter((item) => !item.pull_request)
    .map((item) => ({
      number: item.number,
      title: item.title,
      state: item.state,
      body: item.body,
      url: item.html_url ?? `https://github.com/${repo}/issues/${item.number}`,
    }));

  const issuesWithPriorPrs = new Set<number>();
  const mergedIssueNumbers = new Set<number>();
  for (const pr of gamePulls) {
    const ref = pr.head?.ref ?? "";
    const issueNum = Number(/^issue\/([1-9]\d*)-/.exec(ref)?.[1] ?? "0");
    if (issueNum > 0) {
      if (pr.state === "closed") issuesWithPriorPrs.add(issueNum);
      if (pr.merged_at) mergedIssueNumbers.add(issueNum);
    }
  }

  for (const issue of issues) {
    if (issue.state === "open" && mergedIssueNumbers.has(issue.number)) {
      await gh("issue", "close", String(issue.number), "--repo", repo);
      issue.state = "closed";
    }
  }

  let openPrNumbers = gamePulls
    .filter((p) => (p.state ?? "open") === "open")
    .map((p) => p.number)
    .sort((a, b) => a - b);

  let openPr: OpenPrEvaluation | null = null;
  let externalIssueStates: Map<number, "open" | "closed"> | undefined;
  const issueCommentsByNumber = new Map<number, readonly RawComment[]>();
  const configuredReviewer = env.FACTORY_REVIEWER_LOGIN?.trim().toLowerCase() ?? "";

  if (openPrNumbers.length === 1 && openPrNumbers[0] !== undefined) {
    const startDeadline = now() + timeoutSec * 1000;
    const validated = await validateOpenPr(repo, openPrNumbers[0], issues);
    if (!validated.ok) {
      const inv = validated.invalid;
      const [prComments, issueComments, ciRuns] = await Promise.all([
        apiPages<RawComment>(`repos/${repo}/issues/${inv.number}/comments`),
        inv.issue !== null
          ? apiPages<RawComment>(`repos/${repo}/issues/${inv.issue}/comments`)
          : Promise.resolve([] as RawComment[]),
        inv.headRef ? fetchBranchCiRuns(repo, inv.headRef) : Promise.resolve([]),
      ]);
      openPr = { ...inv, prComments, issueComments, ciRuns };
    } else {
      const polled = await pollCi(
        validated.game,
        issues,
        timeoutSec * 1000,
        intervalSec * 1000,
        now,
        sleep,
        onWait,
      );
      if (!polled.ok) {
        const inv = polled.invalid;
        const [prComments, issueComments, ciRuns] = await Promise.all([
          apiPages<RawComment>(`repos/${repo}/issues/${inv.number}/comments`),
          inv.issue !== null
            ? apiPages<RawComment>(`repos/${repo}/issues/${inv.issue}/comments`)
            : Promise.resolve([] as RawComment[]),
          inv.headRef ? fetchBranchCiRuns(repo, inv.headRef) : Promise.resolve([]),
        ]);
        openPr = { ...inv, prComments, issueComments, ciRuns };
      } else {
        const { game, ci } = polled;
        const [reviews, prComments, issueComments, ciRuns] = await Promise.all([
          apiPages<RawReview>(`repos/${repo}/pulls/${game.number}/reviews`),
          apiPages<RawComment>(`repos/${repo}/issues/${game.number}/comments`),
          apiPages<RawComment>(`repos/${repo}/issues/${game.issue}/comments`),
          fetchBranchCiRuns(repo, game.pr.head.ref),
        ]);

        const isReviewer = (login: string): boolean =>
          configuredReviewer !== ""
            ? login.toLowerCase() === configuredReviewer
            : login.toLowerCase() !== game.pr.user.login.toLowerCase();
        const latestReview = extractReviews(
          reviews,
          isReviewer,
          `https://github.com/${repo}/pull/${game.number}`,
        ).at(-1);
        const approvedOnHead =
          ci.status === "green" &&
          latestReview?.kind === "APPROVED" &&
          latestReview.commitId === game.pr.head.sha.toLowerCase();
        // Lockfile and locked game files need the maintainer's review, so auto-merge cannot land.
        const maintainerPaths = approvedOnHead
          ? await fetchMaintainerOwnedPaths(repo, game.number)
          : [];

        if (approvedOnHead && maintainerPaths.length === 0 && game.pr.auto_merge) {
          const merged = await waitAutoMergeIfApproved({
            repo,
            prNumber: game.number,
            headSha: game.pr.head.sha,
            deadlineMs: startDeadline,
            intervalMs: intervalSec * 1000,
            now,
            sleep,
            onWait,
          });
          if (merged) {
            const targetIssue = issues.find((i) => i.number === game.issue);
            if (!targetIssue || targetIssue.state === "open") {
              await gh("issue", "close", String(game.issue), "--repo", repo);
              if (targetIssue) targetIssue.state = "closed";
            }
            gameBranchSha = await fetchBranchSha(repo, slug);
            openPrNumbers = [];
          }
        }

        if (openPrNumbers.length === 1) {
          openPr = {
            valid: true,
            number: game.number,
            url: `https://github.com/${repo}/pull/${game.number}`,
            sha: game.pr.head.sha,
            headRef: game.pr.head.ref,
            issue: game.issue,
            issueUrl: `https://github.com/${repo}/issues/${game.issue}`,
            authorLogin: game.pr.user.login,
            autoMergeEnabled: Boolean(game.pr.auto_merge),
            maintainerOwnedPaths: maintainerPaths,
            ci,
            ciRuns,
            reviews,
            prComments,
            issueComments,
          };
        }
      }
    }
  }

  if (openPrNumbers.length === 0) {
    externalIssueStates = await fetchExternalDeps(repo, issues);
    const stateMap = new Map<number, "open" | "closed">(externalIssueStates);
    for (const issue of issues) stateMap.set(issue.number, issue.state);
    const ready = [...issues]
      .filter((i) => i.state === "open")
      .sort((a, b) => a.number - b.number)
      .find((i) =>
        parseIssueDependencies(i.body).every((d) => d !== i.number && stateMap.get(d) === "closed"),
      );
    if (ready) {
      issueCommentsByNumber.set(
        ready.number,
        await apiPages<RawComment>(`repos/${repo}/issues/${ready.number}/comments`),
      );
    }
  }

  const decision = decideNextStep({
    repo,
    slug,
    gameBranchSha,
    gameBranchUrl: `https://github.com/${repo}/tree/game/${slug}`,
    issues,
    externalIssueStates,
    issueCommentsByNumber,
    issuesWithPriorPrs,
    openPrCount: openPrNumbers.length,
    openPrNumbers,
    openPr,
    configuredReviewerLogin: env.FACTORY_REVIEWER_LOGIN ?? null,
  });
  const mentions = mentionsFromEnv(env);
  const handoff = formatHandoff(decision, mentions);
  const dispatch = buildDispatch(decision, mentions);
  const output = formatNextOutput(decision, mentions);
  return { decision, mentions, handoff, dispatch, output };
}

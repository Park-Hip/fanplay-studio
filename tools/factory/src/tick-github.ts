import { headCiRunsEndpoint, selectLatestCiRun } from "./game-pr.ts";
import { api, apiPages, gh, repoName } from "./github.ts";
import {
  fetchBranchCiRuns,
  fetchCiFailure,
  fetchMaintainerOwnedPaths,
  runForFailedCheck,
  validateOpenPr,
  type PrCheck,
  type WorkflowRun,
} from "./next-ci.ts";
import {
  countConsecutiveCiFailures,
  decideNextStep,
  extractLatestBlocked,
  extractLatestDiagnosis,
  extractReviews,
  parseIssueDependencies,
  type CiOutcome,
  type IssueSnapshot,
  type NextDecision,
  type OpenPrEvaluation,
  type PriorDispatchRecord,
  type RawComment,
  type RawReview,
} from "./next-state.ts";
import { SLUG_PATTERN, UsageError } from "./workspace.ts";

/** Grace window for GitHub auto-merge to complete squash merge right after APPROVED + green CI. */
const AUTO_MERGE_GRACE_MS = 3 * 60_000;

interface RawIssue {
  number: number;
  title: string;
  state: "open" | "closed";
  body: string | null;
  labels?: { name?: string | undefined }[] | undefined;
  html_url?: string | undefined;
  pull_request?: object | undefined;
}

interface PullSummary {
  number: number;
  state?: "open" | "closed" | undefined;
  body?: string | null | undefined;
  merged_at?: string | null | undefined;
  base?: { ref?: string | undefined } | undefined;
  head?: { ref?: string | undefined; sha?: string | undefined } | undefined;
}

interface PullDetail {
  state: "open" | "closed";
  merged: boolean;
  mergeable?: boolean | null | undefined;
  mergeable_state?: string | undefined;
  auto_merge?: object | null | undefined;
  head: { sha: string };
}

export type TickGithubInspection =
  | { kind: "done"; closedIssues: number[]; reason: string }
  | { kind: "ci_pending"; closedIssues: number[]; reason: string }
  | {
      kind: "ready";
      decision: NextDecision;
      lastEventId: string;
      closedIssues: number[];
    };

function isNotFound(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const details = [
    error.message,
    "stderr" in error && typeof error.stderr === "string" ? error.stderr : "",
    "stdout" in error && typeof error.stdout === "string" ? error.stdout : "",
  ].join("\n");
  return /\bHTTP 404\b|"status":\s*"404"/.test(details);
}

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

function extractPrLinkedIssue(pr: PullSummary): number {
  const ref = pr.head?.ref ?? "";
  const branchNum = Number(/^issue\/([1-9]\d*)(?:-|$)/.exec(ref)?.[1] ?? "0");
  if (branchNum > 0) return branchNum;
  const bodyNum = Number(/(?:Refs|Closes)\s+#([1-9]\d*)\b/i.exec(pr.body ?? "")?.[1] ?? "0");
  return bodyNum > 0 ? bodyNum : 0;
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

async function hasExistingMainShipPr(
  repo: string,
  slug: string,
  gameBranchSha: string,
): Promise<boolean> {
  const owner = repo.split("/")[0] ?? "";
  const headQuery = owner !== "" ? `&head=${encodeURIComponent(`${owner}:game/${slug}`)}` : "";
  const mainPulls = await apiPages<PullSummary>(
    `repos/${repo}/pulls?state=all&base=main${headQuery}`,
  );
  return mainPulls.some((pr) => {
    if (pr.head?.ref !== undefined && pr.head.ref !== `game/${slug}`) return false;
    if (pr.merged_at) return true;
    return (pr.state ?? "open") === "open" && pr.head?.sha === gameBranchSha;
  });
}

async function inspectHeadCiOnce(params: {
  repo: string;
  prNumber: number;
  headSha: string;
  headRef: string;
}): Promise<
  { kind: "pending"; reason: string } | { kind: "completed"; ci: CiOutcome; runId: number | null }
> {
  const { repo, prNumber, headSha, headRef } = params;
  const { workflow_runs } = await api<{ workflow_runs: WorkflowRun[] }>(
    headCiRunsEndpoint(repo, headSha, headRef),
  );
  const run = selectLatestCiRun(workflow_runs, headSha, headRef);
  const completed =
    run !== undefined &&
    (run.status === undefined || run.status === "completed") &&
    run.conclusion !== null;

  if (!completed) {
    return {
      kind: "pending",
      reason: `CI on PR #${prNumber} @ ${headSha.slice(0, 7)} is still pending or in_progress.`,
    };
  }

  const runId = run.id ?? null;
  if (run.conclusion !== "success") {
    const failure = await fetchCiFailure(repo, run);
    return {
      kind: "completed",
      ci: { status: "red", ...failure, runUrl: run.html_url },
      runId,
    };
  }

  const checksOut = await gh(
    "pr",
    "checks",
    String(prNumber),
    "--repo",
    repo,
    "--json",
    "name,state,link,bucket",
  );
  const checks = JSON.parse(checksOut) as PrCheck[];
  const failedCheck = checks.find((c) => c.bucket === "fail" || c.bucket === "cancel");
  if (failedCheck) {
    const failure = await fetchCiFailure(
      repo,
      await runForFailedCheck(repo, run, failedCheck, headSha),
      failedCheck.name,
    );
    return {
      kind: "completed",
      ci: {
        status: "red",
        jobName: failedCheck.name,
        logLines: failure.logLines,
        runUrl: failedCheck.link || run.html_url,
      },
      runId,
    };
  }

  const pending = checks.some((c) => c.bucket !== "pass" && c.bucket !== "skipping");
  const hasCheckJob = checks.some(
    (c) => c.name === "check" && c.state === "SUCCESS" && c.link.startsWith(`${run.html_url}/job/`),
  );
  if (pending || !hasCheckJob) {
    return {
      kind: "pending",
      reason: `Checks on PR #${prNumber} @ ${headSha.slice(0, 7)} are still propagating.`,
    };
  }

  return { kind: "completed", ci: { status: "green", runUrl: run.html_url }, runId };
}

function deriveLastEventId(params: {
  decision: NextDecision;
  openPr: OpenPrEvaluation | null;
  ciRunId: number | null;
  configuredReviewer: string;
  issueCommentsByNumber: ReadonlyMap<number, readonly RawComment[]>;
  latestMergedPrNumber: number;
  openPrNumbers: readonly number[];
  issues: readonly IssueSnapshot[];
}): string {
  const { decision, openPr, ciRunId, configuredReviewer } = params;
  const matcher =
    (authorLogin?: string) =>
    (login: string): boolean => {
      const lower = login.toLowerCase();
      if (configuredReviewer !== "") return lower === configuredReviewer;
      return authorLogin ? lower !== authorLogin.toLowerCase() : false;
    };

  if (!openPr) {
    if (decision.action === "SHIP_GAME") {
      return params.latestMergedPrNumber > 0
        ? `pr-${params.latestMergedPrNumber}`
        : `branch-${decision.sha.slice(0, 12)}`;
    }
    if (decision.action === "BUILD_ISSUE" && decision.issue !== null) {
      const comments = params.issueCommentsByNumber.get(decision.issue) ?? [];
      const diag = extractLatestDiagnosis(
        [],
        comments,
        matcher(),
        decision.targetUrl,
        decision.targetUrl,
      );
      return decision.diagnosisUrl && diag
        ? `comment-${diag.comment.id}`
        : `issue-${decision.issue}`;
    }
    if (params.openPrNumbers.length > 1) {
      return `prs-${params.openPrNumbers.join("-")}`;
    }
    if (decision.issue !== null) {
      const comments = params.issueCommentsByNumber.get(decision.issue) ?? [];
      const blocked = extractLatestBlocked(
        [],
        comments,
        matcher(),
        decision.targetUrl,
        decision.targetUrl,
        null,
      );
      if (blocked && decision.commentUrl === blocked.url) return `comment-${blocked.comment.id}`;
    }
    const openNums = params.issues
      .filter((i) => i.state === "open")
      .map((i) => i.number)
      .sort((a, b) => a - b);
    return `issues-${openNums.join("-") || "0"}`;
  }

  const isReviewer = matcher(openPr.authorLogin);
  const prComments = openPr.prComments ?? [];
  const issueComments = openPr.issueComments ?? [];
  const issueUrl = openPr.issueUrl ?? openPr.url;
  const diagnosis = extractLatestDiagnosis(
    prComments,
    issueComments,
    isReviewer,
    openPr.url,
    issueUrl,
  );
  const blocked = extractLatestBlocked(
    prComments,
    issueComments,
    isReviewer,
    openPr.url,
    issueUrl,
    openPr.sha,
    openPr.headCommitMs,
  );
  const ciStats = countConsecutiveCiFailures(openPr.ciRuns ?? []);
  const reviews = openPr.valid ? extractReviews(openPr.reviews, isReviewer, openPr.url) : [];
  const latestReview = reviews.at(-1);

  switch (decision.action) {
    case "REVIEW_PR":
      return ciRunId !== null ? `run-${ciRunId}` : `sha-${openPr.sha.slice(0, 12)}`;
    case "FIX_PR":
      if (decision.diagnosisUrl && diagnosis) return `comment-${diagnosis.comment.id}`;
      if (ciStats.latestFailedId > 0) return `run-${ciStats.latestFailedId}`;
      return `pr-${openPr.number}`;
    case "FIX_CI":
      if (decision.diagnosisUrl && diagnosis) return `comment-${diagnosis.comment.id}`;
      if (ciRunId !== null) return `run-${ciRunId}`;
      if (ciStats.latestFailedId > 0) return `run-${ciStats.latestFailedId}`;
      return `sha-${openPr.sha.slice(0, 12)}`;
    case "FIX_REVIEW":
      if (decision.diagnosisUrl && diagnosis) return `comment-${diagnosis.comment.id}`;
      if (latestReview) return `review-${latestReview.review.id}`;
      return `pr-${openPr.number}`;
    case "DIAGNOSE":
      if (decision.verdict === "BLOCKED" && blocked) return `comment-${blocked.comment.id}`;
      if (latestReview && decision.commentUrl === latestReview.url) {
        return `review-${latestReview.review.id}`;
      }
      if (ciRunId !== null) return `run-${ciRunId}`;
      if (ciStats.latestFailedId > 0) return `run-${ciStats.latestFailedId}`;
      return `pr-${openPr.number}`;
    case "ESCALATE_HUMAN":
      if (blocked && decision.commentUrl === blocked.url) return `comment-${blocked.comment.id}`;
      if (latestReview && decision.commentUrl === latestReview.url) {
        return `review-${latestReview.review.id}`;
      }
      if (ciRunId !== null) return `run-${ciRunId}`;
      if (ciStats.latestFailedId > 0) return `run-${ciStats.latestFailedId}`;
      return `pr-${openPr.number}`;
    default:
      return `pr-${openPr.number}`;
  }
}

export async function inspectTickGithub(
  slug: string,
  options: {
    env?: NodeJS.ProcessEnv | undefined;
    dryRun?: boolean | undefined;
    now?: (() => number) | undefined;
    priorDispatches?: readonly PriorDispatchRecord[] | undefined;
  } = {},
): Promise<TickGithubInspection> {
  const env = options.env ?? process.env;
  const dryRun = options.dryRun === true;
  const now = options.now ?? Date.now;
  const configuredReviewer = env.FACTORY_REVIEWER_LOGIN?.trim().toLowerCase() ?? "";

  const repo = await repoName();
  const label = encodeURIComponent(`game:${slug}`);
  const base = encodeURIComponent(`game/${slug}`);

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
  let latestMergedPrNumber = 0;
  for (const pr of gamePulls) {
    const issueNum = extractPrLinkedIssue(pr);
    if (issueNum > 0) {
      if (pr.state === "closed") issuesWithPriorPrs.add(issueNum);
      if (pr.merged_at) mergedIssueNumbers.add(issueNum);
    }
    if (pr.merged_at && pr.number > latestMergedPrNumber) {
      latestMergedPrNumber = pr.number;
    }
  }

  const closedIssues: number[] = [];
  const closeIssueIfOpen = async (issueNumber: number): Promise<void> => {
    const found = issues.find((i) => i.number === issueNumber);
    if (found && found.state !== "open") return;
    if (!dryRun) {
      await gh("issue", "close", String(issueNumber), "--repo", repo);
    }
    if (found) found.state = "closed";
    if (!closedIssues.includes(issueNumber)) closedIssues.push(issueNumber);
  };

  for (const issue of issues) {
    if (issue.state === "open" && mergedIssueNumbers.has(issue.number)) {
      await closeIssueIfOpen(issue.number);
    }
  }

  let openPrNumbers = gamePulls
    .filter((p) => (p.state ?? "open") === "open")
    .map((p) => p.number)
    .sort((a, b) => a - b);

  let openPr: OpenPrEvaluation | null = null;
  let ciRunId: number | null = null;
  let externalIssueStates: Map<number, "open" | "closed"> | undefined;
  const issueCommentsByNumber = new Map<number, readonly RawComment[]>();

  if (openPrNumbers.length === 1 && openPrNumbers[0] !== undefined) {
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
    } else if (validated.game.pr.merged) {
      await closeIssueIfOpen(validated.game.issue);
      latestMergedPrNumber = Math.max(latestMergedPrNumber, validated.game.number);
      gameBranchSha = await fetchBranchSha(repo, slug);
      openPrNumbers = [];
    } else {
      const { game } = validated;
      const ciSnap = await inspectHeadCiOnce({
        repo,
        prNumber: game.number,
        headSha: game.pr.head.sha,
        headRef: game.pr.head.ref,
      });
      if (ciSnap.kind === "pending") {
        return { kind: "ci_pending", closedIssues, reason: ciSnap.reason };
      }
      ciRunId = ciSnap.runId;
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
        ciSnap.ci.status === "green" &&
        latestReview?.kind === "APPROVED" &&
        latestReview.commitId === game.pr.head.sha.toLowerCase();
      // Lockfile and locked game files need the maintainer's review, so auto-merge cannot land.
      const maintainerPaths = approvedOnHead
        ? await fetchMaintainerOwnedPaths(repo, game.number)
        : [];

      if (approvedOnHead && maintainerPaths.length === 0 && Boolean(game.pr.auto_merge)) {
        const latestPr = await api<PullDetail>(`repos/${repo}/pulls/${game.number}`);
        if (latestPr.merged) {
          await closeIssueIfOpen(game.issue);
          latestMergedPrNumber = Math.max(latestMergedPrNumber, game.number);
          gameBranchSha = await fetchBranchSha(repo, slug);
          openPrNumbers = [];
        } else if (
          latestPr.state === "open" &&
          Boolean(latestPr.auto_merge) &&
          latestPr.mergeable !== false &&
          latestPr.mergeable_state !== "dirty" &&
          Number.isFinite(latestReview.timestampMs) &&
          now() - latestReview.timestampMs >= 0 &&
          now() - latestReview.timestampMs < AUTO_MERGE_GRACE_MS
        ) {
          return {
            kind: "ci_pending",
            closedIssues,
            reason: `PR #${game.number} @ ${game.pr.head.sha.slice(0, 7)} is APPROVED with auto-merge enabled; waiting for GitHub squash merge.`,
          };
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
          ci: ciSnap.ci,
          ciRuns,
          reviews,
          prComments,
          issueComments,
        };
      }
    }
  }

  if (openPrNumbers.length === 0) {
    if (issues.length === 0) {
      return {
        kind: "done",
        closedIssues,
        reason: `Branch game/${slug} has no issues labeled game:${slug} yet.`,
      };
    }
    const openIssues = issues.filter((i) => i.state === "open");
    if (openIssues.length === 0 && (await hasExistingMainShipPr(repo, slug, gameBranchSha))) {
      return {
        kind: "done",
        closedIssues,
        reason: `All issues for ${slug} are closed and ship PR into main already exists.`,
      };
    }
    if (openIssues.length > 0) {
      externalIssueStates = await fetchExternalDeps(repo, issues);
      const stateMap = new Map<number, "open" | "closed">(externalIssueStates);
      for (const issue of issues) stateMap.set(issue.number, issue.state);
      const ready = [...openIssues]
        .sort((a, b) => a.number - b.number)
        .find((i) =>
          parseIssueDependencies(i.body).every(
            (d) => d !== i.number && stateMap.get(d) === "closed",
          ),
        );
      if (ready) {
        issueCommentsByNumber.set(
          ready.number,
          await apiPages<RawComment>(`repos/${repo}/issues/${ready.number}/comments`),
        );
      }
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
    priorDispatches: options.priorDispatches,
    openPrCount: openPrNumbers.length,
    openPrNumbers,
    openPr,
    configuredReviewerLogin: env.FACTORY_REVIEWER_LOGIN ?? null,
  });

  const lastEventId = deriveLastEventId({
    decision,
    openPr,
    ciRunId,
    configuredReviewer,
    issueCommentsByNumber,
    latestMergedPrNumber,
    openPrNumbers,
    issues,
  });

  return { kind: "ready", decision, lastEventId, closedIssues };
}

/**
 * Discovers active `game/<slug>` branches for `pnpm factory tick --all`.
 * Skips `_policy-test` and already-shipped games that have zero open issues or PRs.
 */
export async function discoverActiveGameSlugs(): Promise<string[]> {
  const repo = await repoName();
  const [branches, mainPulls, openIssues, openPulls] = await Promise.all([
    apiPages<{ name: string; commit: { sha: string } }>(`repos/${repo}/branches`),
    apiPages<PullSummary>(`repos/${repo}/pulls?state=all&base=main`),
    apiPages<RawIssue>(`repos/${repo}/issues?state=open`),
    apiPages<PullSummary>(`repos/${repo}/pulls?state=open`),
  ]);

  const gameBranches = new Map<string, string>();
  for (const b of branches) {
    if (!b.name.startsWith("game/")) continue;
    const slug = b.name.slice("game/".length);
    if (SLUG_PATTERN.test(slug) && slug.length >= 3 && slug.length <= 40) {
      gameBranches.set(slug, b.commit.sha);
    }
  }

  const slugsWithOpenWork = new Set<string>();
  for (const issue of openIssues) {
    if (issue.pull_request) continue;
    for (const lbl of issue.labels ?? []) {
      const name = lbl.name ?? "";
      if (name.startsWith("game:")) {
        slugsWithOpenWork.add(name.slice("game:".length));
      }
    }
  }
  for (const pr of openPulls) {
    const baseRef = pr.base?.ref ?? "";
    if (baseRef.startsWith("game/")) {
      slugsWithOpenWork.add(baseRef.slice("game/".length));
    }
  }

  const active: string[] = [];
  for (const [slug, branchSha] of gameBranches) {
    if (slugsWithOpenWork.has(slug)) {
      active.push(slug);
      continue;
    }
    const shippedOrOpenToMain = mainPulls.some((pr) => {
      if (pr.head?.ref !== `game/${slug}`) return false;
      if (pr.merged_at) return true;
      return (pr.state ?? "open") === "open" && pr.head.sha === branchSha;
    });
    if (!shippedOrOpenToMain) {
      active.push(slug);
    }
  }

  return active.sort();
}

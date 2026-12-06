import { api, apiPages, repoName } from "./github.ts";
import type {
  GameGitHubData,
  RawReportComment,
  RawReportCommit,
  RawReportIssue,
  RawReportPr,
  RawReportReview,
  RawWorkflowRun,
} from "./report-types.ts";
import { assertSlug } from "./workspace.ts";

interface GhIssueItem {
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  created_at: string;
  closed_at: string | null;
  html_url?: string | undefined;
  user: { login: string };
  labels: { name: string }[];
  pull_request?: object | undefined;
}

interface GhPullSummary {
  number: number;
  base: { ref: string; sha: string };
  head: { ref: string; sha: string };
}

interface GhPullDetail {
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  draft?: boolean | undefined;
  merged: boolean;
  created_at: string;
  closed_at: string | null;
  merged_at: string | null;
  html_url?: string | undefined;
  user: { login: string };
  merged_by: { login: string } | null;
  base: { ref: string; sha: string };
  head: { ref: string; sha: string };
}

interface GhCommitItem {
  sha: string;
  author?: { login?: string | undefined } | null | undefined;
  commit: {
    author?: { name?: string | undefined; date?: string | undefined } | null | undefined;
    committer?: { date?: string | undefined } | null | undefined;
  };
}

function isGamePr(pr: GhPullSummary, slug: string): boolean {
  const gameBranch = `game/${slug}`;
  return pr.base.ref === gameBranch || (pr.head.ref === gameBranch && pr.base.ref === "main");
}

function isIssuePr(pr: GhPullDetail, slug: string): boolean {
  return pr.base.ref === `game/${slug}` && !pr.head.ref.startsWith("sync/");
}

function normalizeCommit(item: GhCommitItem): RawReportCommit | null {
  const date = item.commit.committer?.date ?? item.commit.author?.date;
  if (!date) return null;
  const author = item.author?.login ?? item.commit.author?.name ?? "unknown";
  return { sha: item.sha, date, author };
}

async function fetchBranchWorkflowRuns(repo: string, branch: string): Promise<RawWorkflowRun[]> {
  const pages = await api<{ workflow_runs: RawWorkflowRun[] }[]>(
    `repos/${repo}/actions/workflows/ci.yml/runs?branch=${encodeURIComponent(branch)}&per_page=100`,
    "--paginate",
    "--slurp",
  );
  return pages.flatMap((page) => page.workflow_runs);
}

export async function loadGameGitHubData(slug: string): Promise<GameGitHubData> {
  assertSlug(slug);
  const repo = await repoName();
  const owner = repo.split("/")[0] ?? "";
  const gameBranch = `game/${slug}`;
  const shipHead = owner !== "" ? `${owner}:${gameBranch}` : gameBranch;
  const label = encodeURIComponent(`game:${slug}`);

  const [rawIssues, gameBasePulls, shipPulls] = await Promise.all([
    apiPages<GhIssueItem>(`repos/${repo}/issues?labels=${label}&state=all`),
    apiPages<GhPullSummary>(`repos/${repo}/pulls?state=all&base=${encodeURIComponent(gameBranch)}`),
    apiPages<GhPullSummary>(
      `repos/${repo}/pulls?state=all&base=main&head=${encodeURIComponent(shipHead)}`,
    ),
  ]);

  const issueItems = rawIssues
    .filter((item) => !item.pull_request)
    .sort((a, b) => a.number - b.number);
  const issues: RawReportIssue[] = await Promise.all(
    issueItems.map(async (item) => ({
      ...item,
      comments: await apiPages<RawReportComment>(`repos/${repo}/issues/${item.number}/comments`),
    })),
  );

  const uniquePullMap = new Map<number, GhPullSummary>();
  for (const pr of [...gameBasePulls, ...shipPulls]) {
    if (isGamePr(pr, slug)) uniquePullMap.set(pr.number, pr);
  }
  const matchingPulls = [...uniquePullMap.values()].sort((a, b) => a.number - b.number);

  const prs: RawReportPr[] = await Promise.all(
    matchingPulls.map(async (summary) => {
      const [detail, comments] = await Promise.all([
        api<GhPullDetail>(`repos/${repo}/pulls/${summary.number}`),
        apiPages<RawReportComment>(`repos/${repo}/issues/${summary.number}/comments`),
      ]);
      const [rawCommits, reviews] = isIssuePr(detail, slug)
        ? await Promise.all([
            apiPages<GhCommitItem>(`repos/${repo}/pulls/${summary.number}/commits`),
            apiPages<RawReportReview>(`repos/${repo}/pulls/${summary.number}/reviews`),
          ])
        : [[], []];
      const commits = rawCommits
        .map(normalizeCommit)
        .filter((commit): commit is RawReportCommit => commit !== null);
      return { ...detail, commits, comments, reviews };
    }),
  );

  const branches = new Set<string>([
    gameBranch,
    ...prs.map((pr) => pr.head.ref),
    ...issues.map((issue) => `issue/${issue.number}-${slug}`),
  ]);
  const runArrays = await Promise.all(
    [...branches].map((branch) => fetchBranchWorkflowRuns(repo, branch)),
  );
  const runMap = new Map<number, RawWorkflowRun>();
  for (const run of runArrays.flat()) {
    runMap.set(run.id, run);
  }
  const workflowRuns = [...runMap.values()].sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id,
  );

  return { repo, slug, issues, prs, workflowRuns };
}

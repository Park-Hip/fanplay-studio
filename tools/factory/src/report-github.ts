import { api, apiPages, repoName } from "./github.ts";
import type {
  GameGitHubData,
  RawReportComment,
  RawReportCommit,
  RawReportIssue,
  RawReportPr,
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

async function apiQueryPages<T>(endpointWithQuery: string): Promise<T[]> {
  const pages = await api<T[][]>(`${endpointWithQuery}&per_page=100`, "--paginate", "--slurp");
  return pages.flat();
}

function isGamePr(pr: GhPullSummary, slug: string): boolean {
  const gameBranch = `game/${slug}`;
  return pr.base.ref === gameBranch || (pr.head.ref === gameBranch && pr.base.ref === "main");
}

function shouldLoadPrCommits(pr: GhPullDetail, slug: string): boolean {
  return pr.base.ref === `game/${slug}` && !pr.head.ref.startsWith("sync/");
}

function normalizeCommit(item: GhCommitItem): RawReportCommit | null {
  const date = item.commit.committer?.date ?? item.commit.author?.date;
  if (!date) return null;
  const author = item.author?.login ?? item.commit.author?.name ?? "unknown";
  return { sha: item.sha, date, author };
}

export async function loadGameGitHubData(slug: string): Promise<GameGitHubData> {
  assertSlug(slug);
  const repo = await repoName();
  const label = encodeURIComponent(`game:${slug}`);

  const [rawIssues, rawPulls, runPages] = await Promise.all([
    apiQueryPages<GhIssueItem>(`repos/${repo}/issues?labels=${label}&state=all`),
    apiQueryPages<GhPullSummary>(`repos/${repo}/pulls?state=all`),
    api<{ workflow_runs: RawWorkflowRun[] }[]>(
      `repos/${repo}/actions/workflows/ci.yml/runs?per_page=100`,
      "--paginate",
      "--slurp",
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

  const matchingPulls = rawPulls
    .filter((pr) => isGamePr(pr, slug))
    .sort((a, b) => a.number - b.number);

  const prs: RawReportPr[] = await Promise.all(
    matchingPulls.map(async (summary) => {
      const [detail, comments] = await Promise.all([
        api<GhPullDetail>(`repos/${repo}/pulls/${summary.number}`),
        apiPages<RawReportComment>(`repos/${repo}/issues/${summary.number}/comments`),
      ]);
      const rawCommits = shouldLoadPrCommits(detail, slug)
        ? await apiPages<GhCommitItem>(`repos/${repo}/pulls/${summary.number}/commits`)
        : [];
      const commits = rawCommits
        .map(normalizeCommit)
        .filter((commit): commit is RawReportCommit => commit !== null);
      return { ...detail, commits, comments };
    }),
  );

  const gameBranch = `game/${slug}`;
  const prBranches = new Set<string>([gameBranch, ...prs.map((pr) => pr.head.ref)]);
  const knownShas = new Set<string>();
  for (const pr of prs) {
    knownShas.add(pr.head.sha);
    for (const commit of pr.commits) knownShas.add(commit.sha);
  }

  const workflowRuns = runPages
    .flatMap((page) => page.workflow_runs)
    .filter(
      (run) =>
        prBranches.has(run.head_branch) ||
        run.head_branch.endsWith(`-${slug}`) ||
        knownShas.has(run.head_sha),
    )
    .sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id);

  return { repo, slug, issues, prs, workflowRuns };
}

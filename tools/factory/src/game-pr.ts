import { api, apiPages, gh, repoName } from "./github.ts";
import { readPrBody } from "./pr-body.ts";
import { assertSlug, UsageError } from "./workspace.ts";

interface PullRequest {
  body: string | null;
  html_url: string;
  state: "open" | "closed";
  draft: boolean;
  merged: boolean;
  changed_files: number;
  user: { login: string };
  base: { ref: string; sha: string; repo: { full_name: string } };
  head: { ref: string; sha: string; repo: { full_name: string } | null };
}

interface GameIssue {
  state: "open" | "closed";
  labels: { name: string }[];
  pull_request?: object;
}

export interface GamePr {
  repo: string;
  number: number;
  slug: string;
  issue: number;
  pr: PullRequest;
}

export async function loadGamePr(number: number): Promise<GamePr> {
  const repo = await repoName();
  const pr = await api<PullRequest>(`repos/${repo}/pulls/${number}`);
  if (!pr.base.ref.startsWith("game/")) {
    throw new UsageError("Only PRs into game/<slug> can use the game merge flow.");
  }
  const slug = pr.base.ref.slice("game/".length);
  assertSlug(slug);
  if (pr.base.repo.full_name !== repo || pr.head.repo?.full_name !== repo) {
    throw new UsageError("Game PRs must come from an issue branch in this repository.");
  }
  if (pr.draft || (pr.state !== "open" && !pr.merged)) {
    throw new UsageError("PR must be ready for review or already merged.");
  }
  const issue = readPrBody(pr.body ?? "", repo, slug, pr.head.sha);
  if (pr.head.ref !== `issue/${issue}-${slug}`) {
    throw new UsageError(`PR body must reference the issue in its branch name (${pr.head.ref}).`);
  }
  return { repo, number, slug, issue, pr };
}

export async function checkGameIssue(game: GamePr): Promise<GameIssue> {
  const issue = await api<GameIssue>(`repos/${game.repo}/issues/${game.issue}`);
  if (issue.pull_request || !issue.labels.some(({ name }) => name === `game:${game.slug}`)) {
    throw new UsageError(`Issue #${game.issue} must have the label game:${game.slug}.`);
  }
  if (!game.pr.merged && issue.state !== "open") {
    throw new UsageError(`Issue #${game.issue} must be open before merging.`);
  }
  return issue;
}

export async function checkGameFiles(game: GamePr): Promise<void> {
  interface File {
    filename: string;
    previous_filename?: string;
  }
  const files = await apiPages<File>(`repos/${game.repo}/pulls/${game.number}/files`);
  const paths = files.flatMap(({ filename, previous_filename }) =>
    previous_filename ? [filename, previous_filename] : [filename],
  );
  const outside = paths.find(
    (path) => path !== "pnpm-lock.yaml" && !path.startsWith(`games/${game.slug}/`),
  );
  if (files.length === 0 || files.length !== game.pr.changed_files || outside) {
    throw new UsageError(
      outside
        ? `Game PR changes a file outside its scope: ${outside}`
        : "Could not verify the complete PR file list.",
    );
  }
}

export async function checkGameCi(game: GamePr): Promise<void> {
  interface Runs {
    workflow_runs: { id: number }[];
  }
  interface Run {
    conclusion: string | null;
    head_sha: string;
    pull_requests: { number: number }[];
  }
  const sha = game.pr.head.sha;
  const branch = encodeURIComponent(game.pr.head.ref);
  const runs = await api<Runs>(
    `repos/${game.repo}/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${sha}&branch=${branch}&per_page=1`,
  );
  const id = runs.workflow_runs[0]?.id;
  const run = id ? await api<Run>(`repos/${game.repo}/actions/runs/${id}`) : undefined;
  if (
    run?.conclusion !== "success" ||
    run.head_sha !== sha ||
    !run.pull_requests.some(({ number }) => number === game.number)
  ) {
    throw new UsageError(`CI workflow must succeed on PR #${game.number} at ${sha}.`);
  }
  await gh("pr", "checks", String(game.number), "--repo", game.repo);
}

export async function checkReviewerVerdict(game: GamePr, reviewer: string): Promise<void> {
  interface Comment {
    id: number;
    body: string;
    user: { login: string };
  }
  const comments = await apiPages<Comment>(`repos/${game.repo}/issues/${game.number}/comments`);
  const latest = comments
    .filter(
      ({ body, user }) =>
        user.login.toLowerCase() === reviewer && body.trimStart().startsWith("VERDICT:"),
    )
    .sort((a, b) => b.id - a.id)[0];
  const lines = latest?.body.trimStart().split(/\r?\n/);
  if (
    lines?.[0]?.trimEnd() !== "VERDICT: PASS" ||
    lines[1]?.trimEnd() !== `SHA: ${game.pr.head.sha}`
  ) {
    throw new UsageError(`Latest verdict from ${reviewer} must be PASS on ${game.pr.head.sha}.`);
  }
}

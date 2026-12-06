import { api, apiPages, gh, repoName } from "./github.ts";
import { parsePrBody } from "./pr-body.ts";
import {
  checkDiffAdditions,
  collectSpecPaths,
  verifySpecFiles,
  type DiffFile,
  type TestReplacement,
} from "./test-gate.ts";
import { assertSlug, UsageError } from "./workspace.ts";

export interface GitHubTransport {
  api: typeof api;
  apiPages: typeof apiPages;
  gh: typeof gh;
  repoName: typeof repoName;
}

export const defaultGitHub = (): GitHubTransport => ({ api, apiPages, gh, repoName });
type Gh = GitHubTransport;

interface PullRequest {
  body: string | null;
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

export interface PullRequestFile extends DiffFile {
  previous_filename?: string;
  status?: string;
}

export interface GamePr {
  repo: string;
  number: number;
  slug: string;
  issue: number;
  replacedTests: TestReplacement[];
  pr: PullRequest;
}

export async function loadGamePr(number: number, client: Gh = defaultGitHub()): Promise<GamePr> {
  const repo = await client.repoName();
  const pr = await client.api<PullRequest>(`repos/${repo}/pulls/${number}`);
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
  const { issue, replacedTests } = parsePrBody(pr.body ?? "", repo, slug, pr.head.sha);
  if (pr.head.ref !== `issue/${issue}-${slug}`) {
    throw new UsageError(`PR body must reference the issue in its branch name (${pr.head.ref}).`);
  }
  return { repo, number, slug, issue, replacedTests, pr };
}

export async function checkGameIssue(
  game: GamePr,
  client: Gh = defaultGitHub(),
): Promise<GameIssue> {
  const issue = await client.api<GameIssue>(`repos/${game.repo}/issues/${game.issue}`);
  if (issue.pull_request || !issue.labels.some(({ name }) => name === `game:${game.slug}`)) {
    throw new UsageError(`Issue #${game.issue} must have the label game:${game.slug}.`);
  }
  if (!game.pr.merged && issue.state !== "open") {
    throw new UsageError(`Issue #${game.issue} must be open before merging.`);
  }
  return issue;
}

export async function checkGameFiles(
  game: GamePr,
  client: Gh = defaultGitHub(),
): Promise<PullRequestFile[]> {
  const files = await client.apiPages<PullRequestFile>(
    `repos/${game.repo}/pulls/${game.number}/files`,
  );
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
  return files;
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

async function readRepoFile(
  repo: string,
  filePath: string,
  ref: string,
  client: GitHubTransport,
): Promise<string | null> {
  interface RepoContent {
    type?: string;
    encoding?: string;
    content?: string;
  }
  try {
    const data = await client.api<RepoContent>(
      `repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(ref)}`,
    );
    if (data.type !== "file" || data.encoding !== "base64" || typeof data.content !== "string") {
      throw new UsageError(`Could not read ${filePath} at ${ref}.`);
    }
    return Buffer.from(data.content, "base64").toString("utf8");
  } catch (error: unknown) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export async function checkGameTests(
  game: GamePr,
  files?: readonly PullRequestFile[],
  client: GitHubTransport = defaultGitHub(),
): Promise<void> {
  const prFiles =
    files ??
    (await client.apiPages<PullRequestFile>(`repos/${game.repo}/pulls/${game.number}/files`));
  checkDiffAdditions(game.slug, prFiles);
  const specPaths = collectSpecPaths(game.slug, prFiles);
  const specs = await Promise.all(
    specPaths.map(async (specPath) => {
      const [baseSource, headSource] = await Promise.all([
        readRepoFile(game.repo, specPath, game.pr.base.sha, client),
        readRepoFile(game.repo, specPath, game.pr.head.sha, client),
      ]);
      return { path: specPath, baseSource, headSource };
    }),
  );
  verifySpecFiles(game.slug, specs, game.replacedTests);
}

export async function checkGamePr(
  number: number,
  client: Gh = defaultGitHub(),
): Promise<{ issue: number; base: string; sha: string }> {
  const game = await loadGamePr(number, client);
  if (game.pr.merged) throw new UsageError("The PR is already merged.");
  await checkGameIssue(game, client);
  const files = await checkGameFiles(game, client);
  await checkGameTests(game, files, client);
  await checkGameCi(game, client);
  return { issue: game.issue, base: game.pr.base.ref, sha: game.pr.head.sha };
}

export async function checkGameCi(game: GamePr, client: Gh = defaultGitHub()): Promise<void> {
  interface Run {
    conclusion: string | null;
    head_sha: string;
    head_branch: string;
    html_url: string;
  }
  interface Check {
    name: string;
    state: string;
    link: string;
    bucket: string;
  }
  const sha = game.pr.head.sha;
  const branch = encodeURIComponent(game.pr.head.ref);
  const {
    workflow_runs: [run],
  } = await client.api<{ workflow_runs: Run[] }>(
    `repos/${game.repo}/actions/workflows/ci.yml/runs?event=pull_request&head_sha=${sha}&branch=${branch}&per_page=1`,
  );
  if (
    run?.conclusion !== "success" ||
    run.head_sha !== sha ||
    run.head_branch !== game.pr.head.ref
  ) {
    throw new UsageError(`CI workflow must succeed on PR #${game.number} at ${sha}.`);
  }
  // GitHub may leave a run's pull_requests list empty. Match its job in the PR's own checks.
  const checks = JSON.parse(
    await client.gh(
      "pr",
      "checks",
      String(game.number),
      "--repo",
      game.repo,
      "--json",
      "name,state,link,bucket",
    ),
  ) as Check[];
  const blocked = checks.find(({ bucket }) => bucket !== "pass" && bucket !== "skipping");
  if (blocked)
    throw new UsageError(`Check ${blocked.name} is ${blocked.state} on PR #${game.number}.`);
  if (
    !checks.some(
      ({ name, state, link }) =>
        name === "check" && state === "SUCCESS" && link.startsWith(`${run.html_url}/job/`),
    )
  ) {
    throw new UsageError(
      `PR #${game.number} must have the successful check job from the CI run at ${sha}.`,
    );
  }
}

export async function checkReviewerVerdict(
  game: GamePr,
  reviewer: string,
  client: Gh = defaultGitHub(),
): Promise<void> {
  const comments = await client.apiPages<{ id: number; body: string; user: { login: string } }>(
    `repos/${game.repo}/issues/${game.number}/comments`,
  );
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

import {
  checkGameCi,
  checkGameFiles,
  checkGameIssue,
  checkGameTests,
  checkReviewerVerdict,
  defaultGitHub,
  loadGamePr,
  type GamePr,
  type GitHubTransport,
} from "./game-pr.ts";
import { UsageError } from "./workspace.ts";

function loginVariable(name: string): string {
  const login = process.env[name]?.trim().toLowerCase();
  if (!login)
    throw new UsageError(`Set ${name} to the authorized GitHub login in the bot environment.`);
  return login;
}

async function requireChief(
  game: GamePr,
  reviewer: string,
  client: GitHubTransport,
): Promise<void> {
  const chief = loginVariable("FACTORY_CHIEF_LOGIN");
  const [user, repo, gameRules, defaultRules] = await Promise.all([
    client.api<{ login: string }>("user"),
    client.api<{ default_branch: string; permissions: { admin: boolean; push: boolean } }>(
      `repos/${game.repo}`,
    ),
    rulesFor(game.repo, game.pr.base.ref, client),
    rulesFor(game.repo, "main", client),
  ]);
  if (
    user.login.toLowerCase() !== chief ||
    chief === reviewer ||
    !repo.permissions.push ||
    repo.permissions.admin
  ) {
    throw new UsageError(
      "Run as the configured non-admin Chief with a GitHub login separate from Reviewer.",
    );
  }
  const hasGameCi = gameRules.some(
    ({ type, parameters }) =>
      type === "required_status_checks" &&
      parameters?.required_status_checks?.some(
        ({ context, integration_id }) => context === "check" && integration_id === 15368,
      ),
  );
  if (
    !hasGameCi ||
    repo.default_branch !== "main" ||
    !defaultRules.some(({ type }) => type === "update")
  ) {
    throw new UsageError(
      "Enable required GitHub Actions CI on the game branch and restrict main updates to the maintainer before merging.",
    );
  }
}

function rulesFor(repo: string, branch: string, client: GitHubTransport) {
  interface Rule {
    type: string;
    parameters?: { required_status_checks?: { context: string; integration_id?: number }[] };
  }
  return client.api<Rule[]>(`repos/${repo}/rules/branches/${encodeURIComponent(branch)}`);
}

export async function mergeGamePr(
  number: number,
  apply: boolean,
  client: GitHubTransport = defaultGitHub(),
): Promise<void> {
  const game = await loadGamePr(number, client);
  const reviewer = loginVariable("FACTORY_REVIEWER_LOGIN");
  if (reviewer === game.pr.user.login.toLowerCase()) {
    throw new UsageError(
      "The configured Reviewer must use a different GitHub login from the PR author.",
    );
  }
  const issue = await checkGameIssue(game, client);
  const files = await checkGameFiles(game, client);
  await checkGameTests(game, files, client);
  await checkReviewerVerdict(game, reviewer, client);
  if (!game.pr.merged) await checkGameCi(game, client);
  const sha = game.pr.head.sha;
  const description = `PR #${number} @ ${sha} into ${game.pr.base.ref}, issue #${game.issue}`;
  if (!apply) {
    console.log(`${game.pr.merged ? "Already merged" : "Ready to merge"}: ${description}`);
    return;
  }

  await requireChief(game, reviewer, client);
  if (!game.pr.merged) {
    const current = await loadGamePr(number, client);
    if (
      current.pr.head.sha !== sha ||
      current.pr.base.ref !== game.pr.base.ref ||
      current.pr.base.sha !== game.pr.base.sha ||
      current.pr.body !== game.pr.body
    ) {
      throw new UsageError("PR changed during verification. Run the merge command again.");
    }
    if (!current.pr.merged) {
      await client.gh(
        "pr",
        "merge",
        String(number),
        "--repo",
        game.repo,
        "--squash",
        "--match-head-commit",
        sha,
      );
    }
  }
  const merged = await loadGamePr(number, client);
  if (
    !merged.pr.merged ||
    merged.pr.head.sha !== sha ||
    merged.pr.base.ref !== game.pr.base.ref ||
    merged.issue !== game.issue
  ) {
    throw new UsageError(
      "GitHub has not confirmed the expected merge. Check the PR and retry before closing the issue.",
    );
  }
  if (issue.state === "open") {
    await client.gh("issue", "close", String(game.issue), "--repo", game.repo);
  }
  console.log(`Merged: ${description}. Issue closed.`);
}

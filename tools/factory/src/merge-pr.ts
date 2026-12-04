import {
  checkGameCi,
  checkGameFiles,
  checkGameIssue,
  checkGameTests,
  checkReviewerVerdict,
  loadGamePr,
  type GamePr,
} from "./game-pr.ts";
import { api, gh } from "./github.ts";
import { UsageError } from "./workspace.ts";

function loginVariable(name: string): string {
  const login = process.env[name]?.trim().toLowerCase();
  if (!login)
    throw new UsageError(`Set ${name} to the authorized GitHub login in the bot environment.`);
  return login;
}

async function requireChief(game: GamePr, reviewer: string): Promise<void> {
  const chief = loginVariable("FACTORY_CHIEF_LOGIN");
  const [user, repo, gameRules, defaultRules] = await Promise.all([
    api<{ login: string }>("user"),
    api<{ default_branch: string; permissions: { admin: boolean; push: boolean } }>(
      `repos/${game.repo}`,
    ),
    rulesFor(game.repo, game.pr.base.ref),
    rulesFor(game.repo, "main"),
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

function rulesFor(repo: string, branch: string) {
  interface Rule {
    type: string;
    parameters?: { required_status_checks?: { context: string; integration_id?: number }[] };
  }
  return api<Rule[]>(`repos/${repo}/rules/branches/${encodeURIComponent(branch)}`);
}

export async function mergeGamePr(number: number, apply: boolean): Promise<void> {
  const game = await loadGamePr(number);
  const reviewer = loginVariable("FACTORY_REVIEWER_LOGIN");
  if (reviewer === game.pr.user.login.toLowerCase()) {
    throw new UsageError(
      "The configured Reviewer must use a different GitHub login from the PR author.",
    );
  }
  const issue = await checkGameIssue(game);
  const files = await checkGameFiles(game);
  await checkGameTests(game, files);
  await checkReviewerVerdict(game, reviewer);
  if (!game.pr.merged) await checkGameCi(game);
  const sha = game.pr.head.sha;
  const description = `PR #${number} @ ${sha} into ${game.pr.base.ref}, issue #${game.issue}`;
  if (!apply) {
    console.log(`${game.pr.merged ? "Already merged" : "Ready to merge"}: ${description}`);
    return;
  }

  await requireChief(game, reviewer);
  if (!game.pr.merged) {
    const current = await loadGamePr(number);
    if (
      current.pr.head.sha !== sha ||
      current.pr.base.ref !== game.pr.base.ref ||
      current.pr.base.sha !== game.pr.base.sha ||
      current.pr.body !== game.pr.body
    ) {
      throw new UsageError("PR changed during verification. Run the merge command again.");
    }
    if (!current.pr.merged) {
      await gh(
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
  const merged = await loadGamePr(number);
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
    await gh("issue", "close", String(game.issue), "--repo", game.repo);
  }
  console.log(`Merged: ${description}. Issue closed.`);
}

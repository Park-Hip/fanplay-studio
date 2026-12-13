import { mintInstallationToken } from "./github-app-token.ts";
import { createGitHubClient } from "./reviewer-github.ts";
import { runReview } from "./reviewer.ts";
import type { ReviewOptions, ReviewOutcome } from "./reviewer-types.ts";

export async function runReviewFromEnv(
  options: ReviewOptions,
  env: NodeJS.ProcessEnv = process.env,
): Promise<ReviewOutcome> {
  const repo = env.GITHUB_REPOSITORY ?? "";
  const clientId = env.APP_CLIENT_ID ?? "";
  const privateKey = env.APP_PRIVATE_KEY ?? "";
  const reviewerToken = env.REVIEWER_GH_TOKEN ?? "";
  if (!repo) throw new Error("GITHUB_REPOSITORY is required to run the reviewer");
  if (!clientId || !privateKey) {
    throw new Error("APP_CLIENT_ID and APP_PRIVATE_KEY are required to run the reviewer");
  }
  if (options.dryRun !== true && !reviewerToken) {
    throw new Error("REVIEWER_GH_TOKEN is required to post a review");
  }
  let mintedToken = "";
  const readToken = async (): Promise<string> => {
    if (!mintedToken) {
      const minted = await mintInstallationToken({
        clientId,
        privateKey,
        ownerRepo: repo,
        permissions: { contents: "read", "pull-requests": "read", actions: "read" },
      });
      mintedToken = minted.token;
    }
    return mintedToken;
  };
  const github = createGitHubClient({ repo, readToken, writeToken: reviewerToken });
  return runReview(options, {
    github,
    secretsToGuard: () => [privateKey, mintedToken, reviewerToken],
  });
}

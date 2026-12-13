import { readFile } from "node:fs/promises";
import path from "node:path";
import { mintInstallationToken, normalizePrivateKey } from "./github-app-token.ts";
import { RealPlannerGitHub } from "./planner-github.ts";
import { createPlannerModelCall } from "./planner-model.ts";
import { createRealScaffoldBranch } from "./planner-scaffold.ts";
import type { PlannerDeps } from "./planner-types.ts";
import { ROOT, UsageError } from "./workspace.ts";

/**
 * Builds the real Planner dependencies from the environment: mints the GitHub App
 * installation token, then binds GitHub, the Codex model call, the scaffold branch
 * step and the design-decisions defaults text. Token and key values never printed.
 */
export async function createPlannerDepsFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): Promise<PlannerDeps> {
  const clientId = env.APP_CLIENT_ID;
  const appSlug = env.APP_SLUG;
  const privateKeyRaw = env.APP_PRIVATE_KEY;
  const ownerRepo = env.GITHUB_REPOSITORY;
  const missing = [
    ["APP_CLIENT_ID", clientId],
    ["APP_SLUG", appSlug],
    ["APP_PRIVATE_KEY", privateKeyRaw],
    ["GITHUB_REPOSITORY", ownerRepo],
  ]
    .filter((entry) => !entry[1])
    .map((entry) => entry[0]);
  if (missing.length > 0 || !clientId || !appSlug || !privateKeyRaw || !ownerRepo) {
    throw new UsageError(
      `pnpm factory plan requires env: ${missing.length > 0 ? missing.join(", ") : "APP_CLIENT_ID, APP_SLUG, APP_PRIVATE_KEY, GITHUB_REPOSITORY"}.`,
    );
  }
  const privateKey = normalizePrivateKey(privateKeyRaw);
  const minted = await mintInstallationToken({
    clientId,
    privateKey,
    ownerRepo,
    permissions: { contents: "write", issues: "write" },
  });
  const secretsToGuard = [...new Set([minted.token, privateKey, privateKeyRaw])].filter(
    (secret) => secret.length > 0,
  );
  return {
    github: new RealPlannerGitHub({ token: minted.token, ownerRepo }),
    botLogin: `${appSlug}[bot]`,
    ownerRepo,
    callModel: createPlannerModelCall({ secretsToGuard }),
    scaffoldBranch: createRealScaffoldBranch({
      root: ROOT,
      ownerRepo,
      appToken: minted.token,
      appSlug,
    }),
    readDefaultsText: () =>
      readFile(path.join(ROOT, "factory", "raw", "small-game-design-decisions.md"), "utf8"),
    secretsToGuard,
  };
}

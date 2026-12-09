import { CONTRACT_WRAPPERS } from "./pr-policy.ts";

/**
 * Paths a bot cannot get merged on its own: `.github/CODEOWNERS` gives them to the maintainer
 * (ADR-010), so a PR touching one waits for the maintainer's Code Owner review even after CI is
 * green and the Reviewer approved. `codeowners.test.ts` keeps this list and CODEOWNERS in step.
 */

/** Files inside `games/<slug>/` that `pr-policy` locks and CODEOWNERS returns to the maintainer. */
export const MAINTAINER_GAME_FILES = [...CONTRACT_WRAPPERS, "readiness.allow.json"] as const;

export function isMaintainerOwnedPath(rawPath: string): boolean {
  const filePath = rawPath.replaceAll("\\", "/").replace(/^(?:\.\/)+/, "");
  const game = /^games\/[^/]+\/(.+)$/.exec(filePath)?.[1];
  if (game === undefined) return true;
  return (MAINTAINER_GAME_FILES as readonly string[]).includes(game);
}

/** The subset of `paths` (current and previous names) that only the maintainer can approve. */
export function maintainerOwnedPaths(paths: readonly string[]): string[] {
  return [...new Set(paths.filter(isMaintainerOwnedPath))].sort();
}

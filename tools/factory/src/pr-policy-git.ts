import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { assertSlug, UsageError } from "./workspace.ts";

/**
 * Read-only git access for `pr-policy`. The policy runs from the base branch, so the
 * pull request head is only ever data here: its content is read as git objects (`git show`,
 * `git diff`, `git ls-tree`) and never checked out, installed, built or imported.
 */

const exec = promisify(execFile);

export async function gitAt(cwd: string, args: readonly string[]): Promise<string> {
  const { stdout } = await exec("git", args, { cwd, maxBuffer: 32 * 1024 * 1024 });
  return stdout;
}

/**
 * `git diff` flags that keep a diff to plain text: no external diff or textconv program runs, and
 * a file with NUL bytes still shows its added lines instead of "Binary files differ".
 */
export const PLAIN_DIFF_FLAGS = [
  "--no-ext-diff",
  "--no-textconv",
  "--text",
  "--no-renames",
] as const;

export function assertSafeGitRef(label: string, ref: string): void {
  if (!ref || ref.startsWith("-") || /[\s\0]/.test(ref)) {
    throw new UsageError(`Invalid git ${label} ref "${ref}".`);
  }
}

/**
 * The remote-tracking ref holding the tip of the default branch (`main`) that the policy workflow
 * checked out. Only the maintainer can merge into it, so code read from it is trusted.
 */
export function trustedRefFor(defaultBranch = "main"): string {
  if (!/^[A-Za-z0-9._/-]+$/.test(defaultBranch) || defaultBranch.startsWith("-")) {
    throw new UsageError(`Invalid default branch name "${defaultBranch}".`);
  }
  return `refs/remotes/origin/${defaultBranch}`;
}

/**
 * Under `pull_request_target` the policy must run from the tip of the default branch, the same
 * commit the workflow checked out and recorded as `trustedRef`. If the working tree is anything
 * else (a PR head, a game branch, a moved ref) the gate would run code that nobody trusted, so it
 * refuses. A PR head or base is only ever read as git objects.
 */
export async function assertTrustedCheckout(cwd: string, trustedRef: string): Promise<void> {
  assertSafeGitRef("trusted", trustedRef);
  let tip: string;
  try {
    tip = (await gitAt(cwd, ["rev-parse", "--verify", `${trustedRef}^{commit}`])).trim();
  } catch {
    throw new UsageError(
      `Cannot read ${trustedRef}. The policy workflow must check out the default branch with full history.`,
    );
  }
  const head = (await gitAt(cwd, ["rev-parse", "HEAD"])).trim();
  if (head !== tip) {
    throw new UsageError(
      `Policy must run from the tip of ${trustedRef} (${tip}), but the working tree is at ${head}.`,
    );
  }
}

export async function resolveCompareBase(
  cwd: string,
  baseSha: string,
  headSha: string,
): Promise<string> {
  try {
    await gitAt(cwd, ["cat-file", "-e", `${baseSha}^{commit}`]);
    await gitAt(cwd, ["cat-file", "-e", `${headSha}^{commit}`]);
    const mb = (await gitAt(cwd, ["merge-base", baseSha, headSha])).trim();
    return mb || baseSha;
  } catch {
    throw new UsageError(
      `Cannot read commits ${baseSha}..${headSha} in local git repository. Fetch full history first.`,
    );
  }
}

export async function readGitFileOrNull(
  cwd: string,
  rev: string,
  filePath: string,
): Promise<string | null> {
  try {
    return await gitAt(cwd, ["show", `${rev}:${filePath}`]);
  } catch {
    return null;
  }
}

export async function listSpecPathsAtRev(
  cwd: string,
  rev: string,
  slug: string,
): Promise<string[]> {
  try {
    const out = await gitAt(cwd, [
      "ls-tree",
      "-r",
      "--name-only",
      "-z",
      rev,
      "--",
      `games/${slug}/e2e`,
    ]);
    return out
      .split("\0")
      .filter(
        (p) =>
          p.endsWith(".spec.ts") &&
          p !== `games/${slug}/e2e/contract.spec.ts` &&
          p !== `games/${slug}/e2e/playthrough.spec.ts`,
      );
  } catch {
    return [];
  }
}

function splitNames(out: string): string[] {
  return out.split("\0").filter((entry) => entry.length > 0);
}

/** Slug of the throwaway branch `game/_policy-test`, which has no game of its own. */
const POLICY_TEST_SLUG = "_policy-test";

/**
 * The game files a sync PR into `baseRef` must never touch: `games/<slug>/` for `game/<slug>`.
 * The policy-test branch has no game of its own, so it protects every game. Fails closed when
 * the slug cannot be derived.
 */
export function syncProtectedPrefix(baseRef: string): string {
  const slug = /^game\/([A-Za-z0-9._-]+)$/.exec(baseRef)?.[1];
  if (slug === undefined) {
    throw new UsageError(`Cannot derive the game of base branch "${baseRef}" for the sync PR.`);
  }
  if (slug === POLICY_TEST_SLUG) return "games/";
  assertSlug(slug);
  return `games/${slug}/`;
}

/**
 * A `sync/*` PR may only carry content from `main`. Every path it changes relative to
 * the game branch must be identical at the head and at the tip of `main` (deleted in both counts
 * as identical). Nothing under the target game (`protectedPrefix`) may change at all: its code
 * only moves through issue PRs, and main's copy can be older than the game branch's. Other games
 * may change, because merging main brings in whatever main changed there, as long as the content
 * is main's.
 */
export async function assertSyncOnlyFromMain(
  cwd: string,
  baseSha: string,
  headSha: string,
  mainRef: string,
  protectedPrefix: string,
): Promise<void> {
  if (!/^games\/(?:[A-Za-z0-9._-]+\/)?$/.test(protectedPrefix)) {
    throw new UsageError(`Invalid protected game path "${protectedPrefix}" for the sync PR.`);
  }
  assertSafeGitRef("main", mainRef);
  let mainTip: string;
  try {
    mainTip = (await gitAt(cwd, ["rev-parse", "--verify", `${mainRef}^{commit}`])).trim();
  } catch {
    throw new UsageError(
      `Cannot read ${mainRef} to verify the sync PR. Fetch main first (git fetch origin +refs/heads/main:${mainRef}).`,
    );
  }
  const compareBase = await resolveCompareBase(cwd, baseSha, headSha);
  const changed = splitNames(
    await gitAt(cwd, ["diff", ...PLAIN_DIFF_FLAGS, "--name-only", "-z", compareBase, headSha]),
  );
  const games = changed.filter((p) => p.startsWith(protectedPrefix));
  if (games.length > 0) {
    throw new UsageError(
      `Sync PR must not change game files of the target game (${games.slice(0, 5).join(", ")}); game code only changes through issue PRs.`,
    );
  }
  const differFromMain = new Set(
    splitNames(
      await gitAt(cwd, ["diff", ...PLAIN_DIFF_FLAGS, "--name-only", "-z", mainTip, headSha]),
    ),
  );
  const foreign = changed.filter((p) => differFromMain.has(p));
  if (foreign.length > 0) {
    throw new UsageError(
      `Sync PR carries content that is not on main (${foreign.slice(0, 5).join(", ")}). Merge the latest main into the sync branch and change nothing else.`,
    );
  }
}

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { UsageError } from "./workspace.ts";

/**
 * Read-only git access for `pr-policy`. The policy runs from the base branch (ADR-010), so the
 * pull request head is only ever data here: its content is read as git objects (`git show`,
 * `git diff`, `git ls-tree`) and never checked out, installed, built or imported.
 */

const exec = promisify(execFile);

export async function gitAt(cwd: string, args: readonly string[]): Promise<string> {
  const { stdout } = await exec("git", args, { cwd, maxBuffer: 32 * 1024 * 1024 });
  return stdout;
}

/** `git diff` flags that keep a diff to plain text: no external diff or textconv program runs. */
export const PLAIN_DIFF_FLAGS = ["--no-ext-diff", "--no-textconv", "--no-renames"] as const;

export function assertSafeGitRef(label: string, ref: string): void {
  if (!ref || ref.startsWith("-") || /[\s\0]/.test(ref)) {
    throw new UsageError(`Invalid git ${label} ref "${ref}".`);
  }
}

/**
 * Under `pull_request_target` the workflow must check out the base commit. If the working tree
 * is anything else (typically the PR head), the gate would run PR code and grade itself.
 */
export async function assertBaseCheckout(
  cwd: string,
  baseSha: string,
  headSha: string,
): Promise<void> {
  const tip = (await gitAt(cwd, ["rev-parse", "HEAD"])).trim();
  if (tip === headSha) {
    throw new UsageError(
      `Policy is running from the PR head ${headSha}. Check out the base commit ${baseSha} instead and fetch the head as git objects only (ADR-010).`,
    );
  }
  if (tip !== baseSha) {
    throw new UsageError(
      `Policy must run from the PR base commit ${baseSha}, but the working tree is at ${tip} (ADR-010).`,
    );
  }
}

export async function resolveCompareBase(
  cwd: string,
  baseSha: string,
  headSha: string,
): Promise<string> {
  try {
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
      .filter((p) => p.endsWith(".spec.ts") && p !== `games/${slug}/e2e/contract.spec.ts`);
  } catch {
    return [];
  }
}

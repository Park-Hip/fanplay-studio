import { cp, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { exec, tail } from "./exec.ts";
import { buildIdentity } from "./hash.ts";
import { ROOT, toPosix } from "./paths.ts";
import type { RunResult } from "./pipeline.ts";
import { prBody } from "./report.ts";

interface DeliverOptions {
  /** `owner/repo`, from `GITHUB_REPOSITORY` on Actions. */
  repo: string;
  /** Token that may push branches and open PRs (the GitHub App token on Actions). */
  token: string;
  pagesUrl: string;
  runUrl: string | undefined;
  issue: number | undefined;
}

export interface Delivery {
  branch: string;
  prUrl: string | undefined;
  previewUrl: string | undefined;
  problems: string[];
}

async function git(args: string[], cwd = ROOT): Promise<string> {
  const result = await exec("git", args, { cwd, shell: false });
  if (result.code !== 0)
    throw new Error(
      `git ${args[0] ?? ""} failed: ${tail(result, 8).replace(/x-access-token:[^@\s]+@/g, "")}`,
    );
  return result.stdout.trim();
}

function remote(options: DeliverOptions): string {
  return `https://x-access-token:${options.token}@github.com/${options.repo}.git`;
}

/**
 * Hands one finished lượt to people: the game on its own branch, a PR into main (a draft unless
 * the verdict is PASS) and, for a PASS, the exact verified build on the playtest site.
 */
export async function deliver(result: RunResult, options: DeliverOptions): Promise<Delivery> {
  const problems: string[] = [];
  const branch =
    options.issue === undefined
      ? `game/${result.slug}`
      : `idea/${String(options.issue)}-${result.slug}`;
  const gameRel = toPosix(path.relative(ROOT, result.gameDir));
  const title = result.title?.en ?? result.slug;

  await git(["switch", "-c", branch]);
  await git(["add", "--", gameRel, "pnpm-lock.yaml"]);
  await git([
    "commit",
    "-m",
    `Add ${title}${options.issue === undefined ? "" : ` (#${String(options.issue)})`}`,
  ]);
  await git(["push", remote(options), `HEAD:refs/heads/${branch}`]);

  let previewUrl: string | undefined;
  if (result.verdict === "PASS") {
    try {
      previewUrl = await publishPreview(result, options);
    } catch (error: unknown) {
      problems.push(
        `preview not published: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  let prUrl: string | undefined;
  const bodyDir = await mkdtemp(path.join(tmpdir(), "fanplay-pr-"));
  const bodyFile = path.join(bodyDir, "body.md");
  await writeFile(
    bodyFile,
    prBody(result, { previewUrl, runUrl: options.runUrl, issue: options.issue }),
  );
  const args = [
    "pr",
    "create",
    "--repo",
    options.repo,
    "--base",
    "main",
    "--head",
    branch,
    "--title",
    `${title}${result.verdict === "PASS" ? "" : ` (${result.verdict})`}`,
    "--body-file",
    bodyFile,
  ];
  if (result.verdict !== "PASS") args.push("--draft");
  const created = await exec("gh", args, {
    cwd: ROOT,
    env: { ...process.env, GH_TOKEN: options.token },
    shell: false,
  });
  if (created.code === 0) prUrl = created.stdout.trim().split(/\r?\n/).pop();
  else problems.push(`PR not opened: ${tail(created, 4)}`);
  await rm(bodyDir, { recursive: true, force: true });
  return { branch, prUrl, previewUrl, problems };
}

/** Publishes `dist/` to `gh-pages/<slug>/` after proving it is the build the pipeline verified. */
async function publishPreview(result: RunResult, options: DeliverOptions): Promise<string> {
  const verified = result.verify?.identity;
  const current = await buildIdentity(result.gameDir);
  if (verified?.buildDigest !== current.buildDigest) {
    throw new Error("the build changed after verify; refusing to publish an unverified build");
  }
  const site = await mkdtemp(path.join(tmpdir(), "fanplay-pages-"));
  await rm(site, { recursive: true, force: true });
  const fetched = await exec("git", ["fetch", remote(options), "gh-pages"], {
    cwd: ROOT,
    shell: false,
  });
  if (fetched.code === 0) {
    await git(["worktree", "add", "--detach", site, "FETCH_HEAD"]);
  } else {
    await git(["worktree", "add", "--detach", site, "HEAD"]);
    await git(["checkout", "--orphan", "gh-pages-publish"], site);
    await git(["rm", "-rfq", "."], site);
  }
  try {
    const target = path.join(site, result.slug);
    await rm(target, { recursive: true, force: true });
    await cp(path.join(result.gameDir, "dist"), target, { recursive: true });
    await writeFile(path.join(site, ".nojekyll"), "");
    await git(["add", "-A"], site);
    await git(
      [
        "commit",
        "--allow-empty",
        "-m",
        `Publish the ${result.slug} playtest (${current.buildDigest.slice(0, 12)})`,
      ],
      site,
    );
    await git(["push", remote(options), "HEAD:refs/heads/gh-pages"], site);
  } finally {
    await exec("git", ["worktree", "remove", "--force", site], { cwd: ROOT, shell: false });
  }
  return `${options.pagesUrl.replace(/\/+$/, "")}/${result.slug}/`;
}

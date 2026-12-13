import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { gameBranch } from "./pipeline-contract.ts";

export interface ScaffoldRequest {
  slug: string;
  titleEn: string;
  brief: string;
  idea: number;
}

export type ScaffoldBranchFn = (request: ScaffoldRequest) => Promise<void>;

/** The push creating game/<slug> was refused (for example by a ruleset); message is token-free. */
export class PushRejectedError extends Error {
  override readonly name = "PushRejectedError";
}

export interface CollectResult {
  code: number;
  stdout: string;
  stderr: string;
}

export interface CollectOptions {
  cwd: string;
  env: NodeJS.ProcessEnv;
}

export type ScaffoldCollectFn = (argv: string[], options: CollectOptions) => Promise<CollectResult>;

function quoteForCmd(arg: string): string {
  return /[\s"&|<>^]/.test(arg) ? `"${arg.replaceAll('"', '\\"')}"` : arg;
}

function runCollect(argv: string[], options: CollectOptions): Promise<CollectResult> {
  return new Promise((resolve, reject) => {
    const onWindows = process.platform === "win32";
    const [command, ...args] = argv;
    if (!command) throw new Error("runCollect requires a non-empty argv");
    const child = onWindows
      ? spawn("cmd.exe", ["/c", argv.map(quoteForCmd).join(" ")], {
          cwd: options.cwd,
          env: options.env,
          windowsHide: true,
        })
      : spawn(command, args, { cwd: options.cwd, env: options.env, windowsHide: true });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      reject(new Error(`cannot run ${argv[0]}: ${error.message}`));
    });
    child.on("close", (code) => {
      resolve({ code: code ?? 1, stdout, stderr });
    });
    child.stdin.end();
  });
}

function scrub(text: string, secret: string): string {
  return secret.length > 0 ? text.replaceAll(secret, "***") : text;
}

/**
 * Creates game/<slug> as a NEW branch from origin/main in a temporary worktree:
 * scaffold via `pnpm factory new`, overwrite BRIEF.md, install so the lockfile gains
 * the workspace package, commit as the App bot and push with the App token.
 * No PR is opened: the scaffold holds maintainer-only files that must already exist.
 * The temporary worktree is removed afterwards; the service checkout is never touched.
 */
export function createRealScaffoldBranch(options: {
  root: string;
  ownerRepo: string;
  appToken: string;
  appSlug: string;
  collect?: ScaffoldCollectFn;
}): ScaffoldBranchFn {
  const collect = options.collect ?? runCollect;
  const env: NodeJS.ProcessEnv = process.env;
  const pnpm = process.platform === "win32" ? "pnpm.cmd" : "pnpm";

  async function step(argv: string[], cwd: string, label: string): Promise<CollectResult> {
    const result = await collect(argv, { cwd, env });
    if (result.code !== 0) {
      const detail = scrub(`${result.stderr}\n${result.stdout}`.trim(), options.appToken);
      throw new Error(`${label} failed: ${detail.split(/\r?\n/).slice(-20).join("\n")}`);
    }
    return result;
  }

  return async (request: ScaffoldRequest): Promise<void> => {
    const tempRoot = await mkdtemp(path.join(tmpdir(), "fanplay-planner-"));
    const worktree = path.join(tempRoot, "checkout");
    const branch = gameBranch(request.slug);
    try {
      await step(["git", "fetch", "origin", "main"], options.root, "git fetch");
      await step(
        ["git", "worktree", "add", "--detach", worktree, "origin/main"],
        options.root,
        "git worktree add",
      );
      await step(
        [pnpm, "factory", "new", request.slug, "--title", request.titleEn],
        worktree,
        "pnpm factory new",
      );
      await writeFile(
        path.join(worktree, "games", request.slug, "BRIEF.md"),
        request.brief,
        "utf8",
      );
      await step([pnpm, "install"], worktree, "pnpm install");
      await step(
        ["git", "config", "user.name", `${options.appSlug}[bot]`],
        worktree,
        "git config user.name",
      );
      await step(
        ["git", "config", "user.email", `${options.appSlug}[bot]@users.noreply.github.com`],
        worktree,
        "git config user.email",
      );
      await step(
        ["git", "add", "--", `games/${request.slug}`, "pnpm-lock.yaml"],
        worktree,
        "git add",
      );
      await step(
        ["git", "commit", "-m", `Scaffold game ${request.slug} from idea #${request.idea}`],
        worktree,
        "git commit",
      );
      const push = await collect(
        [
          "git",
          "push",
          `https://x-access-token:${options.appToken}@github.com/${options.ownerRepo}.git`,
          `HEAD:refs/heads/${branch}`,
        ],
        { cwd: worktree, env },
      );
      if (push.code !== 0) {
        const detail = scrub(`${push.stderr}\n${push.stdout}`.trim(), options.appToken);
        throw new PushRejectedError(
          `push creating ${branch} was rejected: ${detail.split(/\r?\n/).slice(-20).join("\n")}`,
        );
      }
    } finally {
      await collect(["git", "worktree", "remove", "--force", worktree], {
        cwd: options.root,
        env,
      }).catch(() => undefined);
      await rm(tempRoot, {
        recursive: true,
        force: true,
        maxRetries: 10,
        retryDelay: 100,
      }).catch(() => undefined);
    }
  };
}

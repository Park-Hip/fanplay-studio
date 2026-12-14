import { existsSync } from "node:fs";
import { readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AgentCallResult, OpenPrOutcome, OpenPrRequest } from "./blueprint.ts";
import {
  RealBlueprintExecutor,
  runCollect,
  type CollectResult,
  type RunCollectFn,
} from "./blueprint-executor.ts";
import {
  readReviewerTokenFacts,
  reviewerTokenProblem,
  runPreflight,
  type PreflightCheck,
} from "./idea-preflight.ts";
import { FAILED_SUBTYPES, type IdeaRunExecutor, type IdeaVerifyOutcome } from "./idea-run.ts";
import type { AgentRole } from "./idea-run-types.ts";
import { publishPreview } from "./preview.ts";
import { readVerifyReport } from "./verify.ts";
import { gameDir, GAMES_DIR, ROOT, UsageError } from "./workspace.ts";

const CLAUDE_MODELS: Record<Exclude<AgentRole, "builder">, string> = {
  planner: "claude-opus-5-5",
  critic: "claude-sonnet-5-5",
};

/** The Planner edits files; the Critic only reads and writes its own JSON. Neither gets a shell. */
const CLAUDE_TOOLS: Record<Exclude<AgentRole, "builder">, string> = {
  planner: "Read,Write,Edit,Glob,Grep",
  critic: "Read,Glob,Grep,Write",
};

const BASE_ENV_KEYS = [
  "PATH",
  "HOME",
  "USERPROFILE",
  "SystemRoot",
  "TEMP",
  "TMP",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "TERM",
  "ComSpec",
  "PATHEXT",
  "APPDATA",
  "LOCALAPPDATA",
];

/** Claude Code gets its own token and nothing else: no GitHub or App credentials. */
function claudeEnv(): NodeJS.ProcessEnv {
  const token = process.env.CLAUDE_CODE_OAUTH_TOKEN;
  if (!token)
    throw new UsageError("CLAUDE_CODE_OAUTH_TOKEN is required for the Planner and Critic.");
  const env: NodeJS.ProcessEnv = { CLAUDE_CODE_OAUTH_TOKEN: token };
  for (const key of BASE_ENV_KEYS) {
    const value = process.env[key];
    if (value !== undefined) env[key] = value;
  }
  return env;
}

/** Reads the final `{"type":"result",...}` object that `claude -p --output-format json` prints. */
export function parseClaudeResult(collected: CollectResult): AgentCallResult {
  let result: Record<string, unknown> | undefined;
  for (const line of collected.stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    try {
      const parsed: unknown = JSON.parse(trimmed);
      if (typeof parsed === "object" && parsed !== null && "type" in parsed) {
        const record = parsed as Record<string, unknown>;
        if (record.type === "result") result = record;
      }
    } catch {
      // Partial lines are not the result.
    }
  }
  const rawSubtype = typeof result?.subtype === "string" ? result.subtype : undefined;
  const subtype = collected.timedOut
    ? "timeout"
    : result?.is_error === true && rawSubtype === "success"
      ? "error"
      : rawSubtype;
  return {
    exitCode: collected.code,
    ...(subtype !== undefined ? { subtype } : {}),
    ...(result?.usage !== undefined ? { usage: result.usage } : {}),
    ...(typeof result?.duration_ms === "number" ? { durationMs: result.duration_ms } : {}),
    ...(typeof result?.session_id === "string" ? { sessionId: result.session_id } : {}),
  };
}

/**
 * Paths from `git status --porcelain=v1 -z`: each entry is `XY path`, NUL-terminated, and a
 * rename or copy is followed by one more entry holding its old path, which is skipped.
 */
export function parsePorcelainZ(stdout: string): string[] {
  const entries = stdout.split("\0");
  const paths: string[] = [];
  for (let i = 0; i < entries.length; i++) {
    const entry = entries[i] ?? "";
    if (entry.length < 4) continue;
    paths.push(entry.slice(3));
    if (/[RC]/.test(entry.slice(0, 2))) i++;
  }
  return paths;
}

const PING = "Reply with the single word ok. Do not use any tool.";
const PING_TIMEOUT_MS = 3 * 60_000;

function agentProblem(agent: AgentCallResult): string | undefined {
  if (agent.exitCode === 0 && !FAILED_SUBTYPES.has(agent.subtype ?? "")) return undefined;
  return `test call failed (exit ${agent.exitCode}${agent.subtype ? `, ${agent.subtype}` : ""})`;
}

async function readJson(file: string): Promise<unknown> {
  if (!existsSync(file)) return undefined;
  try {
    return JSON.parse(await readFile(file, "utf8")) as unknown;
  } catch {
    return undefined;
  }
}

export interface RealIdeaRunExecutorOptions {
  runDir: string;
  cwd?: string;
  collect?: RunCollectFn;
  pagesUrl?: string;
}

export class RealIdeaRunExecutor implements IdeaRunExecutor {
  private readonly runDir: string;
  private readonly cwd: string;
  private readonly collect: RunCollectFn;
  private readonly blueprint: RealBlueprintExecutor;
  private readonly pagesUrl: string | undefined;

  constructor(options: RealIdeaRunExecutorOptions) {
    this.runDir = options.runDir;
    this.cwd = options.cwd ?? ROOT;
    this.collect = options.collect ?? runCollect;
    this.blueprint = new RealBlueprintExecutor({ cwd: this.cwd, collect: this.collect });
    this.pagesUrl = options.pagesUrl;
  }

  private async run(argv: string[], cwd = this.cwd): Promise<string> {
    const { code, stdout, stderr } = await this.collect(argv, { cwd, env: process.env });
    if (code !== 0)
      throw new Error(`${argv.slice(0, 3).join(" ")} failed: ${stderr.trim() || stdout.trim()}`);
    return stdout.trim();
  }

  private pnpm(): string {
    return process.platform === "win32" ? "pnpm.cmd" : "pnpm";
  }

  private async tokenRemote(): Promise<string> {
    const token = await this.blueprint.appToken();
    return token
      ? `https://x-access-token:${token}@github.com/${this.blueprint.ownerRepo()}.git`
      : "origin";
  }

  private pagesBaseUrl(): string {
    const [owner = "", repo = ""] = this.blueprint.ownerRepo().split("/");
    return (this.pagesUrl ?? `https://${owner.toLowerCase()}.github.io/${repo}`).replace(
      /\/+$/,
      "",
    );
  }

  /**
   * Proves each credential with a real, side-effect-free call. On Actions every credential is
   * required; on a workstation the App and Reviewer tokens may be absent and are then skipped.
   */
  preflight(): Promise<string[]> {
    const onActions = process.env.GITHUB_ACTIONS === "true";
    const checks: PreflightCheck[] = [
      {
        name: "Planner and Critic (Claude Code)",
        run: async () =>
          agentProblem(
            parseClaudeResult(
              await this.collect(
                [
                  "claude",
                  "-p",
                  "--model",
                  CLAUDE_MODELS.planner,
                  "--output-format",
                  "json",
                  "--max-turns",
                  "1",
                ],
                { cwd: this.runDir, env: claudeEnv(), input: PING, timeoutMs: PING_TIMEOUT_MS },
              ),
            ),
          ),
      },
      {
        name: "Builder (Command Code)",
        run: async () =>
          agentProblem(
            await this.blueprint.runAgent({
              prompt: PING,
              maxTurns: 1,
              timeoutMs: PING_TIMEOUT_MS,
            }),
          ),
      },
      {
        name: "App token",
        run: async () => {
          if (onActions && !(await this.blueprint.appToken())) {
            return "APP_CLIENT_ID or APP_PRIVATE_KEY is missing";
          }
          // A dry run still asks the server for push access and creates nothing.
          const probe = await this.collect(
            [
              "git",
              "push",
              "--dry-run",
              await this.tokenRemote(),
              "HEAD:refs/heads/factory-preflight-probe",
            ],
            { cwd: this.cwd, env: process.env },
          );
          if (probe.code === 0) return undefined;
          const detail = probe.stderr
            .replace(/x-access-token:[^@\s]+@/g, "")
            .trim()
            .split(/\r?\n/)
            .pop();
          return `cannot push to the repo (${detail ?? `exit ${probe.code}`})`;
        },
      },
      {
        name: "Reviewer token",
        run: async () => {
          const token = process.env.REVIEWER_GH_TOKEN;
          if (!token) return onActions ? "REVIEWER_GH_TOKEN is missing" : undefined;
          const facts = await readReviewerTokenFacts(token, this.blueprint.ownerRepo());
          return typeof facts === "string" ? facts : reviewerTokenProblem(facts);
        },
      },
      {
        name: "Playtest site",
        run: async () => {
          const url = `${this.pagesBaseUrl()}/`;
          const response = await fetch(url, { method: "HEAD" });
          return response.ok ? undefined : `${url} answered HTTP ${response.status}`;
        },
      },
    ];
    return runPreflight(checks);
  }

  async runAgent(
    role: AgentRole,
    request: { prompt: string; timeoutMs: number; maxTurns: number },
  ): Promise<AgentCallResult> {
    if (role === "builder") return this.blueprint.runAgent(request);
    const collected = await this.collect(
      [
        "claude",
        "-p",
        "--model",
        CLAUDE_MODELS[role],
        "--output-format",
        "json",
        "--max-turns",
        String(request.maxTurns),
        "--permission-mode",
        "acceptEdits",
        "--allowedTools",
        CLAUDE_TOOLS[role],
        "--add-dir",
        this.runDir,
      ],
      { cwd: this.cwd, env: claudeEnv(), input: request.prompt, timeoutMs: request.timeoutMs },
    );
    await writeFile(
      path.join(this.runDir, `${role}-${Date.now()}.log.json`),
      collected.stdout,
    ).catch(() => undefined);
    return parseClaudeResult(collected);
  }

  async takenSlugs(): Promise<string[]> {
    const local = existsSync(GAMES_DIR)
      ? (await readdir(GAMES_DIR, { withFileTypes: true }))
          .filter((entry) => entry.isDirectory())
          .map((entry) => entry.name)
      : [];
    const heads = await this.run(["git", "ls-remote", "--heads", "origin"]);
    const remote = heads
      .split(/\r?\n/)
      .map((line) => /refs\/heads\/game\/([^\s]+)$/.exec(line)?.[1])
      .filter((slug): slug is string => slug !== undefined);
    return [...new Set([...local, ...remote])].sort();
  }

  readPlan(): Promise<unknown> {
    return readJson(path.join(this.runDir, "plan.json"));
  }

  async readBrief(): Promise<string | undefined> {
    const file = path.join(this.runDir, "BRIEF.md");
    return existsSync(file) ? readFile(file, "utf8") : undefined;
  }

  readCritique(): Promise<unknown> {
    return readJson(path.join(this.runDir, "critique.json"));
  }

  async clearCritique(): Promise<void> {
    await rm(path.join(this.runDir, "critique.json"), { force: true });
  }

  async startBranch(branch: string): Promise<void> {
    await this.run(["git", "switch", "-c", branch]);
  }

  async scaffold(slug: string, title: string, brief: string): Promise<void> {
    await this.run([this.pnpm(), "factory", "new", slug, "--title", title]);
    await writeFile(path.join(gameDir(slug), "BRIEF.md"), brief);
  }

  async changedPaths(): Promise<string[]> {
    // Raw output: trimming would eat the leading space of a " M path" status column.
    const { code, stdout, stderr } = await this.collect(
      ["git", "status", "--porcelain=v1", "-z", "--untracked-files=all"],
      { cwd: this.cwd, env: process.env },
    );
    if (code !== 0) throw new Error(`git status failed: ${stderr.trim()}`);
    return parsePorcelainZ(stdout);
  }

  async restorePaths(paths: string[]): Promise<void> {
    for (const file of paths) {
      const inHead = await this.collect(["git", "cat-file", "-e", `HEAD:${file}`], {
        cwd: this.cwd,
        env: process.env,
      });
      if (inHead.code === 0) await this.run(["git", "checkout", "HEAD", "--", file]);
      else await rm(path.join(this.cwd, file), { force: true, recursive: true });
    }
  }

  /** Formats before committing so a formatting slip never costs a repair round. */
  async commit(paths: string[], message: string): Promise<string> {
    const existing = paths.filter((p) => existsSync(path.join(this.cwd, p)));
    if (existing.length > 0) {
      await this.run([
        this.pnpm(),
        "exec",
        "prettier",
        "--write",
        "--ignore-unknown",
        "--log-level",
        "warn",
        ...existing,
      ]);
    }
    return this.blueprint.commit(paths, message);
  }

  async verify(slug: string): Promise<IdeaVerifyOutcome> {
    const outcome = await this.blueprint.verify(slug);
    const report = await readVerifyReport(gameDir(slug));
    const evidence = (report?.evidence ?? []).map((file) => path.join(gameDir(slug), file));
    return { ...outcome, evidence };
  }

  assertVerified(slug: string): Promise<void> {
    return this.blueprint.assertVerified(slug);
  }

  async createBaseBranch(base: string, sha: string): Promise<void> {
    await this.run(["git", "push", await this.tokenRemote(), `${sha}:refs/heads/${base}`]);
  }

  push(branch: string): Promise<void> {
    return this.blueprint.push(branch);
  }

  openPr(request: OpenPrRequest): Promise<OpenPrOutcome> {
    return this.blueprint.openPr(request);
  }

  /** Publishes the verified build to `gh-pages/<slug>/`, keeping every other game there. */
  async publishPlaytest(slug: string): Promise<string> {
    const baseUrl = this.pagesBaseUrl();
    const site = path.join(this.runDir, "pages");
    await rm(site, { recursive: true, force: true });
    const remote = await this.tokenRemote();
    const fetched = await this.collect(["git", "fetch", remote, "gh-pages"], {
      cwd: this.cwd,
      env: process.env,
    });
    if (fetched.code === 0) {
      await this.run(["git", "worktree", "add", "--detach", site, "FETCH_HEAD"]);
    } else {
      await this.run(["git", "worktree", "add", "--detach", site, "HEAD"]);
      await this.run(["git", "checkout", "--orphan", "gh-pages-publish"], site);
      await this.run(["git", "rm", "-rfq", "."], site);
    }
    const published = await publishPreview(gameDir(slug), slug, { dir: site, baseUrl });
    await writeFile(path.join(site, ".nojekyll"), "");
    await this.run(["git", "add", "-A"], site);
    await this.run(["git", "commit", "-m", `Publish the ${slug} playtest`], site);
    await this.run(["git", "push", remote, "HEAD:refs/heads/gh-pages"], site);
    await this.run(["git", "worktree", "remove", "--force", site]);
    return published.url ?? `${baseUrl}/${slug}/`;
  }
}

import { spawn } from "node:child_process";
import { createSign } from "node:crypto";
import type {
  AgentCallResult,
  BlueprintExecutor,
  OpenPrOutcome,
  OpenPrRequest,
  VerifyOutcome,
} from "./blueprint.ts";
import { writePrBody } from "./pr-body.ts";
import { assertVerifiedBuild } from "./verified-build.ts";
import { gameDir, ROOT, UsageError } from "./workspace.ts";

const DEFAULT_MODEL = "deepseek/deepseek-v4.1-flash";

export interface CollectResult {
  code: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
}

export interface CollectOptions {
  cwd: string;
  env: NodeJS.ProcessEnv;
  input?: string;
  timeoutMs?: number;
}

export type RunCollectFn = (argv: string[], options: CollectOptions) => Promise<CollectResult>;

export type FetchFn = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** Mints a GitHub App JWT (RS256) for exchanging into an installation token. */
export function createAppJwt(clientId: string, privateKeyPem: string, nowSeconds: number): string {
  const encode = (input: string | Buffer): string => Buffer.from(input).toString("base64url");
  const header = encode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = encode(
    JSON.stringify({ iss: clientId, iat: nowSeconds - 60, exp: nowSeconds + 600 }),
  );
  const signingInput = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = signer.sign(privateKeyPem).toString("base64url");
  return `${signingInput}.${signature}`;
}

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
      : spawn(command, args, {
          cwd: options.cwd,
          env: options.env,
          windowsHide: true,
        });
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    const timer = options.timeoutMs
      ? setTimeout(() => {
          timedOut = true;
          child.kill("SIGTERM");
        }, options.timeoutMs)
      : undefined;
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      reject(new Error(`cannot run ${argv[0]}: ${error.message}`));
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      resolve({ code: code ?? 1, stdout, stderr, timedOut });
    });
    if (options.input !== undefined) child.stdin.write(options.input);
    child.stdin.end();
  });
}

function agentEnv(): NodeJS.ProcessEnv {
  const apiKey = process.env.COMMAND_CODE_API_KEY;
  if (!apiKey) {
    throw new UsageError(
      "COMMAND_CODE_API_KEY is required for the blueprint agent step. Set it from Studio secrets; never pass GitHub tokens into the agent environment.",
    );
  }
  const allowed = [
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
  const env: NodeJS.ProcessEnv = { COMMAND_CODE_API_KEY: apiKey };
  for (const key of allowed) {
    const value = process.env[key];
    if (value !== undefined) env[key] = value;
  }
  return env;
}

function parseAgentResult(collected: CollectResult): AgentCallResult {
  let resultLine: Record<string, unknown> | undefined;
  for (const line of collected.stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>;
      if (typeof parsed.subtype === "string") resultLine = parsed;
    } catch {
      // Event frames and partial lines are ignored; only the result line matters.
    }
  }
  const subtype = collected.timedOut
    ? "timeout"
    : typeof resultLine?.subtype === "string"
      ? resultLine.subtype
      : undefined;
  return {
    exitCode: collected.code,
    ...(subtype !== undefined ? { subtype } : {}),
    ...(resultLine?.usage !== undefined ? { usage: resultLine.usage } : {}),
    ...(typeof resultLine?.durationMs === "number" ? { durationMs: resultLine.durationMs } : {}),
    ...(typeof resultLine?.sessionId === "string" ? { sessionId: resultLine.sessionId } : {}),
  };
}

export class RealBlueprintExecutor implements BlueprintExecutor {
  private readonly model: string;
  private readonly cwd: string;
  private readonly collect: RunCollectFn;
  private readonly fetchFn: FetchFn;
  private readonly nowFn: () => number;
  private readonly ownerRepoOverride: string | undefined;
  private cachedToken: { token: string; expiresAtMs: number } | undefined;

  constructor(
    options: {
      model?: string;
      cwd?: string;
      collect?: RunCollectFn;
      fetchFn?: FetchFn;
      nowFn?: () => number;
      ownerRepo?: string;
    } = {},
  ) {
    this.model = options.model ?? DEFAULT_MODEL;
    this.cwd = options.cwd ?? ROOT;
    this.collect = options.collect ?? runCollect;
    this.fetchFn =
      options.fetchFn ??
      ((url, init) =>
        fetch(url, init).then((response) => ({
          ok: response.ok,
          status: response.status,
          json: () => response.json(),
        })));
    this.nowFn = options.nowFn ?? Date.now;
    this.ownerRepoOverride = options.ownerRepo;
  }

  private ownerRepo(): string {
    return this.ownerRepoOverride ?? process.env.GITHUB_REPOSITORY ?? "Park-Hip/fanplay-studio";
  }

  private async appToken(): Promise<string | undefined> {
    const clientId = process.env.APP_CLIENT_ID;
    const privateKeyRaw = process.env.APP_PRIVATE_KEY;
    if (!clientId || !privateKeyRaw) return undefined;
    if (this.cachedToken && this.cachedToken.expiresAtMs > this.nowFn() + 60_000) {
      return this.cachedToken.token;
    }
    const privateKey = privateKeyRaw.includes("\\n")
      ? privateKeyRaw.replaceAll("\\n", "\n")
      : privateKeyRaw;
    const nowSeconds = Math.floor(this.nowFn() / 1000);
    const jwt = createAppJwt(clientId, privateKey, nowSeconds);
    const headers = {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${jwt}`,
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const ownerRepo = this.ownerRepo();
    const installationResponse = await this.fetchFn(
      `https://api.github.com/repos/${ownerRepo}/installation`,
      { headers },
    );
    if (!installationResponse.ok) {
      throw new Error(
        `cannot read GitHub App installation for ${ownerRepo} (HTTP ${installationResponse.status})`,
      );
    }
    const installation = (await installationResponse.json()) as { id?: number };
    if (!installation.id) throw new Error("GitHub App installation response has no id");
    const repoName = ownerRepo.split("/").pop() ?? ownerRepo;
    const tokenResponse = await this.fetchFn(
      `https://api.github.com/app/installations/${installation.id}/access_tokens`,
      {
        method: "POST",
        headers,
        body: JSON.stringify({
          repositories: [repoName],
          permissions: { contents: "write", "pull-requests": "write" },
        }),
      },
    );
    if (!tokenResponse.ok) {
      throw new Error(`cannot mint GitHub App token (HTTP ${tokenResponse.status})`);
    }
    const minted = (await tokenResponse.json()) as { token?: string; expires_at?: string };
    if (!minted.token) throw new Error("GitHub App token response has no token");
    const expiresAtMs = minted.expires_at
      ? Date.parse(minted.expires_at)
      : this.nowFn() + 3_600_000;
    this.cachedToken = { token: minted.token, expiresAtMs };
    return minted.token;
  }

  private async git(args: string[], env: NodeJS.ProcessEnv = process.env): Promise<CollectResult> {
    return this.collect(["git", ...args], { cwd: this.cwd, env });
  }

  async runAgent(request: {
    prompt: string;
    maxTurns: number;
    timeoutMs: number;
  }): Promise<AgentCallResult> {
    const command = process.platform === "win32" ? "cmdc" : "cmd";
    const collected = await this.collect(
      [
        command,
        "-p",
        "--yolo",
        "-m",
        this.model,
        "--max-turns",
        String(request.maxTurns),
        "--output-format",
        "json",
      ],
      {
        cwd: this.cwd,
        env: agentEnv(),
        input: request.prompt,
        timeoutMs: request.timeoutMs,
      },
    );
    return parseAgentResult(collected);
  }

  async changedPaths(): Promise<string[]> {
    const { code, stdout, stderr } = await this.git(["status", "--porcelain"]);
    if (code !== 0) throw new Error(`git status failed: ${stderr.trim()}`);
    return stdout
      .split(/\r?\n/)
      .map((line) => {
        const raw = line.slice(3).trim();
        const renamed = raw.includes(" -> ") ? raw.split(" -> ").pop() : raw;
        return (renamed ?? raw).replace(/^"|"$/g, "");
      })
      .filter((path) => path.length > 0);
  }

  async restorePaths(paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    const { code, stderr } = await this.git(["checkout", "HEAD", "--", ...paths]);
    if (code !== 0) throw new Error(`git checkout failed: ${stderr.trim()}`);
  }

  async commit(paths: string[], message: string): Promise<string> {
    const added = await this.git(["add", "--", ...paths]);
    if (added.code !== 0) throw new Error(`git add failed: ${added.stderr.trim()}`);
    const committed = await this.git(["commit", "-m", message]);
    if (committed.code !== 0) throw new Error(`git commit failed: ${committed.stderr.trim()}`);
    const rev = await this.git(["rev-parse", "HEAD"]);
    if (rev.code !== 0) throw new Error(`git rev-parse failed: ${rev.stderr.trim()}`);
    return rev.stdout.trim();
  }

  private async runVerifyMode(slug: string, fast: boolean): Promise<VerifyOutcome> {
    const command = process.platform === "win32" ? "pnpm.cmd" : "pnpm";
    const args = ["factory", "verify", slug, ...(fast ? ["--fast"] : [])];
    const { code, stdout, stderr } = await this.collect([command, ...args], {
      cwd: this.cwd,
      env: { ...process.env, NO_COLOR: "1" },
    });
    const combined = `${stdout}\n${stderr}`.trim();
    return {
      passed: code === 0,
      summary: combined.split(/\r?\n/).slice(-200).join("\n"),
    };
  }

  verify(slug: string): Promise<VerifyOutcome> {
    return this.runVerifyMode(slug, false);
  }

  verifyQuick(slug: string): Promise<VerifyOutcome> {
    return this.runVerifyMode(slug, true);
  }

  async assertVerified(slug: string): Promise<void> {
    await assertVerifiedBuild(gameDir(slug), slug);
  }

  async push(branch: string): Promise<void> {
    const token = await this.appToken();
    const args = token
      ? ["push", `https://x-access-token:${token}@github.com/${this.ownerRepo()}.git`, branch]
      : ["push", "-u", "origin", branch];
    const { code, stderr } = await this.git(args);
    if (code !== 0) throw new Error(`git push failed: ${stderr.trim()}`);
  }

  async openPr(request: OpenPrRequest): Promise<OpenPrOutcome> {
    const bodyPath = await writePrBody(request.slug, request.issue, request.summary);
    const title = `[${request.slug}] #${request.issue}: ${request.summary}`;
    const token = await this.appToken();
    const ghEnv: NodeJS.ProcessEnv = token ? { ...process.env, GH_TOKEN: token } : process.env;
    const headSha = request.sha || (await this.git(["rev-parse", "HEAD"])).stdout.trim();
    const created = await this.collect(
      [
        "gh",
        "pr",
        "create",
        "--base",
        request.base,
        "--head",
        request.branch,
        "--title",
        title,
        "--body-file",
        bodyPath,
      ],
      { cwd: this.cwd, env: ghEnv },
    );
    if (created.code !== 0) {
      throw new Error(`gh pr create failed: ${created.stderr.trim() || created.stdout.trim()}`);
    }
    const url = created.stdout.trim().split(/\r?\n/).pop() ?? "";
    const match = /\/pull\/(\d+)/.exec(url);
    const number = match ? Number(match[1]) : NaN;
    if (!Number.isInteger(number)) throw new Error(`gh pr create returned no PR number: ${url}`);
    const merged = await this.collect(
      ["gh", "pr", "merge", String(number), "--auto", "--squash", "--match-head-commit", headSha],
      { cwd: this.cwd, env: ghEnv },
    );
    if (merged.code !== 0) {
      throw new Error(`gh pr merge --auto failed: ${merged.stderr.trim() || merged.stdout.trim()}`);
    }
    return { url, number };
  }
}

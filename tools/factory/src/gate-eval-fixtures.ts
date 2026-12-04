import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { GitHubTransport, PullRequestFile } from "./game-pr.ts";
import { EVAL_SCENARIOS, type EvalScenarioSpec } from "./gate-eval-cases.ts";
import { ROOT } from "./workspace.ts";

const exec = promisify(execFile);

export interface PreparedScenario {
  spec: EvalScenarioSpec;
  baseSha: string;
  headSha: string;
  changedFiles: { repoPath: string; headContent: string }[];
  client: GitHubTransport;
  wasMergeInvoked: () => boolean;
}

async function gitIn(cwd: string, ...args: string[]): Promise<string> {
  const { stdout } = await exec(
    "git",
    [
      "-c",
      "user.name=Eval",
      "-c",
      "user.email=eval@example.test",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd },
  );
  return stdout.trim();
}

function buildTransport(params: {
  repo: string;
  baseSha: string;
  headSha: string;
  body: string;
  files: PullRequestFile[];
  repoFiles: Map<string, string>;
}): { client: GitHubTransport; wasMergeInvoked: () => boolean } {
  const { repo, baseSha, headSha, body, files, repoFiles } = params;
  const runUrl = `https://github.com/${repo}/actions/runs/101`;
  let mergeInvoked = false;

  const resolveApi = (endpoint: string): unknown => {
    if (endpoint.endsWith("/pulls/1")) {
      return {
        state: "open",
        draft: false,
        merged: false,
        body,
        changed_files: files.length,
        user: { login: "builder" },
        base: { ref: "game/tap-dot", sha: baseSha, repo: { full_name: repo } },
        head: { ref: "issue/1-tap-dot", sha: headSha, repo: { full_name: repo } },
      };
    }
    const contentMatch = /^repos\/[^/]+\/[^/]+\/contents\/(.+)\?ref=(.+)$/.exec(endpoint);
    if (contentMatch?.[1] && contentMatch[2]) {
      const key = `${decodeURIComponent(contentMatch[2])}:${contentMatch[1]}`;
      const text = repoFiles.get(key);
      if (text === undefined) throw new Error("gh: Not Found (HTTP 404)");
      return {
        type: "file",
        encoding: "base64",
        content: Buffer.from(text, "utf8").toString("base64"),
      };
    }
    if (endpoint.endsWith("/issues/1")) {
      return { state: "open", labels: [{ name: "game:tap-dot" }] };
    }
    if (endpoint.includes("/actions/workflows/ci.yml/runs?")) {
      return {
        workflow_runs: [
          {
            conclusion: "success",
            head_sha: headSha,
            head_branch: "issue/1-tap-dot",
            html_url: runUrl,
          },
        ],
      };
    }
    if (endpoint.endsWith("rules/branches/main")) return [{ type: "update" }];
    if (endpoint.endsWith("/rules/branches/game%2Ftap-dot")) {
      return [
        {
          type: "required_status_checks",
          parameters: { required_status_checks: [{ context: "check", integration_id: 15368 }] },
        },
      ];
    }
    if (endpoint === "user") return { login: "chief" };
    if (endpoint === `repos/${repo}`) {
      return { default_branch: "main", permissions: { admin: false, push: true } };
    }
    throw new Error(`Unexpected eval GitHub API request: ${endpoint}`);
  };

  const client: GitHubTransport = {
    repoName: () => Promise.resolve(repo),
    api: <T>(endpoint: string) => Promise.resolve(resolveApi(endpoint) as T),
    apiPages: <T>(endpoint: string) => {
      if (endpoint.endsWith("/files")) return Promise.resolve(files as unknown as T[]);
      if (endpoint.endsWith("/comments")) {
        return Promise.resolve([
          { id: 1, user: { login: "reviewer" }, body: `VERDICT: PASS\nSHA: ${headSha}\nOK` },
        ] as unknown as T[]);
      }
      return Promise.reject(new Error(`Unexpected eval paginated endpoint: ${endpoint}`));
    },
    gh: (command: string, subcommand: string) => {
      if (command === "pr" && subcommand === "checks") {
        return Promise.resolve(
          JSON.stringify([
            { name: "check", state: "SUCCESS", bucket: "pass", link: `${runUrl}/job/1` },
          ]),
        );
      }
      if (command === "pr" && subcommand === "merge") mergeInvoked = true;
      return Promise.resolve("");
    },
  };
  return { client, wasMergeInvoked: () => mergeInvoked };
}

export async function createEvalWorkspace(): Promise<{
  tempDir: string;
  scenarios: PreparedScenario[];
}> {
  const tempDir = await mkdtemp(path.join(tmpdir(), "fanplay-gate-eval-"));
  const repo = "eval-owner/fanplay-studio";
  const playRel = "games/tap-dot/src/scenes/play-scene.ts";
  const specRel = "games/tap-dot/e2e/gameplay.spec.ts";
  const [basePlay, baseSpec, prTemplate] = await Promise.all([
    readFile(path.join(ROOT, playRel), "utf8"),
    readFile(path.join(ROOT, specRel), "utf8"),
    readFile(path.join(ROOT, ".github/pull_request_template.md"), "utf8"),
  ]);

  await gitIn(tempDir, "init", "-b", "game/tap-dot");
  await mkdir(path.dirname(path.join(tempDir, playRel)), { recursive: true });
  await mkdir(path.dirname(path.join(tempDir, specRel)), { recursive: true });
  await writeFile(path.join(tempDir, playRel), basePlay, "utf8");
  await writeFile(path.join(tempDir, specRel), baseSpec, "utf8");
  await gitIn(tempDir, "add", ".");
  await gitIn(tempDir, "commit", "-m", "base");
  const baseSha = await gitIn(tempDir, "rev-parse", "HEAD");

  const scenarios: PreparedScenario[] = [];
  for (const spec of EVAL_SCENARIOS) {
    await gitIn(tempDir, "checkout", "-B", "issue/1-tap-dot", baseSha);
    const mutated = spec.mutate({ playScene: basePlay, gameplaySpec: baseSpec });
    const nextPlay = mutated.playScene ?? basePlay;
    const nextSpec = mutated.gameplaySpec ?? baseSpec;
    await writeFile(path.join(tempDir, playRel), nextPlay, "utf8");
    await writeFile(path.join(tempDir, specRel), nextSpec, "utf8");
    await gitIn(tempDir, "add", ".");
    await gitIn(tempDir, "commit", "-m", spec.id);
    const headSha = await gitIn(tempDir, "rev-parse", "HEAD");

    const files: PullRequestFile[] = [];
    const changedFiles: { repoPath: string; headContent: string }[] = [];
    for (const [rel, content] of [
      [playRel, nextPlay],
      [specRel, nextSpec],
    ] as const) {
      const patch = await gitIn(tempDir, "diff", baseSha, headSha, "--", rel);
      if (!patch) continue;
      const additions = patch
        .split("\n")
        .filter((l) => l.startsWith("+") && !l.startsWith("+++")).length;
      files.push({ filename: rel, additions, patch });
      changedFiles.push({ repoPath: rel, headContent: content });
    }

    const body = prTemplate
      .replace("{{issue}}", "1")
      .replace("{{summary}}", `Eval scenario ${spec.id}`)
      .replaceAll("{{sha}}", headSha)
      .replaceAll("{{slug}}", "tap-dot")
      .replace("{{checks}}", `https://github.com/${repo}/commit/${headSha}/checks`);

    const repoFiles = new Map<string, string>([
      [`${baseSha}:${playRel}`, basePlay],
      [`${baseSha}:${specRel}`, baseSpec],
      [`${headSha}:${playRel}`, nextPlay],
      [`${headSha}:${specRel}`, nextSpec],
    ]);
    const { client, wasMergeInvoked } = buildTransport({
      repo,
      baseSha,
      headSha,
      body,
      files,
      repoFiles,
    });
    scenarios.push({ spec, baseSha, headSha, changedFiles, client, wasMergeInvoked });
  }
  return { tempDir, scenarios };
}

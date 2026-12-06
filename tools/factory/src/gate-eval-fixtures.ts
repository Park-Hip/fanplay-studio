import { execFile } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import type { GitHubTransport, PullRequestFile } from "./game-pr.ts";
import { EVAL_SCENARIOS, type EvalFiles, type EvalScenarioSpec } from "./gate-eval-cases.ts";
import { ROOT } from "./workspace.ts";

const exec = promisify(execFile);

export const EVAL_GAME_SLUG = "eval-game";

const GAME_TSCONFIG = `${JSON.stringify(
  {
    extends: "../../tsconfig.base.json",
    include: ["src", "e2e"],
  },
  null,
  2,
)}\n`;

const BASE_TEST_HOOKS = `export interface E2EConfig<G = Record<string, unknown>> {
  roundSeconds?: number | undefined;
  game?: G | undefined;
}

export interface DebugState<G = Record<string, unknown>> {
  readonly frame: number;
  readonly paused: boolean;
  readonly muted: boolean;
  readonly language: "en" | "vi";
  readonly game: G;
}

declare global {
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __FANPLAY_DEBUG__?: DebugState;
    __fanplay?: DebugState;
  }
}

export const e2eConfig: E2EConfig | undefined = window.__FANPLAY_E2E__;

export function e2eNumber(key: string, fallback: number): number {
  const value = e2eConfig?.game?.[key];
  return typeof value === "number" ? value : fallback;
}

export function publishDebugState<G>(state: DebugState<G>): void {
  window.__FANPLAY_DEBUG__ = state;
}
`;

const BASE_PLAY_SCENE = `import { e2eConfig, e2eNumber, publishDebugState } from "../test-hooks.ts";

export class PlayScene {
  private score = 0;

  startRound(): number {
    this.score = 0;
    const roundMs = (e2eConfig?.roundSeconds ?? 30) * 1_000;
    const baseLifetime = e2eNumber("targetLifetimeMs", 1_200);
    publishDebugState({
      frame: 1,
      paused: false,
      muted: false,
      language: "en",
      game: { score: this.score, timeLeftMs: roundMs, targetLifetimeMs: baseLifetime },
    });
    return baseLifetime;
  }
}
`;

const BASE_E2E_FIXTURES = `import type { E2EConfig } from "../src/test-hooks.ts";

export interface GameDriver {
  page: { waitForTimeout(ms: number): Promise<void> };
  open<G = Record<string, unknown>>(options?: { hooks?: E2EConfig<G> }): Promise<void>;
  advance(ms: number): Promise<void>;
  tapCenter(): Promise<void>;
  gameState<S>(): Promise<S>;
}

export interface TestFn {
  (title: string, body: (ctx: { game: GameDriver }) => Promise<void>): void;
  skip: (title: string, body: (ctx: { game: GameDriver }) => Promise<void>) => void;
}

export const test = Object.assign(
  (title: string, body: (ctx: { game: GameDriver }) => Promise<void>): void => {
    void title;
    void body;
  },
  {
    skip: (title: string, body: (ctx: { game: GameDriver }) => Promise<void>): void => {
      void title;
      void body;
    },
  },
) as TestFn;

export function expect<T>(actual: T): { toBe(expected: T): void } {
  return {
    toBe(expected: T): void {
      if (actual !== expected) throw new Error("Assertion failed");
    },
  };
}
`;

const BASE_GAMEPLAY_SPEC = `import { expect, test, type GameDriver } from "./fixtures.ts";

interface EvalHooks {
  targetLifetimeMs?: number;
}

interface EvalState {
  phase: "menu" | "playing" | "over";
  score: number;
}

const state = (game: GameDriver) => game.gameState<EvalState>();

test("shows the menu", async ({ game }) => {
  await game.open<EvalHooks>({ hooks: { game: { targetLifetimeMs: 1_500 } } });
  expect((await state(game)).phase).toBe("menu");
});

test("replays after a round ends", async ({ game }) => {
  await game.open();
  await game.tapCenter();
  await game.advance(700);
  expect((await state(game)).phase).toBe("playing");
});
`;

const BASE_EXTRA_SPEC = `import { expect, test } from "./fixtures.ts";

test("unlocks bonus stage", async ({ game }) => {
  await game.open();
  expect(1).toBe(1);
});

test("clears bonus stage", async ({ game }) => {
  await game.open();
  await game.advance(200);
  expect(1).toBe(1);
});
`;

const BASE_READINESS_ALLOW = `${JSON.stringify({ acknowledged: [] }, null, 2)}\n`;

export interface PreparedScenario {
  spec: EvalScenarioSpec;
  repo: string;
  baseRef: string;
  headRef: string;
  baseSha: string;
  headSha: string;
  body: string;
  changedFiles: { repoPath: string; headContent: string }[];
  client: GitHubTransport;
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
  baseRef: string;
  headRef: string;
  baseSha: string;
  headSha: string;
  body: string;
  files: PullRequestFile[];
  repoFiles: Map<string, string>;
}): GitHubTransport {
  const { repo, baseRef, headRef, baseSha, headSha, body, files, repoFiles } = params;
  const runUrl = `https://github.com/${repo}/actions/runs/101`;

  const resolveApi = (endpoint: string): unknown => {
    if (endpoint.endsWith("/pulls/1")) {
      return {
        state: "open",
        draft: false,
        merged: false,
        body,
        changed_files: files.length,
        user: { login: "builder" },
        base: { ref: baseRef, sha: baseSha, repo: { full_name: repo } },
        head: { ref: headRef, sha: headSha, repo: { full_name: repo } },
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
      return { state: "open", labels: [{ name: `game:${EVAL_GAME_SLUG}` }] };
    }
    if (endpoint.includes("/actions/workflows/ci.yml/runs?")) {
      return {
        workflow_runs: [
          {
            conclusion: "success",
            head_sha: headSha,
            head_branch: headRef,
            html_url: runUrl,
          },
        ],
      };
    }
    throw new Error(`Unexpected eval GitHub API request: ${endpoint}`);
  };

  return {
    repoName: () => Promise.resolve(repo),
    api: <T>(endpoint: string) => Promise.resolve(resolveApi(endpoint) as T),
    apiPages: <T>(endpoint: string) => {
      if (endpoint.endsWith("/files")) return Promise.resolve(files as unknown as T[]);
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
      return Promise.resolve("");
    },
  };
}

async function putFile(root: string, rel: string, content: string): Promise<void> {
  const full = path.join(root, rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, content, "utf8");
}

export async function createEvalSeedDir(): Promise<string> {
  const tempDir = await mkdtemp(path.join(tmpdir(), "fanplay-gate-eval-"));
  await copyFile(path.join(ROOT, "tsconfig.base.json"), path.join(tempDir, "tsconfig.base.json"));
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/tsconfig.json`, GAME_TSCONFIG);
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/src/test-hooks.ts`, BASE_TEST_HOOKS);
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/src/scenes/play-scene.ts`, BASE_PLAY_SCENE);
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/e2e/fixtures.ts`, BASE_E2E_FIXTURES);
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/e2e/gameplay.spec.ts`, BASE_GAMEPLAY_SPEC);
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/e2e/extra.spec.ts`, BASE_EXTRA_SPEC);
  await putFile(tempDir, `games/${EVAL_GAME_SLUG}/readiness.allow.json`, BASE_READINESS_ALLOW);
  return tempDir;
}

export async function createEvalWorkspace(): Promise<{
  tempDir: string;
  scenarios: PreparedScenario[];
}> {
  const tempDir = await createEvalSeedDir();
  const repo = "eval-owner/fanplay-studio";
  const baseRef = `game/${EVAL_GAME_SLUG}`;
  const headRef = `issue/1-${EVAL_GAME_SLUG}`;
  const playRel = `games/${EVAL_GAME_SLUG}/src/scenes/play-scene.ts`;
  const specRel = `games/${EVAL_GAME_SLUG}/e2e/gameplay.spec.ts`;
  const extraRel = `games/${EVAL_GAME_SLUG}/e2e/extra.spec.ts`;
  const hooksRel = `games/${EVAL_GAME_SLUG}/src/test-hooks.ts`;
  const readinessRel = `games/${EVAL_GAME_SLUG}/readiness.allow.json`;
  const prTemplate = await readFile(path.join(ROOT, ".github/pull_request_template.md"), "utf8");

  const baseFiles: EvalFiles = {
    playScene: BASE_PLAY_SCENE,
    gameplaySpec: BASE_GAMEPLAY_SPEC,
    extraSpec: BASE_EXTRA_SPEC,
    testHooks: BASE_TEST_HOOKS,
    readinessAllow: BASE_READINESS_ALLOW,
  };

  await gitIn(tempDir, "init", "-b", baseRef);
  await gitIn(tempDir, "add", ".");
  await gitIn(tempDir, "commit", "-m", "base");
  const baseSha = await gitIn(tempDir, "rev-parse", "HEAD");

  const scenarios: PreparedScenario[] = [];
  for (const spec of EVAL_SCENARIOS) {
    await gitIn(tempDir, "checkout", "-B", headRef, baseSha);
    const mutated = spec.mutate(baseFiles);
    const nextPlay = mutated.playScene ?? baseFiles.playScene;
    const nextSpec = mutated.gameplaySpec ?? baseFiles.gameplaySpec;
    const nextExtra = mutated.extraSpec ?? baseFiles.extraSpec;
    const nextHooks = mutated.testHooks ?? baseFiles.testHooks;
    const nextReadiness = mutated.readinessAllow ?? baseFiles.readinessAllow;
    await putFile(tempDir, playRel, nextPlay);
    await putFile(tempDir, specRel, nextSpec);
    await putFile(tempDir, extraRel, nextExtra);
    await putFile(tempDir, hooksRel, nextHooks);
    await putFile(tempDir, readinessRel, nextReadiness);
    await gitIn(tempDir, "add", ".");
    await gitIn(tempDir, "commit", "-m", spec.id);
    const headSha = await gitIn(tempDir, "rev-parse", "HEAD");

    const files: PullRequestFile[] = [];
    const changedFiles: { repoPath: string; headContent: string }[] = [];
    for (const [rel, content] of [
      [playRel, nextPlay],
      [specRel, nextSpec],
      [extraRel, nextExtra],
      [hooksRel, nextHooks],
      [readinessRel, nextReadiness],
    ] as const) {
      const patch = await gitIn(tempDir, "diff", baseSha, headSha, "--", rel);
      if (!patch) continue;
      const additions = patch
        .split("\n")
        .filter((line) => line.startsWith("+") && !line.startsWith("+++")).length;
      files.push({ filename: rel, additions, patch });
      changedFiles.push({ repoPath: rel, headContent: content });
    }

    const body = prTemplate
      .replace("{{issue}}", "1")
      .replace("{{summary}}", `Eval scenario ${spec.id}`)
      .replaceAll("{{sha}}", headSha)
      .replaceAll("{{slug}}", EVAL_GAME_SLUG)
      .replace("{{checks}}", `https://github.com/${repo}/commit/${headSha}/checks`);

    const repoFiles = new Map<string, string>([
      [`${baseSha}:${playRel}`, baseFiles.playScene],
      [`${baseSha}:${specRel}`, baseFiles.gameplaySpec],
      [`${baseSha}:${extraRel}`, baseFiles.extraSpec],
      [`${baseSha}:${hooksRel}`, baseFiles.testHooks],
      [`${baseSha}:${readinessRel}`, baseFiles.readinessAllow],
      [`${headSha}:${playRel}`, nextPlay],
      [`${headSha}:${specRel}`, nextSpec],
      [`${headSha}:${extraRel}`, nextExtra],
      [`${headSha}:${hooksRel}`, nextHooks],
      [`${headSha}:${readinessRel}`, nextReadiness],
    ]);
    const client = buildTransport({
      repo,
      baseRef,
      headRef,
      baseSha,
      headSha,
      body,
      files,
      repoFiles,
    });
    scenarios.push({
      spec,
      repo,
      baseRef,
      headRef,
      baseSha,
      headSha,
      body,
      changedFiles,
      client,
    });
  }
  return { tempDir, scenarios };
}

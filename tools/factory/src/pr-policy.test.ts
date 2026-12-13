import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkGamePr } from "./game-pr.ts";
import { api, apiPages, gh, git, repoName } from "./github.ts";
import { buildPrBody, defaultPrBodyPath, parsePrBody, readPrBody, writePrBody } from "./pr-body.ts";
import {
  checkPrPolicy,
  CONTRACT_WRAPPERS,
  LEGACY_PLAYTHROUGH_EXEMPT_SLUGS,
  validateIssuePrFilePaths,
} from "./pr-policy.ts";
import { assertVerifiedBuild } from "./verified-build.ts";
import type { VerifyReport } from "./verify.ts";
import { TEMPLATE_DIR } from "./workspace.ts";
import { RM_TEMP } from "./test-fixtures.ts";

vi.mock("./github.ts");
vi.mock("./verified-build.ts");

const exec = promisify(execFile);
const repo = "owner/fanplay";
const head = "a".repeat(40);
const base = "b".repeat(40);
const runUrl = `https://github.com/${repo}/actions/runs/55`;
// Two tests below run many git commands; on a loaded machine that can pass the default 5s.
const SLOW = { timeout: 30_000 };

const makeBody = (sha: string, slug = "tap-dot", keyword: "Refs" | "Closes" = "Refs") => `## Issue

${keyword} #5

## Thay đổi

Kiểm tra menu.

## Kiểm chứng

SHA: ${sha}

Verify ${slug}: PASS

[Ảnh và báo cáo E2E (\`e2e-evidence\`)](https://github.com/${repo}/commit/${sha}/checks)`;

const validBody = makeBody(head);
const defaultBaseSpec = 'test("shows the menu", async () => {});\n';
const defaultHeadSpec = `${defaultBaseSpec}test("plays a round", async () => {});\n`;
const defaultPatch =
  '@@ -1 +1,2 @@\n test("shows the menu", async () => {});\n+test("plays a round", async () => {});';

const encodeSpec = (text: string | null) => {
  if (text === null) throw new Error("gh: Not Found (HTTP 404)");
  return {
    type: "file",
    encoding: "base64",
    content: Buffer.from(text, "utf8").toString("base64"),
  };
};

async function gitIn(cwd: string, ...args: string[]): Promise<string> {
  const { stdout } = await exec(
    "git",
    [
      "-c",
      "user.name=Test",
      "-c",
      "user.email=test@example.com",
      "-c",
      "commit.gpgsign=false",
      ...args,
    ],
    { cwd },
  );
  return stdout.trim();
}

async function writeRepoFile(root: string, rel: string, text: string): Promise<void> {
  const full = path.join(root, rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, text, "utf8");
}

function setupPrCheckMock(
  options: {
    body?: string;
    baseRef?: string;
    merged?: boolean;
    conclusion?: string;
    checkUrl?: string;
    filename?: string;
    baseSpec?: string | null;
    headSpec?: string | null;
    patch?: string;
  } = {},
) {
  const filename = options.filename ?? "games/tap-dot/e2e/gameplay.spec.ts";
  vi.mocked(api).mockImplementation((endpoint: string) => {
    if (endpoint.endsWith("/pulls/11")) {
      return Promise.resolve({
        state: options.merged ? "closed" : "open",
        draft: false,
        merged: Boolean(options.merged),
        body: options.body ?? validBody,
        changed_files: 1,
        user: { login: "builder" },
        base: { ref: options.baseRef ?? "game/tap-dot", sha: base, repo: { full_name: repo } },
        head: { ref: "issue/5-tap-dot", sha: head, repo: { full_name: repo } },
      });
    }
    if (endpoint.endsWith(`/contents/games/tap-dot/e2e/gameplay.spec.ts?ref=${base}`)) {
      return Promise.resolve(
        encodeSpec(options.baseSpec === undefined ? defaultBaseSpec : options.baseSpec),
      );
    }
    if (endpoint.endsWith(`/contents/games/tap-dot/e2e/gameplay.spec.ts?ref=${head}`)) {
      return Promise.resolve(
        encodeSpec(options.headSpec === undefined ? defaultHeadSpec : options.headSpec),
      );
    }
    if (endpoint.endsWith("/issues/5")) {
      return Promise.resolve({ state: "open", labels: [{ name: "game:tap-dot" }] });
    }
    if (endpoint.includes("/actions/workflows/ci.yml/runs?")) {
      return Promise.resolve({
        workflow_runs: [
          {
            conclusion: options.conclusion ?? "success",
            head_sha: head,
            head_branch: "issue/5-tap-dot",
            html_url: runUrl,
          },
        ],
      });
    }
    return Promise.reject(new Error(`Unexpected GitHub API request: ${endpoint}`));
  });
  vi.mocked(apiPages).mockImplementation((endpoint: string) => {
    if (endpoint.endsWith("/files")) {
      return Promise.resolve([
        {
          filename,
          additions: 1,
          patch: options.patch ?? defaultPatch,
        },
      ]);
    }
    return Promise.reject(new Error(`Unexpected paginated API request: ${endpoint}`));
  });
  vi.mocked(gh).mockImplementation((command, subcommand) => {
    if (command === "pr" && subcommand === "checks") {
      return Promise.resolve(
        JSON.stringify([
          {
            name: "check",
            state: "SUCCESS",
            bucket: "pass",
            link: options.checkUrl ?? `${runUrl}/job/1`,
          },
        ]),
      );
    }
    return Promise.resolve("");
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repoName).mockResolvedValue(repo);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("pr-body (default .factory/pr-body.md, --stdout, Refs/Closes)", () => {
  it("writes to games/<slug>/.factory/pr-body.md by default, supports buildPrBody (--stdout) and --replaced-test", async () => {
    vi.mocked(git).mockImplementation((...args) =>
      Promise.resolve(
        args[0] === "branch" ? "issue/5-tap-dot" : args[0] === "rev-parse" ? head : "",
      ),
    );
    vi.mocked(assertVerifiedBuild).mockResolvedValue({
      mode: "full",
      game: "tap-dot",
      commit: head,
      dirty: false,
    } as VerifyReport);

    const stdoutBody = await buildPrBody("tap-dot", 5, "Kiểm tra menu.");
    expect(stdoutBody.trim()).toBe(validBody);
    expect(readPrBody(stdoutBody, repo, "tap-dot", head)).toBe(5);
    expect(readPrBody(makeBody(head, "tap-dot", "Closes"), repo, "tap-dot", head)).toBe(5);
    expect(() => readPrBody(stdoutBody, repo, "tap-dot", base)).toThrow(/current head|at head/);

    const defaultDest = defaultPrBodyPath("tap-dot");
    expect(defaultDest.replaceAll("\\", "/")).toMatch(/games\/tap-dot\/\.factory\/pr-body\.md$/);
    const writtenPath = await writePrBody("tap-dot", 5, "Kiểm tra menu.");
    expect(writtenPath).toBe(defaultDest);
    expect((await readFile(writtenPath, "utf8")).trim()).toBe(validBody);
    await rm(writtenPath, { force: true });

    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-pr-"));
    try {
      const replacedFile = path.join(dir, "replaced.md");
      await writePrBody("tap-dot", 5, "Đổi tên test mẫu.", replacedFile, [
        "shows the menu with the best score=>shows the menu",
      ]);
      expect(parsePrBody(await readFile(replacedFile, "utf8"), repo, "tap-dot", head)).toEqual({
        issue: 5,
        replacedTests: [{ from: "shows the menu with the best score", to: "shows the menu" }],
      });
    } finally {
      await rm(dir, RM_TEMP);
    }
  });

  it("rejects --fast verify reports and accepts full verify reports on the head commit", async () => {
    vi.mocked(git).mockImplementation((...args) =>
      Promise.resolve(
        args[0] === "branch" ? "issue/5-tap-dot" : args[0] === "rev-parse" ? head : "",
      ),
    );
    vi.mocked(assertVerifiedBuild).mockResolvedValue({
      verdict: "PASS",
      mode: "fast",
      game: "tap-dot",
      commit: head,
      dirty: false,
    } as VerifyReport);

    await expect(buildPrBody("tap-dot", 5, "Kiểm tra vòng lặp nhanh.")).rejects.toThrow(
      /--fast mode \(1 viewport only\).*pnpm factory verify tap-dot/,
    );

    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-pr-fast-"));
    try {
      const targetFile = path.join(dir, "pr-body.md");
      await expect(
        writePrBody("tap-dot", 5, "Kiểm tra vòng lặp nhanh.", targetFile),
      ).rejects.toThrow(/--fast mode \(1 viewport only\)/);

      vi.mocked(assertVerifiedBuild).mockResolvedValue({
        verdict: "PASS",
        mode: "full",
        game: "tap-dot",
        commit: head,
        dirty: false,
      } as VerifyReport);
      await writePrBody("tap-dot", 5, "Kiểm tra menu.", targetFile);
      expect((await readFile(targetFile, "utf8")).trim()).toBe(validBody);
    } finally {
      await rm(dir, RM_TEMP);
    }
  });
});

describe("pr-policy (git diff + GITHUB_EVENT_PATH, no checkGameCi circular dependency)", () => {
  let workDir: string;

  beforeEach(async () => {
    workDir = await mkdtemp(path.join(tmpdir(), "fanplay-pr-policy-"));
  });

  afterEach(async () => {
    await rm(workDir, RM_TEMP);
  });

  async function initGameRepo() {
    await gitIn(workDir, "init", "-b", "game/tap-dot");
    await writeRepoFile(
      workDir,
      "games/tap-dot/e2e/gameplay.spec.ts",
      'test("shows the menu", async () => {});\ntest("plays a round", async () => {});\n',
    );
    await writeRepoFile(
      workDir,
      "games/tap-dot/e2e/extra.spec.ts",
      'test("clears bonus", async () => {});\n',
    );
    for (const wrapper of CONTRACT_WRAPPERS) {
      await writeRepoFile(
        workDir,
        `games/tap-dot/${wrapper}`,
        await readFile(path.join(TEMPLATE_DIR, wrapper), "utf8"),
      );
    }
    await writeRepoFile(workDir, "games/tap-dot/readiness.allow.json", '{"acknowledged":[]}\n');
    await writeRepoFile(workDir, "games/tap-dot/src/main.ts", "export const v = 1;\n");
    await gitIn(workDir, "add", ".");
    await gitIn(workDir, "commit", "-m", "base");
    return gitIn(workDir, "rev-parse", "HEAD");
  }

  it("skips non-pull_request events and PRs targeting main", async () => {
    const baseSha = await initGameRepo();
    expect(await checkPrPolicy({ cwd: workDir, eventName: "push" })).toEqual({
      status: "skipped",
      reason: 'event "push" is not pull_request or pull_request_target',
    });
    expect(
      await checkPrPolicy({
        cwd: workDir,
        eventName: "pull_request",
        baseRef: "main",
        headRef: "game/tap-dot",
        baseSha,
        headSha: baseSha,
      }),
    ).toEqual({
      status: "skipped",
      reason: 'target branch "main" is not game/<slug>',
    });
  });

  it(
    "validates GITHUB_EVENT_PATH on issue/* -> game/<slug>, sync/* -> game/<slug>, and game/_policy-test",
    SLOW,
    async () => {
      const baseSha = await initGameRepo();
      await gitIn(workDir, "checkout", "-b", "issue/5-tap-dot");
      await writeRepoFile(workDir, "games/tap-dot/src/main.ts", "export const v = 2;\n");
      await gitIn(workDir, "add", ".");
      await gitIn(workDir, "commit", "-m", "feature");
      const headSha = await gitIn(workDir, "rev-parse", "HEAD");

      const eventFile = path.join(workDir, "event.json");
      await writeFile(
        eventFile,
        JSON.stringify({
          repository: { full_name: repo },
          pull_request: {
            draft: false,
            body: makeBody(headSha),
            base: { ref: "game/tap-dot", sha: baseSha, repo: { full_name: repo } },
            head: { ref: "issue/5-tap-dot", sha: headSha, repo: { full_name: repo } },
          },
        }),
        "utf8",
      );

      vi.stubEnv("GITHUB_REPOSITORY", "Park-Hip/fanplay-studio");
      vi.stubEnv("GITHUB_EVENT_NAME", "pull_request");
      vi.stubEnv("GITHUB_EVENT_PATH", eventFile);
      const res = await checkPrPolicy({
        cwd: workDir,
        env: {
          GITHUB_REPOSITORY: "Park-Hip/fanplay-studio",
          GITHUB_EVENT_NAME: "pull_request",
          GITHUB_EVENT_PATH: eventFile,
        },
      });
      expect(res).toEqual({
        status: "passed",
        kind: "issue",
        slug: "tap-dot",
        issue: 5,
        baseRef: "game/tap-dot",
        headRef: "issue/5-tap-dot",
        baseSha,
        headSha,
      });
      expect(api).not.toHaveBeenCalled();

      const policyTestRes = await checkPrPolicy({
        cwd: workDir,
        baseRef: "game/_policy-test",
        headRef: "issue/5-tap-dot",
        baseSha,
        headSha,
        repo,
        body: makeBody(headSha, "tap-dot"),
      });
      expect(policyTestRes.status).toBe("passed");

      // Sync content rules (changes must equal main, no game files) are in pr-policy-sync.test.ts.
      await gitIn(workDir, "branch", "main", baseSha);
      const syncRes = await checkPrPolicy({
        cwd: workDir,
        baseRef: "game/tap-dot",
        headRef: "sync/tap-dot-main",
        baseSha,
        headSha: baseSha,
        repo,
        authorLogin: "owner",
        ownerLogin: "owner",
        mainRef: "main",
        body: "Đồng bộ nhánh main vào nhánh game.",
      });
      expect(syncRes).toEqual({
        status: "passed",
        kind: "sync",
        baseRef: "game/tap-dot",
        headRef: "sync/tap-dot-main",
        headSha: baseSha,
      });
    },
  );

  it(
    "rejects out-of-scope files, contract edits, readiness.allow.json edits, deleted tests, and invalid branches",
    SLOW,
    async () => {
      const baseSha = await initGameRepo();

      const commitMutation = async (branch: string, rel: string, content: string) => {
        await gitIn(workDir, "checkout", "-B", branch, baseSha);
        await writeRepoFile(workDir, rel, content);
        await gitIn(workDir, "add", ".");
        await gitIn(workDir, "commit", "-m", branch);
        return gitIn(workDir, "rev-parse", "HEAD");
      };

      const outSha = await commitMutation("issue/5-tap-dot", "tools/hack.ts", "export {};\n");
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha: outSha,
          body: makeBody(outSha),
        }),
      ).rejects.toThrow(/outside its scope: tools\/hack\.ts/);

      const e2ePkgSha = await commitMutation(
        "issue/5-tap-dot",
        "packages/playables-e2e/src/contract.ts",
        "export const weakened = true;\n",
      );
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha: e2ePkgSha,
          body: makeBody(e2ePkgSha),
        }),
      ).rejects.toThrow(/outside its scope: packages\/playables-e2e\/src\/contract\.ts/);

      const contractSha = await commitMutation(
        "issue/5-tap-dot",
        "games/tap-dot/e2e/contract.spec.ts",
        "// edited\n",
      );
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha: contractSha,
          body: makeBody(contractSha),
        }),
      ).rejects.toThrow(
        /Forbidden modification to contract wrapper games\/tap-dot\/e2e\/contract\.spec\.ts/,
      );

      const playwrightConfigSha = await commitMutation(
        "issue/5-tap-dot",
        "games/tap-dot/playwright.config.ts",
        "// edited config\n",
      );
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha: playwrightConfigSha,
          body: makeBody(playwrightConfigSha),
        }),
      ).rejects.toThrow(
        /Forbidden modification to contract wrapper games\/tap-dot\/playwright\.config\.ts/,
      );

      // Even if the base branch already had a non-matching wrapper, pr-policy verifies head against templates/game-shell.
      await gitIn(workDir, "checkout", "-B", "game/drifted-base", baseSha);
      await writeRepoFile(workDir, "games/tap-dot/playwright.config.ts", "// drifted on base\n");
      await gitIn(workDir, "add", ".");
      await gitIn(workDir, "commit", "-m", "drifted base");
      const driftedBaseSha = await gitIn(workDir, "rev-parse", "HEAD");
      await gitIn(workDir, "checkout", "-B", "issue/5-tap-dot", driftedBaseSha);
      await writeRepoFile(workDir, "games/tap-dot/src/main.ts", "export const v = 99;\n");
      await gitIn(workDir, "add", ".");
      await gitIn(workDir, "commit", "-m", "touch src on drifted base");
      const driftedHeadSha = await gitIn(workDir, "rev-parse", "HEAD");
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha: driftedBaseSha,
          headSha: driftedHeadSha,
          body: makeBody(driftedHeadSha),
        }),
      ).rejects.toThrow(/does not match templates\/game-shell\/playwright\.config\.ts/);

      const readinessSha = await commitMutation(
        "issue/5-tap-dot",
        "games/tap-dot/readiness.allow.json",
        '{"acknowledged":[{"rule":"x"}]}\n',
      );
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha: readinessSha,
          body: makeBody(readinessSha),
        }),
      ).rejects.toThrow(/Forbidden modification to games\/tap-dot\/readiness\.allow\.json/);

      const extraDeletedSha = await commitMutation(
        "issue/5-tap-dot",
        "games/tap-dot/e2e/extra.spec.ts",
        "// emptied\n",
      );
      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "issue/5-tap-dot",
          baseSha,
          headSha: extraDeletedSha,
          body: makeBody(extraDeletedSha),
        }),
      ).rejects.toThrow(/Deleted test\(s\) in games\/tap-dot\/e2e\/extra\.spec\.ts/);

      await expect(
        checkPrPolicy({
          cwd: workDir,
          repo,
          baseRef: "game/tap-dot",
          headRef: "feat/random",
          baseSha,
          headSha: baseSha,
          body: makeBody(baseSha),
        }),
      ).rejects.toThrow(/must come from issue\/<issue>-tap-dot or sync\/\*/);
    },
  );

  it("does not demand the playthrough wrapper from legacy slug tap-dot", SLOW, async () => {
    const baseSha = await initGameRepo();
    // Legacy game branch predates the playthrough wrapper: drop it on the base branch,
    // then open an ordinary issue PR that only touches game source.
    await gitIn(workDir, "checkout", "-B", "game/tap-dot", baseSha);
    await rm(path.join(workDir, "games/tap-dot/e2e/playthrough.spec.ts"));
    await gitIn(workDir, "add", ".");
    await gitIn(workDir, "commit", "-m", "legacy base without playthrough wrapper");
    const legacyBaseSha = await gitIn(workDir, "rev-parse", "HEAD");
    await gitIn(workDir, "checkout", "-B", "issue/5-tap-dot", legacyBaseSha);
    await writeRepoFile(workDir, "games/tap-dot/src/main.ts", "export const v = 3;\n");
    await gitIn(workDir, "add", ".");
    await gitIn(workDir, "commit", "-m", "touch src on legacy base");
    const headSha = await gitIn(workDir, "rev-parse", "HEAD");

    const res = await checkPrPolicy({
      cwd: workDir,
      repo,
      baseRef: "game/tap-dot",
      headRef: "issue/5-tap-dot",
      baseSha: legacyBaseSha,
      headSha,
      body: makeBody(headSha),
    });
    expect(res.status).toBe("passed");
  });
});

describe("playthrough wrapper lock", () => {
  it("exempts exactly the pre-v0.4 slugs tap-dot and color-slide from the playthrough wrapper", () => {
    expect([...LEGACY_PLAYTHROUGH_EXEMPT_SLUGS].sort()).toEqual(["color-slide", "tap-dot"]);
    expect(CONTRACT_WRAPPERS).toContain("e2e/playthrough.spec.ts");
  });

  it("forbids editing the playthrough wrapper in a game PR", () => {
    expect(() => {
      validateIssuePrFilePaths("some-new-game", ["games/some-new-game/e2e/playthrough.spec.ts"]);
    }).toThrow(
      /Forbidden modification to contract wrapper games\/some-new-game\/e2e\/playthrough\.spec\.ts/,
    );
  });
});

describe("pr-check", () => {
  it("enforces CI check, contract/readiness locks, and supports --allow-merged", async () => {
    setupPrCheckMock();
    await expect(checkGamePr(11)).resolves.toEqual({
      issue: 5,
      base: "game/tap-dot",
      sha: head,
      merged: false,
    });

    setupPrCheckMock({ conclusion: "failure" });
    await expect(checkGamePr(11)).rejects.toThrow(/CI workflow must succeed/);

    setupPrCheckMock({ checkUrl: `https://github.com/${repo}/actions/runs/99/job/1` });
    await expect(checkGamePr(11)).rejects.toThrow(/successful check job from the CI run/);

    setupPrCheckMock({ filename: "games/tap-dot/readiness.allow.json", patch: "@@ -1 +1 @@\n+{}" });
    await expect(checkGamePr(11)).rejects.toThrow(/readiness\.allow\.json/);

    setupPrCheckMock({ merged: true });
    await expect(checkGamePr(11)).rejects.toThrow(/already merged/);
    await expect(checkGamePr(11, undefined, { allowMerged: true })).resolves.toEqual({
      issue: 5,
      base: "game/tap-dot",
      sha: head,
      merged: true,
    });
  });
});

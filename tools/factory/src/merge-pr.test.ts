import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { api, apiPages, gh, git, repoName } from "./github.ts";
import { mergeGamePr } from "./merge-pr.ts";
import { readPrBody, writePrBody } from "./pr-body.ts";
import { assertVerifiedBuild } from "./verified-build.ts";
import type { VerifyReport } from "./verify.ts";

vi.mock("./github.ts");
vi.mock("./verified-build.ts");

const repo = "owner/fanplay";
const head = "a".repeat(40);
const base = "b".repeat(40);
const mainRule = "rules/branches/main";
const runUrl = `https://github.com/${repo}/actions/runs/55`;

const validBody = `## Issue

Refs #5

## Thay đổi

Kiểm tra menu.

## Kiểm chứng

SHA: ${head}

Verify tap-dot: PASS

[Ảnh và báo cáo E2E (\`e2e-evidence\`)](https://github.com/${repo}/commit/${head}/checks)`;

const verdict = (login: string, result: string, sha: string, id = 1) => ({
  id,
  user: { login },
  body: `VERDICT: ${result}\nSHA: ${sha}\nTiêu chí đã kiểm.`,
});

function fixture(
  options: {
    body?: string;
    base?: string;
    conclusion?: string;
    checkUrl?: string;
    comments?: ReturnType<typeof verdict>[];
    confirmMerge?: boolean;
  } = {},
) {
  let merged = false;
  function apiResponse(endpoint: string) {
    if (endpoint.endsWith("/pulls/11")) {
      return {
        state: merged ? "closed" : "open",
        merged,
        body: options.body ?? validBody,
        changed_files: 1,
        user: { login: "builder" },
        base: { ref: options.base ?? "game/tap-dot", sha: base, repo: { full_name: repo } },
        head: { ref: "issue/5-tap-dot", sha: head, repo: { full_name: repo } },
      };
    }
    if (endpoint.endsWith("/issues/5"))
      return { state: "open", labels: [{ name: "game:tap-dot" }] };
    if (endpoint.includes("/actions/workflows/ci.yml/runs?")) {
      return {
        workflow_runs: [
          {
            conclusion: options.conclusion ?? "success",
            head_sha: head,
            head_branch: "issue/5-tap-dot",
            html_url: runUrl,
          },
        ],
      };
    }
    if (endpoint.endsWith(mainRule)) return [{ type: "update" }];
    if (endpoint.endsWith("/rules/branches/game%2Ftap-dot")) {
      return [
        {
          type: "required_status_checks",
          parameters: { required_status_checks: [{ context: "check", integration_id: 15368 }] },
        },
      ];
    }
    if (endpoint === "user") return { login: "chief" };
    if (endpoint === `repos/${repo}`)
      return { default_branch: "main", permissions: { admin: false, push: true } };
    throw new Error(`Unexpected GitHub API request: ${endpoint}`);
  }
  function pageResponse(endpoint: string) {
    if (endpoint.endsWith("/files")) return [{ filename: "games/tap-dot/e2e/gameplay.spec.ts" }];
    if (endpoint.endsWith("/comments"))
      return options.comments ?? [verdict("reviewer", "PASS", head)];
    throw new Error(`Unexpected paginated GitHub API request: ${endpoint}`);
  }
  vi.mocked(api).mockImplementation((endpoint) => Promise.resolve(apiResponse(endpoint)));
  vi.mocked(apiPages).mockImplementation((endpoint) => Promise.resolve(pageResponse(endpoint)));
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
    if (command === "pr" && subcommand === "merge") merged = options.confirmMerge !== false;
    return Promise.resolve("");
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("FACTORY_REVIEWER_LOGIN", "reviewer");
  vi.stubEnv("FACTORY_CHIEF_LOGIN", "chief");
  vi.mocked(repoName).mockResolvedValue(repo);
});

afterEach(() => vi.unstubAllEnvs());

describe("game PR gate", () => {
  it("generates the GitHub template from a clean verified head", async () => {
    vi.mocked(git)
      .mockResolvedValueOnce("issue/5-tap-dot")
      .mockResolvedValueOnce(head)
      .mockResolvedValueOnce("");
    vi.mocked(assertVerifiedBuild).mockResolvedValue({
      game: "tap-dot",
      commit: head,
      dirty: false,
    } as VerifyReport);
    const file = path.join(await mkdtemp(path.join(tmpdir(), "fanplay-pr-")), "body.md");
    await writePrBody("tap-dot", 5, "Kiểm tra menu.", file);
    const body = await readFile(file, "utf8");
    expect(body.trim()).toBe(validBody);
    expect(readPrBody(body, repo, "tap-dot", head)).toBe(5);
    expect(() => readPrBody(body, repo, "tap-dot", base)).toThrow(/current head|at head/);
  });

  it.each([
    { body: "Closes #5\n\nVerify tap-dot: PASS", error: /PR body must follow/ },
    { base: "main", error: /Only PRs into game/ },
    { conclusion: "failure", error: /CI workflow must succeed/ },
    {
      comments: [verdict("reviewer", "PASS", base), verdict("builder", "PASS", head, 2)],
      error: /Latest verdict from reviewer/,
    },
    {
      comments: [verdict("reviewer", "PASS", head), verdict("reviewer", "FAIL", head, 2)],
      error: /Latest verdict from reviewer/,
    },
  ])("blocks writes when $error", async ({ error, ...options }) => {
    fixture(options);
    await expect(mergeGamePr(11, true)).rejects.toThrow(error);
    expect(gh).not.toHaveBeenCalled();
  });

  it("checks a passing PR without making changes by default", async () => {
    fixture();
    await mergeGamePr(11, false);
    expect(gh).toHaveBeenCalledExactlyOnceWith(
      "pr",
      "checks",
      "11",
      "--repo",
      repo,
      "--json",
      "name,state,link,bucket",
    );
  });

  it("rejects a green check from another run", async () => {
    fixture({ checkUrl: `https://github.com/${repo}/actions/runs/99/job/1` });
    await expect(mergeGamePr(11, true)).rejects.toThrow(/successful check job from the CI run/);
    expect(gh).toHaveBeenCalledTimes(1);
  });

  it("pins the merge to the reviewed SHA and closes the issue after confirmation", async () => {
    fixture();
    await mergeGamePr(11, true);
    expect(gh).toHaveBeenNthCalledWith(
      2,
      "pr",
      "merge",
      "11",
      "--repo",
      repo,
      "--squash",
      "--match-head-commit",
      head,
    );
    expect(gh).toHaveBeenNthCalledWith(3, "issue", "close", "5", "--repo", repo);
  });

  it("keeps the issue open if GitHub has not confirmed a merge", async () => {
    fixture({ confirmMerge: false });
    await expect(mergeGamePr(11, true)).rejects.toThrow(/has not confirmed/);
    expect(gh).toHaveBeenCalledTimes(2);
  });
});

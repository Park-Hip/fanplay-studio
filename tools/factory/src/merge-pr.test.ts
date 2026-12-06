import { readFile, mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { checkGamePr } from "./game-pr.ts";
import { api, apiPages, gh, git, repoName } from "./github.ts";
import { mergeGamePr } from "./merge-pr.ts";
import { parsePrBody, readPrBody, writePrBody } from "./pr-body.ts";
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

const defaultBaseSpec = 'test("shows the menu", async () => {});\n';
const defaultHeadSpec = `${defaultBaseSpec}test("plays a round", async () => {});\n`;
const defaultPatch =
  '@@ -1 +1,2 @@\n test("shows the menu", async () => {});\n+test("plays a round", async () => {});';

const verdict = (login: string, result: string, sha: string, id = 1) => ({
  id,
  user: { login },
  body: `VERDICT: ${result}\nSHA: ${sha}\nTiêu chí đã kiểm.`,
});

const encodeSpec = (text: string | null) => {
  if (text === null) throw new Error("gh: Not Found (HTTP 404)");
  return {
    type: "file",
    encoding: "base64",
    content: Buffer.from(text, "utf8").toString("base64"),
  };
};

function fixture(
  options: {
    body?: string;
    base?: string;
    conclusion?: string;
    checkUrl?: string;
    comments?: ReturnType<typeof verdict>[];
    confirmMerge?: boolean;
    baseSpec?: string | null;
    headSpec?: string | null;
    extraBaseSpec?: string | null;
    extraHeadSpec?: string | null;
    extraPatch?: string;
    patch?: string;
  } = {},
) {
  let merged = false;
  const hasExtra =
    options.extraBaseSpec !== undefined ||
    options.extraHeadSpec !== undefined ||
    options.extraPatch !== undefined;
  function apiResponse(endpoint: string) {
    if (endpoint.endsWith("/pulls/11")) {
      return {
        state: merged ? "closed" : "open",
        merged,
        body: options.body ?? validBody,
        changed_files: hasExtra ? 2 : 1,
        user: { login: "builder" },
        base: { ref: options.base ?? "game/tap-dot", sha: base, repo: { full_name: repo } },
        head: { ref: "issue/5-tap-dot", sha: head, repo: { full_name: repo } },
      };
    }
    if (endpoint.endsWith(`/contents/games/tap-dot/e2e/gameplay.spec.ts?ref=${base}`))
      return encodeSpec(options.baseSpec === undefined ? defaultBaseSpec : options.baseSpec);
    if (endpoint.endsWith(`/contents/games/tap-dot/e2e/gameplay.spec.ts?ref=${head}`))
      return encodeSpec(options.headSpec === undefined ? defaultHeadSpec : options.headSpec);
    if (endpoint.endsWith(`/contents/games/tap-dot/e2e/extra.spec.ts?ref=${base}`))
      return encodeSpec(options.extraBaseSpec ?? null);
    if (endpoint.endsWith(`/contents/games/tap-dot/e2e/extra.spec.ts?ref=${head}`))
      return encodeSpec(options.extraHeadSpec ?? null);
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
    if (endpoint.endsWith("/files")) {
      return [
        {
          filename: "games/tap-dot/e2e/gameplay.spec.ts",
          additions: 1,
          patch: options.patch ?? defaultPatch,
        },
        ...(hasExtra
          ? [
              {
                filename: "games/tap-dot/e2e/extra.spec.ts",
                additions: options.extraPatch ? 1 : 0,
                patch: options.extraPatch ?? "@@ -1 +0,0 @@\n-test('extra', fn);",
              },
            ]
          : []),
      ];
    }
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
  it("generates the GitHub template from a clean verified head and supports --replaced-test", async () => {
    vi.mocked(git).mockImplementation((...args) =>
      Promise.resolve(
        args[0] === "branch" ? "issue/5-tap-dot" : args[0] === "rev-parse" ? head : "",
      ),
    );
    vi.mocked(assertVerifiedBuild).mockResolvedValue({
      game: "tap-dot",
      commit: head,
      dirty: false,
    } as VerifyReport);
    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-pr-"));
    const plainFile = path.join(dir, "body.md");
    await writePrBody("tap-dot", 5, "Kiểm tra menu.", plainFile);
    const body = await readFile(plainFile, "utf8");
    expect(body.trim()).toBe(validBody);
    expect(readPrBody(body, repo, "tap-dot", head)).toBe(5);
    expect(() => readPrBody(body, repo, "tap-dot", base)).toThrow(/current head|at head/);

    const replacedFile = path.join(dir, "replaced.md");
    await writePrBody("tap-dot", 5, "Đổi tên test mẫu.", replacedFile, [
      "shows the menu with the best score=>shows the menu",
      "freezes the round timer while paused=>freezes the round timer",
    ]);
    expect(parsePrBody(await readFile(replacedFile, "utf8"), repo, "tap-dot", head)).toEqual({
      issue: 5,
      replacedTests: [
        { from: "shows the menu with the best score", to: "shows the menu" },
        { from: "freezes the round timer while paused", to: "freezes the round timer" },
      ],
    });
    await expect(
      writePrBody("tap-dot", 5, "Sai tên đích.", replacedFile, ["old test=>missing target"]),
    ).rejects.toThrow(/does not exist/);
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

  it("enforces the test gate in both pr-check and merge-pr", async () => {
    for (const [opts, pattern] of [
      [
        {
          baseSpec: 'test("shows the menu", fn);\ntest("plays a round", fn);\n',
          headSpec: 'test("shows the menu", fn);\n',
        },
        /Deleted test\(s\).*"plays a round"/,
      ],
      [
        { patch: "@@ -1 +1 @@\n+test.describe.skip('suite', () => {});" },
        /Forbidden `test\.describe\.skip`/,
      ],
      [
        { patch: "@@ -1 +1 @@\n+// eslint-disable-next-line" },
        /Forbidden `eslint-disable-next-line`/,
      ],
      [
        {
          body: `${validBody}\n\nTest thay thế: shows the menu -> wrong target`,
          baseSpec: 'test("shows the menu", fn);\n',
          headSpec: 'test("menu v2", fn);\n',
        },
        /does not exist .* at head/,
      ],
      [
        {
          extraBaseSpec: 'test("extra stage check", fn);\n',
          extraHeadSpec: null,
        },
        /Deleted test\(s\) in games\/tap-dot\/e2e\/extra\.spec\.ts.*"extra stage check"/,
      ],
      [
        {
          extraBaseSpec: null,
          extraHeadSpec: 'const u = "https://example.com"; test.skip("extra", fn);\n',
          extraPatch: '@@ -0,0 +1 @@\n+const u = "https://example.com"; test.skip("extra", fn);',
        },
        /Forbidden `test\.skip`/,
      ],
    ] as const) {
      fixture(opts);
      await expect(checkGamePr(11)).rejects.toThrow(pattern);
      await expect(mergeGamePr(11, true)).rejects.toThrow(pattern);
    }

    fixture({
      body: `${validBody}\n\nTest thay thế: shows the menu with the best score -> shows the menu`,
      baseSpec: 'test("shows the menu with the best score", fn);\n',
      headSpec: 'test("shows the menu", fn);\n',
    });
    await expect(checkGamePr(11)).resolves.toEqual({ issue: 5, base: "game/tap-dot", sha: head });
    await expect(mergeGamePr(11, false)).resolves.toBeUndefined();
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

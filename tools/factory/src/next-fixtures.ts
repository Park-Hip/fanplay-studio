import { vi } from "vitest";
import { api, apiPages, gh, repoName } from "./github.ts";
import type { RawComment } from "./next-state.ts";

export const REPO = "owner/fanplay";
export const BASE_SHA = "b".repeat(40);
export const OLD_SHA = "c".repeat(40);
export const HEAD_SHA = "a".repeat(40);
export const RUN_URL = `https://github.com/${REPO}/actions/runs/77`;

export function makePrBody(issue: number, sha = HEAD_SHA, slug = "tap-dot", extra = ""): string {
  const base = `## Issue

Refs #${issue}

## Thay đổi

Cập nhật vòng chơi.

## Kiểm chứng

SHA: ${sha}

Verify ${slug}: PASS

[Ảnh và báo cáo E2E (\`e2e-evidence\`)](https://github.com/${REPO}/commit/${sha}/checks)`;
  return extra ? `${base}\n\n${extra}` : base;
}

export function verdictComment(
  result: "PASS" | "FAIL" | "BLOCKED",
  sha: string,
  id: number,
  login = "reviewer",
): RawComment {
  return {
    id,
    created_at: new Date(1_700_000_000_000 + id * 60_000).toISOString(),
    html_url: `https://github.com/${REPO}/pull/11#issuecomment-${id}`,
    user: { login },
    body: `VERDICT: ${result}\nSHA: ${sha}\nChi tiết kiểm tra #${id}.`,
  };
}

export function diagnosisComment(id: number, login = "reviewer"): RawComment {
  return {
    id,
    created_at: new Date(1_700_000_000_000 + id * 60_000).toISOString(),
    html_url: `https://github.com/${REPO}/issues/5#issuecomment-${id}`,
    user: { login },
    body: `DIAGNOSIS: Nguyên nhân gốc ở bộ đếm thời gian.\nCách tái hiện: chạy song song 4 worker.`,
  };
}

export function ciRun(
  status: string,
  conclusion: string | null,
  sha = HEAD_SHA,
  branch = "issue/5-tap-dot",
) {
  return { id: 77, status, conclusion, head_sha: sha, head_branch: branch, html_url: RUN_URL };
}

const DEFAULT_BASE_SPEC = 'test("shows the menu", async () => {});\n';
const DEFAULT_HEAD_SPEC = `${DEFAULT_BASE_SPEC}test("plays a round", async () => {});\n`;
const DEFAULT_PATCH =
  '@@ -1 +1,2 @@\n test("shows the menu", async () => {});\n+test("plays a round", async () => {});';

function encodeContent(text: string) {
  return {
    type: "file",
    encoding: "base64",
    content: Buffer.from(text, "utf8").toString("base64"),
  };
}

export interface MockGithubConfig {
  issues?: {
    number: number;
    title?: string;
    state: "open" | "closed";
    body?: string | null;
  }[];
  openPrNumbers?: number[];
  prBody?: string;
  prHeadSha?: string | (() => string);
  prHeadRef?: string;
  baseSpec?: string;
  headSpec?: string;
  patch?: string;
  runs?: () => {
    id?: number;
    status?: string;
    conclusion: string | null;
    head_sha: string;
    head_branch: string;
    html_url: string;
  }[];
  jobs?: {
    name: string;
    conclusion: string | null;
    steps?: { name: string; conclusion: string | null }[];
  }[];
  checks?: () => { name: string; state: string; bucket: string; link: string }[];
  failedLog?: string;
  prComments?: RawComment[];
  issueComments?: RawComment[];
}

export function setupGithubMock(cfg: MockGithubConfig = {}): void {
  vi.mocked(repoName).mockResolvedValue(REPO);
  const issues = cfg.issues ?? [
    { number: 4, title: "[tap-dot] 1. Khung chơi", state: "closed", body: "Phụ thuộc: không" },
    { number: 5, title: "[tap-dot] 2. Menu gọn", state: "open", body: "Phụ thuộc: #4" },
  ];
  const openPrNumbers = cfg.openPrNumbers ?? [11];
  const getHeadSha = () =>
    typeof cfg.prHeadSha === "function" ? cfg.prHeadSha() : (cfg.prHeadSha ?? HEAD_SHA);
  const headRef = cfg.prHeadRef ?? "issue/5-tap-dot";

  vi.mocked(api).mockImplementation((endpoint: string) => {
    if (endpoint === `repos/${REPO}/branches/game/tap-dot`) {
      return Promise.resolve({ commit: { sha: BASE_SHA } });
    }
    if (endpoint === `repos/${REPO}/pulls/11`) {
      const sha = getHeadSha();
      return Promise.resolve({
        state: "open",
        draft: false,
        merged: false,
        html_url: `https://github.com/${REPO}/pull/11`,
        body: cfg.prBody ?? makePrBody(5, sha),
        changed_files: 1,
        user: { login: "builder" },
        base: { ref: "game/tap-dot", sha: BASE_SHA, repo: { full_name: REPO } },
        head: { ref: headRef, sha, repo: { full_name: REPO } },
      });
    }
    if (endpoint.startsWith(`repos/${REPO}/contents/games/tap-dot/e2e/gameplay.spec.ts?ref=`)) {
      const isBase = endpoint.endsWith(`ref=${BASE_SHA}`);
      return Promise.resolve(
        encodeContent(
          isBase ? (cfg.baseSpec ?? DEFAULT_BASE_SPEC) : (cfg.headSpec ?? DEFAULT_HEAD_SPEC),
        ),
      );
    }
    const issueMatch = /^repos\/owner\/fanplay\/issues\/(\d+)$/.exec(endpoint);
    if (issueMatch) {
      const num = Number(issueMatch[1]);
      const found = issues.find((i) => i.number === num);
      if (!found) return Promise.reject(new Error("HTTP 404"));
      return Promise.resolve({ state: found.state, labels: [{ name: "game:tap-dot" }] });
    }
    if (endpoint.includes("/actions/workflows/ci.yml/runs?")) {
      const sha = getHeadSha();
      const runs = cfg.runs
        ? cfg.runs()
        : [
            {
              id: 77,
              status: "completed",
              conclusion: "success",
              head_sha: sha,
              head_branch: headRef,
              html_url: RUN_URL,
            },
          ];
      return Promise.resolve({ workflow_runs: runs });
    }
    if (endpoint.endsWith("/actions/runs/77/jobs")) {
      return Promise.resolve({
        jobs: cfg.jobs ?? [
          {
            name: "check",
            conclusion: "failure",
            steps: [{ name: "Run pnpm test:e2e", conclusion: "failure" }],
          },
        ],
      });
    }
    return Promise.reject(new Error(`Unexpected api call: ${endpoint}`));
  });

  vi.mocked(apiPages).mockImplementation((endpoint: string) => {
    if (endpoint.startsWith(`repos/${REPO}/issues?labels=`)) {
      return Promise.resolve(
        issues.map((i) => ({
          number: i.number,
          title: i.title ?? `Issue #${i.number}`,
          state: i.state,
          body: i.body ?? null,
          html_url: `https://github.com/${REPO}/issues/${i.number}`,
        })),
      );
    }
    if (endpoint.startsWith(`repos/${REPO}/pulls?state=open&base=`)) {
      return Promise.resolve(openPrNumbers.map((number) => ({ number })));
    }
    if (endpoint === `repos/${REPO}/pulls/11/files`) {
      return Promise.resolve([
        {
          filename: "games/tap-dot/e2e/gameplay.spec.ts",
          additions: 1,
          patch: cfg.patch ?? DEFAULT_PATCH,
        },
      ]);
    }
    if (endpoint === `repos/${REPO}/issues/11/comments`) {
      return Promise.resolve(cfg.prComments ?? []);
    }
    if (endpoint === `repos/${REPO}/issues/5/comments`) {
      return Promise.resolve(cfg.issueComments ?? []);
    }
    return Promise.reject(new Error(`Unexpected apiPages call: ${endpoint}`));
  });

  vi.mocked(gh).mockImplementation((cmd: string, sub: string) => {
    if (cmd === "pr" && sub === "checks") {
      const list = cfg.checks
        ? cfg.checks()
        : [{ name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` }];
      return Promise.resolve(JSON.stringify(list));
    }
    if (cmd === "run" && sub === "view") {
      return Promise.resolve(cfg.failedLog ?? "");
    }
    return Promise.resolve("");
  });
}

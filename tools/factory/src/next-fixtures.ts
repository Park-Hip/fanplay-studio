import { vi } from "vitest";
import { api, apiPages, gh, repoName } from "./github.ts";
import type { RawComment, RawReview } from "./next-state.ts";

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

export function reviewItem(
  state: "APPROVED" | "CHANGES_REQUESTED" | "COMMENTED" | "DISMISSED",
  commitId: string | null,
  order: number,
  login = "reviewer",
): RawReview {
  return {
    id: 500 + order,
    state,
    body: `SHA: ${commitId ?? "none"}\nChi tiết review #${order}.`,
    commit_id: commitId,
    submitted_at: new Date(1_700_000_000_000 + order * 60_000).toISOString(),
    html_url: `https://github.com/${REPO}/pull/11#pullrequestreview-${500 + order}`,
    user: { login },
  };
}

export function diagnosisComment(order: number, login = "reviewer"): RawComment {
  return {
    id: order,
    created_at: new Date(1_700_000_000_000 + order * 60_000).toISOString(),
    html_url: `https://github.com/${REPO}/issues/5#issuecomment-${order}`,
    user: { login },
    body: `DIAGNOSIS: Nguyên nhân gốc ở bộ đếm thời gian.\nCách tái hiện: chạy song song 4 worker.`,
  };
}

export function blockedComment(
  order: number,
  options: { login?: string; sha?: string; target?: "pr" | "issue"; summary?: string } = {},
): RawComment {
  const login = options.login ?? "builder";
  const pathPart = options.target === "issue" ? "issues/5" : "pull/11";
  const shaLine = options.sha ? `\nSHA: ${options.sha}` : "";
  return {
    id: order,
    created_at: new Date(1_700_000_000_000 + order * 60_000).toISOString(),
    html_url: `https://github.com/${REPO}/${pathPart}#issuecomment-${order}`,
    user: { login },
    body: `BLOCKED: ${options.summary ?? "Hai lần sửa liên tiếp vẫn lỗi E2E"}${shaLine}`,
  };
}

export function ciRun(
  status: string,
  conclusion: string | null,
  sha = HEAD_SHA,
  order = 1,
  branch = "issue/5-tap-dot",
) {
  return {
    id: 70 + order,
    status,
    conclusion,
    head_sha: sha,
    head_branch: branch,
    updated_at: new Date(1_700_000_000_000 + order * 60_000).toISOString(),
    html_url: RUN_URL,
  };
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
  closedPrs?: { number: number; headRef: string; mergedAt?: string | null }[];
  mainPrs?: {
    number: number;
    state: "open" | "closed";
    headRef: string;
    headSha?: string;
    mergedAt?: string | null;
  }[];
  branches?: { name: string; sha?: string }[];
  prBody?: string;
  prHeadSha?: string | (() => string);
  prHeadRef?: string;
  prHeadRepo?: string | null;
  prDraft?: boolean;
  prMerged?: () => boolean;
  prAutoMerge?: boolean;
  filename?: string;
  /** Extra changed files beside the spec, e.g. `pnpm-lock.yaml` (counted in `changed_files`). */
  extraFiles?: readonly string[];
  /** `head_sha` of workflow runs fetched by id (a failed check's own run); defaults to the PR head. */
  otherRunHeadSha?: string;
  /** Completed `policy` check-runs per commit SHA, newest conclusion first (ADR-010). */
  policyChecks?: Record<string, { conclusion: string; completedAt?: string }>;
  baseSpec?: string;
  headSpec?: string;
  patch?: string;
  runs?: () => ReturnType<typeof ciRun>[];
  branchRuns?: ReturnType<typeof ciRun>[];
  jobs?: {
    name: string;
    conclusion: string | null;
    steps?: { name: string; conclusion: string | null }[];
  }[];
  checks?: () => { name: string; state: string; bucket: string; link: string }[];
  failedLog?: string;
  reviews?: RawReview[];
  prComments?: RawComment[];
  issueComments?: RawComment[];
  issueCommentsMap?: Record<number, RawComment[]>;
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
  const headRepo = cfg.prHeadRepo === undefined ? REPO : cfg.prHeadRepo;

  vi.mocked(api).mockImplementation((endpoint: string) => {
    if (endpoint === `repos/${REPO}/branches/game/tap-dot`) {
      return Promise.resolve({ commit: { sha: BASE_SHA } });
    }
    if (endpoint === `repos/${REPO}/pulls/11`) {
      const sha = getHeadSha();
      const merged = cfg.prMerged ? cfg.prMerged() : false;
      return Promise.resolve({
        state: merged ? "closed" : "open",
        draft: Boolean(cfg.prDraft),
        merged,
        auto_merge: cfg.prAutoMerge ? { merge_method: "squash" } : null,
        html_url: `https://github.com/${REPO}/pull/11`,
        body: cfg.prBody ?? makePrBody(5, sha),
        changed_files: 1 + (cfg.extraFiles?.length ?? 0),
        user: { login: "builder" },
        base: { ref: "game/tap-dot", sha: BASE_SHA, repo: { full_name: REPO } },
        head: {
          ref: headRef,
          sha,
          repo: headRepo !== null ? { full_name: headRepo } : null,
        },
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
      if (!endpoint.includes("head_sha=") && cfg.branchRuns) {
        return Promise.resolve({ workflow_runs: cfg.branchRuns });
      }
      const runs = cfg.runs ? cfg.runs() : [ciRun("completed", "success", sha, 1, headRef)];
      return Promise.resolve({ workflow_runs: runs });
    }
    if (/\/actions\/runs\/\d+$/.test(endpoint)) {
      return Promise.resolve({ head_sha: cfg.otherRunHeadSha ?? getHeadSha() });
    }
    const policyMatch = /\/commits\/([0-9a-f]+)\/check-runs\?check_name=policy/.exec(endpoint);
    if (policyMatch?.[1] !== undefined) {
      const found = cfg.policyChecks?.[policyMatch[1]];
      return Promise.resolve({
        check_runs: found
          ? [{ conclusion: found.conclusion, completed_at: found.completedAt ?? null }]
          : [],
      });
    }
    if (/\/actions\/runs\/\d+\/jobs$/.test(endpoint)) {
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
    if (endpoint === `repos/${REPO}/branches`) {
      const list = cfg.branches ?? [{ name: "game/tap-dot", sha: BASE_SHA }];
      return Promise.resolve(
        list.map((b) => ({ name: b.name, commit: { sha: b.sha ?? BASE_SHA } })),
      );
    }
    if (endpoint === `repos/${REPO}/issues?state=open`) {
      return Promise.resolve(
        issues
          .filter((i) => i.state === "open")
          .map((i) => ({
            number: i.number,
            title: i.title ?? `Issue #${i.number}`,
            state: i.state,
            body: i.body ?? null,
            labels: [{ name: "game:tap-dot" }],
            html_url: `https://github.com/${REPO}/issues/${i.number}`,
          })),
      );
    }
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
    if (endpoint.startsWith(`repos/${REPO}/pulls?state=`) && endpoint.includes("base=main")) {
      return Promise.resolve(
        (cfg.mainPrs ?? []).map((m) => ({
          number: m.number,
          state: m.state,
          merged_at: m.mergedAt ?? null,
          base: { ref: "main" },
          head: { ref: m.headRef, sha: m.headSha ?? BASE_SHA },
        })),
      );
    }
    if (endpoint === `repos/${REPO}/pulls?state=open`) {
      return Promise.resolve(
        openPrNumbers.map((number) => ({
          number,
          state: "open" as const,
          merged_at: null,
          base: { ref: "game/tap-dot" },
          head: { ref: headRef, sha: getHeadSha() },
        })),
      );
    }
    if (endpoint.startsWith(`repos/${REPO}/pulls?state=`)) {
      const openItems = openPrNumbers.map((number) => ({
        number,
        state: "open" as const,
        merged_at: null,
        head: { ref: headRef },
      }));
      const closedItems = (cfg.closedPrs ?? []).map((c) => ({
        number: c.number,
        state: "closed" as const,
        merged_at: c.mergedAt ?? null,
        head: { ref: c.headRef },
      }));
      return Promise.resolve([...openItems, ...closedItems]);
    }
    if (endpoint === `repos/${REPO}/pulls/11/files`) {
      return Promise.resolve([
        {
          filename: cfg.filename ?? "games/tap-dot/e2e/gameplay.spec.ts",
          additions: 1,
          patch: cfg.patch ?? DEFAULT_PATCH,
        },
        ...(cfg.extraFiles ?? []).map((filename) => ({ filename, additions: 0 })),
      ]);
    }
    if (endpoint === `repos/${REPO}/pulls/11/reviews`) {
      return Promise.resolve(cfg.reviews ?? []);
    }
    if (endpoint === `repos/${REPO}/issues/11/comments`) {
      return Promise.resolve(cfg.prComments ?? []);
    }
    const issueCommentMatch = /^repos\/owner\/fanplay\/issues\/(\d+)\/comments$/.exec(endpoint);
    if (issueCommentMatch) {
      const num = Number(issueCommentMatch[1]);
      if (cfg.issueCommentsMap?.[num]) return Promise.resolve(cfg.issueCommentsMap[num]);
      if (num === 5) return Promise.resolve(cfg.issueComments ?? []);
      return Promise.resolve([]);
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

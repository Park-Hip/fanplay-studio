import type {
  GameGitHubData,
  RawReportComment,
  RawReportIssue,
  RawReportPr,
  RawWorkflowRun,
} from "./report-types.ts";

export function makeComment(
  id: number,
  login: string,
  createdAt: string,
  body: string,
): RawReportComment {
  return { id, user: { login }, created_at: createdAt, body };
}

export function makeIssue(
  overrides: Partial<RawReportIssue> & Pick<RawReportIssue, "number" | "title" | "created_at">,
): RawReportIssue {
  return {
    body: "Phụ thuộc: không",
    state: "closed",
    closed_at: null,
    user: { login: "chief-bot" },
    labels: [{ name: "game:demo-dot" }],
    comments: [],
    ...overrides,
  };
}

export function makePr(
  overrides: Partial<RawReportPr> &
    Pick<RawReportPr, "number" | "title" | "created_at" | "base" | "head">,
): RawReportPr {
  return {
    body: null,
    state: "closed",
    merged: true,
    closed_at: null,
    merged_at: null,
    user: { login: "builder-bot" },
    merged_by: { login: "chief-bot" },
    commits: [],
    comments: [],
    ...overrides,
  };
}

export function makeRun(
  overrides: Partial<RawWorkflowRun> &
    Pick<RawWorkflowRun, "id" | "head_branch" | "head_sha" | "created_at" | "updated_at">,
): RawWorkflowRun {
  return {
    status: "completed",
    conclusion: "success",
    run_started_at: overrides.created_at,
    ...overrides,
  };
}

export function sampleGameGitHubData(): GameGitHubData {
  const sha1a = "1".repeat(40);
  const sha1b = "2".repeat(40);
  const sha2 = "3".repeat(40);
  const sha3 = "4".repeat(40);
  const shaMain = "5".repeat(40);

  const issues: RawReportIssue[] = [
    makeIssue({
      number: 1,
      title: "[demo-dot] 1. Core loop",
      created_at: "2026-12-03T10:00:00Z",
      closed_at: "2026-12-03T10:45:00Z",
      comments: [
        makeComment(
          101,
          "reviewer-bot",
          "2026-12-03T10:28:00Z",
          "DIAGNOSIS: Missing deterministic advance in round timer\nPR: #10",
        ),
      ],
    }),
    makeIssue({
      number: 2,
      title: "[demo-dot] 2. Save best score",
      body: "Phụ thuộc: #1",
      created_at: "2026-12-03T10:00:30Z",
      closed_at: "2026-12-03T11:00:00Z",
    }),
    makeIssue({
      number: 3,
      title: "[demo-dot] 3. Fix flaky reload test",
      body: "Phụ thuộc: #2\n\n## Điều kiện tái hiện\nChạy song song 4 worker.",
      created_at: "2026-12-03T11:02:00Z",
      closed_at: "2026-12-03T11:25:00Z",
    }),
  ];

  const prs: RawReportPr[] = [
    makePr({
      number: 10,
      title: "[demo-dot] #1: Core loop",
      body: `Refs #1\nSHA: ${sha1b}`,
      base: { ref: "game/demo-dot", sha: "0".repeat(40) },
      head: { ref: "issue/1-demo-dot", sha: sha1b },
      created_at: "2026-12-03T10:12:00Z",
      merged_at: "2026-12-03T10:44:00Z",
      closed_at: "2026-12-03T10:44:00Z",
      merged_by: { login: "human-lead" },
      commits: [
        { sha: sha1a, date: "2026-12-03T10:11:30Z", author: "builder-bot" },
        { sha: sha1b, date: "2026-12-03T10:33:00Z", author: "builder-bot" },
      ],
      comments: [
        makeComment(201, "reviewer-bot", "2026-12-03T10:20:00Z", `VERDICT: FAIL\nSHA: ${sha1a}`),
        makeComment(202, "reviewer-bot", "2026-12-03T10:25:00Z", `VERDICT: FAIL\nSHA: ${sha1a}`),
        makeComment(203, "reviewer-bot", "2026-12-03T10:41:00Z", `VERDICT: PASS\nSHA: ${sha1b}`),
      ],
    }),
    makePr({
      number: 11,
      title: "[demo-dot] #2: Save best score",
      body: `Refs #2\nSHA: ${sha2}`,
      base: { ref: "game/demo-dot", sha: sha1b },
      head: { ref: "issue/2-demo-dot", sha: sha2 },
      created_at: "2026-12-03T10:48:00Z",
      merged_at: "2026-12-03T10:55:00Z",
      closed_at: "2026-12-03T10:55:00Z",
      merged_by: { login: "human-lead" },
      commits: [{ sha: sha2, date: "2026-12-03T10:47:30Z", author: "builder-bot" }],
      comments: [
        makeComment(204, "reviewer-bot", "2026-12-03T10:58:00Z", `VERDICT: PASS\nSHA: ${sha2}`),
      ],
    }),
    makePr({
      number: 12,
      title: "[demo-dot] #3: Fix flaky reload test",
      body: `Refs #3\nSHA: ${sha3}`,
      base: { ref: "game/demo-dot", sha: sha2 },
      head: { ref: "issue/3-demo-dot", sha: sha3 },
      created_at: "2026-12-03T11:10:00Z",
      merged_at: "2026-12-03T11:24:00Z",
      closed_at: "2026-12-03T11:24:00Z",
      merged_by: { login: "chief-bot" },
      commits: [{ sha: sha3, date: "2026-12-03T11:09:30Z", author: "builder-bot" }],
      comments: [
        makeComment(205, "reviewer-bot", "2026-12-03T11:20:00Z", `VERDICT: PASS\n\nSHA: ${sha3}`),
      ],
    }),
    makePr({
      number: 13,
      title: "[demo-dot] Ship Demo Dot",
      base: { ref: "main", sha: "9".repeat(40) },
      head: { ref: "game/demo-dot", sha: shaMain },
      user: { login: "chief-bot" },
      merged_by: { login: "human-lead" },
      created_at: "2026-12-03T11:27:00Z",
      merged_at: "2026-12-03T11:35:00Z",
      closed_at: "2026-12-03T11:35:00Z",
    }),
  ];

  const workflowRuns: RawWorkflowRun[] = [
    makeRun({
      id: 1,
      head_branch: "issue/1-demo-dot",
      head_sha: sha1a,
      conclusion: "success",
      created_at: "2026-12-03T10:12:00Z",
      updated_at: "2026-12-03T10:18:00Z",
    }),
    makeRun({
      id: 2,
      head_branch: "issue/1-demo-dot",
      head_sha: sha1b,
      conclusion: "success",
      created_at: "2026-12-03T10:33:30Z",
      updated_at: "2026-12-03T10:38:00Z",
    }),
    makeRun({
      id: 3,
      head_branch: "issue/2-demo-dot",
      head_sha: sha2,
      conclusion: "success",
      created_at: "2026-12-03T10:48:00Z",
      updated_at: "2026-12-03T10:52:00Z",
    }),
    makeRun({
      id: 4,
      head_branch: "issue/3-demo-dot",
      head_sha: sha3,
      conclusion: "success",
      created_at: "2026-12-03T11:10:00Z",
      updated_at: "2026-12-03T11:13:00Z",
    }),
    makeRun({
      id: 5,
      head_branch: "game/demo-dot",
      head_sha: shaMain,
      conclusion: "success",
      created_at: "2026-12-03T11:27:30Z",
      updated_at: "2026-12-03T11:33:00Z",
    }),
  ];

  return { repo: "owner/fanplay", slug: "demo-dot", issues, prs, workflowRuns };
}

export const SAMPLE_MAUSBOT_JSONL = [
  JSON.stringify({
    bot: "Chief",
    model: "Claude Opus 5.5",
    phase: "Viết mô tả game và chia việc",
    input: 50_000,
    cache_read: 200_000,
    output: 5_000,
    cost_usd: 0.46,
  }),
  JSON.stringify({
    bot: "Builder",
    model: "GPT-6-Luna",
    issue: 1,
    usage: { input_tokens: 100_000, cache_read_tokens: 2_000_000, output_tokens: 20_000 },
  }),
  JSON.stringify({
    bot: "Reviewer",
    model: "Claude Sonnet 5.5",
    timestamp: "2026-12-03T10:25:00Z",
    input_tokens: 40_000,
    cache_read_tokens: 300_000,
    output_tokens: 4_000,
  }),
  JSON.stringify({
    bot: "Chief",
    model: "Claude Opus 5.5",
    timestamp: "2026-12-03T11:30:00Z",
    input: 20_000,
    cache_read: 500_000,
    output: 2_000,
  }),
  JSON.stringify({
    bot: "Builder",
    slug: "other-game",
    input: 999_999,
    output: 999_999,
    cost_usd: 99,
  }),
].join("\n");

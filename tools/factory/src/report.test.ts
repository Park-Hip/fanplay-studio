import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, apiPages, repoName } from "./github.ts";
import {
  makeComment,
  makeIssue,
  makePr,
  SAMPLE_MAUSBOT_JSONL,
  sampleGameGitHubData,
} from "./report-fixtures.ts";
import { loadMausbotLog, parseMausbotLog } from "./report-mausbot.ts";
import { buildReportFromData, runReport } from "./report.ts";
import { UsageError } from "./workspace.ts";

vi.mock("./github.ts");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repoName).mockResolvedValue("owner/fanplay");
});

describe("factory report — GitHub-only metrics & formatting", () => {
  it("computes issue durations, extra issues, first-pass review rate, mergedBy, DIAGNOSIS and idle gaps", () => {
    const data = sampleGameGitHubData();
    const { report, markdown } = buildReportFromData(data);

    expect(report.cost).toBeNull();
    expect(report.summary.wallClockMinutes).toBe(95);
    expect(report.summary.activeMinutes).toBe(95);
    expect(report.summary.totalIssues).toBe(3);
    expect(report.summary.plannedIssues).toBe(2);
    expect(report.summary.extraIssues).toBe(1);
    expect(report.summary.reviewedPrCount).toBe(3);
    expect(report.summary.firstPassApprovalCount).toBe(2);
    expect(report.summary.firstPassApprovalRate).toBe(66.7);
    expect(report.summary.mergedBeforeVerdictCount).toBe(1);
    expect(report.summary.diagnosisCount).toBe(1);

    expect(
      report.issues.map((i) => ({ n: i.number, extra: i.isExtra, mins: i.durationMinutes })),
    ).toEqual([
      { n: 1, extra: false, mins: 45 },
      { n: 2, extra: false, mins: 15 },
      { n: 3, extra: true, mins: 23 },
    ]);
    expect(report.issues[0]?.reviewFailCount).toBe(2);
    expect(report.issues[0]?.diagnosisCount).toBe(1);

    expect(report.prs.map((p) => ({ n: p.number, kind: p.kind, mergedBy: p.mergedBy }))).toEqual([
      { n: 10, kind: "issue", mergedBy: "human-lead" },
      { n: 11, kind: "issue", mergedBy: "human-lead" },
      { n: 12, kind: "issue", mergedBy: "chief-bot" },
      { n: 13, kind: "ship", mergedBy: "human-lead" },
    ]);
    expect(report.prs[1]?.mergedBeforeVerdict).toBe(true);

    // 6-minute CI run (10:12 -> 10:18) is active CI, NOT an idle gap; 10:00:30 -> 10:11:30 (11m),
    // 11:02 -> 11:09:30 (7.5m), and 11:13 -> 11:20 (7m) ARE >5m idle gaps.
    expect(report.summary.idleGapCount).toBe(3);
    expect(report.summary.idleGapTotalMinutes).toBe(25.5);
    expect(report.summary.longestIdleGapMinutes).toBe(11);

    expect(markdown).toContain("# Báo cáo Factory: demo-dot");
    expect(markdown).toContain("| Tỉ lệ qua Reviewer lần đầu | 2/3 (66.7%) |");
    expect(markdown).toContain("| Số issue phát sinh | 1 |");
    expect(markdown).toContain("Merge trước VERDICT");
    expect(markdown).toContain("Chưa có dữ liệu chi phí token");
  });

  it("handles edge cases: empty repo, open issues, no PRs, and overnight breaks", () => {
    const empty = buildReportFromData({
      repo: "owner/fanplay",
      slug: "empty-game",
      issues: [],
      prs: [],
      workflowRuns: [],
    });
    expect(empty.report.summary.wallClockMinutes).toBe(0);
    expect(empty.report.summary.firstPassApprovalRate).toBeNull();
    expect(empty.markdown).toContain("Chưa có PR được chấm");
    expect(empty.markdown).toContain("Không có khoảng đứng im nào quá 5 phút");

    const overnight = buildReportFromData({
      repo: "owner/fanplay",
      slug: "night-game",
      issues: [
        makeIssue({
          number: 1,
          title: "[night-game] 1. Open issue",
          state: "open",
          created_at: "2026-12-03T16:00:00Z",
          closed_at: null,
          comments: [
            makeComment(1, "reviewer-bot", "2026-12-04T00:00:00Z", "DIAGNOSIS: Paused overnight"),
          ],
        }),
      ],
      prs: [
        makePr({
          number: 5,
          title: "[night-game] Sync main",
          state: "open",
          merged: false,
          merged_by: null,
          base: { ref: "game/night-game", sha: "a".repeat(40) },
          head: { ref: "sync/night-game-main", sha: "b".repeat(40) },
          created_at: "2026-12-04T00:04:00Z",
        }),
      ],
      workflowRuns: [],
    });
    expect(overnight.report.issues[0]?.durationMinutes).toBeNull();
    expect(overnight.report.summary.openIssues).toBe(1);
    expect(overnight.report.summary.longBreakCount).toBe(1);
    expect(overnight.report.summary.wallClockMinutes).toBe(484);
    expect(overnight.report.summary.activeMinutes).toBe(4);
    expect(overnight.markdown).toContain("đang mở");
    expect(overnight.markdown).toContain("Nghỉ dài (≥ 60p)");
  });
});

describe("factory report — MausBot log parsing & GitHub integration", () => {
  it("aggregates turns, input/cache_read/output tokens, explicit & estimated costs by bot and phase", () => {
    const data = sampleGameGitHubData();
    const { report, markdown } = buildReportFromData(data, SAMPLE_MAUSBOT_JSONL, "mausbot.jsonl");
    const cost = report.cost;
    expect(cost).not.toBeNull();
    if (!cost) return;

    // 4 matching turns (5th belongs to slug "other-game" and is filtered out)
    expect(cost.totalTurns).toBe(4);
    expect(cost.inputTokens).toBe(210_000);
    expect(cost.cacheReadTokens).toBe(3_000_000);
    expect(cost.outputTokens).toBe(31_000);

    // Costs:
    // 1) Chief explicit: $0.46
    // 2) Builder Luna: (100k*0.1 + 2M*0.01 + 20k*0.5)/1M = (10k + 20k + 10k)/1M = $0.04
    // 3) Reviewer Sonnet: (40k*2 + 300k*0.2 + 4k*10)/1M = (80k + 60k + 40k)/1M = $0.18
    // 4) Chief Opus: (20k*4 + 500k*0.4 + 2k*20)/1M = (80k + 200k + 40k)/1M = $0.32
    // Total = $1.00
    expect(cost.totalCostUsd).toBe(1);
    expect(
      cost.byBot.map((b) => ({ bot: b.key, turns: b.turns, usd: b.costUsd, pct: b.sharePercent })),
    ).toEqual([
      { bot: "Chief", turns: 2, usd: 0.78, pct: 78 },
      { bot: "Reviewer", turns: 1, usd: 0.18, pct: 18 },
      { bot: "Builder", turns: 1, usd: 0.04, pct: 4 },
    ]);
    expect(cost.byPhase.map((p) => ({ phase: p.key, turns: p.turns, usd: p.costUsd }))).toEqual([
      { phase: "Viết mô tả game và chia việc", turns: 1, usd: 0.46 },
      { phase: "Issue #1", turns: 2, usd: 0.22 },
      { phase: "Ship và đưa vào main", turns: 1, usd: 0.32 },
    ]);

    expect(markdown).toContain("### Theo bot");
    expect(markdown).toContain(
      "| Chief | Claude Opus 5.5 | 2 | 70,000 | 700,000 | 7,000 | $0.78 | 78% |",
    );
    expect(markdown).toContain("### Theo giai đoạn");
    expect(markdown).toContain(
      "| Ship và đưa vào main | 1 | 20,000 | 500,000 | 2,000 | $0.32 | 32% |",
    );
  });

  it("fails gracefully with UsageError on missing, empty, or malformed MausBot logs", async () => {
    await expect(loadMausbotLog("")).rejects.toThrow(UsageError);
    await expect(loadMausbotLog("/nonexistent/path/mausbot.jsonl")).rejects.toThrow(/Cannot read/);
    expect(() => parseMausbotLog("   \n  ")).toThrow(/no turn records/);
    expect(() => parseMausbotLog("{not-json}")).toThrow(/Malformed JSON.*line 1/);
    expect(() => parseMausbotLog('["array"]')).toThrow(/Expected JSON object/);
    expect(() => parseMausbotLog('{"input": 100}')).toThrow(/Missing "bot" or "role"/);
    expect(() => parseMausbotLog('{"bot": "Chief"}')).toThrow(/Missing token or cost/);
    expect(() => parseMausbotLog('{"bot": "Chief", "input": -5}')).toThrow(/Invalid numeric field/);
  });

  it("loads live-shaped GitHub API pages and supports JSON serializable output via runReport", async () => {
    const fixture = sampleGameGitHubData();
    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-report-"));
    const logFile = path.join(dir, "turns.jsonl");
    await writeFile(logFile, SAMPLE_MAUSBOT_JSONL, "utf8");

    vi.mocked(api).mockImplementation((endpoint) => {
      if (endpoint.includes("/issues?labels=")) return Promise.resolve([fixture.issues]);
      if (endpoint.includes("/pulls?state=all")) return Promise.resolve([fixture.prs]);
      if (endpoint.includes("/actions/workflows/ci.yml/runs")) {
        return Promise.resolve([{ workflow_runs: fixture.workflowRuns }]);
      }
      const prMatch = /\/pulls\/(\d+)$/.exec(endpoint)?.[1];
      if (prMatch) {
        return Promise.resolve(fixture.prs.find((p) => p.number === Number(prMatch)));
      }
      throw new Error(`Unexpected api call: ${endpoint}`);
    });
    vi.mocked(apiPages).mockImplementation((endpoint) => {
      const issueComments = /\/issues\/(\d+)\/comments$/.exec(endpoint)?.[1];
      if (issueComments) {
        const num = Number(issueComments);
        const found =
          fixture.issues.find((i) => i.number === num)?.comments ??
          fixture.prs.find((p) => p.number === num)?.comments ??
          [];
        return Promise.resolve(found);
      }
      const prCommits = /\/pulls\/(\d+)\/commits$/.exec(endpoint)?.[1];
      if (prCommits) {
        const num = Number(prCommits);
        const commits = fixture.prs.find((p) => p.number === num)?.commits ?? [];
        return Promise.resolve(
          commits.map((c) => ({
            sha: c.sha,
            author: { login: c.author },
            commit: { committer: { date: c.date } },
          })),
        );
      }
      throw new Error(`Unexpected apiPages call: ${endpoint}`);
    });

    const result = await runReport("demo-dot", { mausbotLogPath: logFile });
    const serialized = JSON.parse(JSON.stringify(result.report)) as typeof result.report;
    expect(serialized.slug).toBe("demo-dot");
    expect(serialized.cost?.totalCostUsd).toBe(1);
    expect(serialized.prs).toHaveLength(4);
    await expect(runReport("INVALID SLUG!")).rejects.toThrow(UsageError);
  });
});

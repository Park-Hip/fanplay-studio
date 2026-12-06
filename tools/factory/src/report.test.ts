import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, apiPages, repoName } from "./github.ts";
import {
  makeComment,
  makeIssue,
  makePr,
  makeRun,
  SAMPLE_MAUSBOT_JSONL,
  sampleGameGitHubData,
} from "./report-fixtures.ts";
import { loadMausbotLog, parseMausbotLog, resolveModelPricing } from "./report-mausbot.ts";
import { computePercentile, mergeTimeWindows, parsePauseWindow } from "./report-timeline.ts";
import { buildReportFromData, runReport } from "./report.ts";
import { UsageError } from "./workspace.ts";

vi.mock("./github.ts");

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repoName).mockResolvedValue("owner/fanplay");
});

describe("factory report — GitHub metrics, H9 admin bypass, pauses & handoff latency", () => {
  it("computes issue durations, extra issues, first-pass rate, H9 bypass, DIAGNOSIS, handoff p50/p95 and idle gaps", () => {
    const data = sampleGameGitHubData();
    const { report, markdown } = buildReportFromData(data);

    expect(report.cost).toBeNull();
    expect(report.summary.wallClockMinutes).toBe(95);
    expect(report.summary.activeMinutes).toBe(95);
    expect(report.summary.botActiveMinutes).toBeNull();
    expect(report.summary.totalIssues).toBe(3);
    expect(report.summary.plannedIssues).toBe(2);
    expect(report.summary.extraIssues).toBe(1);
    expect(report.summary.reviewedPrCount).toBe(3);
    expect(report.summary.firstPassApprovalCount).toBe(2);
    expect(report.summary.firstPassApprovalRate).toBe(66.7);
    expect(report.summary.adminBypassCount).toBe(1);
    expect(report.summary.mergedBeforeVerdictCount).toBe(1);
    expect(report.summary.diagnosisCount).toBe(1);

    expect(report.summary.handoffLatency.source).toBe("github-events");
    expect(report.summary.handoffLatency.sampleCount).toBeGreaterThan(0);
    expect(report.summary.handoffLatency.p50Seconds).not.toBeNull();
    expect(report.summary.handoffLatency.p95Seconds).not.toBeNull();

    expect(
      report.issues.map((i) => ({ n: i.number, extra: i.isExtra, mins: i.durationMinutes })),
    ).toEqual([
      { n: 1, extra: false, mins: 45 },
      { n: 2, extra: false, mins: 15 },
      { n: 3, extra: true, mins: 23 },
    ]);
    expect(report.prs[1]?.adminBypass).toBe(true);
    expect(report.prs[1]?.mergedBeforeVerdict).toBe(true);

    expect(report.summary.idleGapCount).toBe(3);
    expect(report.summary.idleGapTotalMinutes).toBe(25.5);
    expect(report.summary.longestIdleGapMinutes).toBe(11);

    expect(markdown).toContain("# Báo cáo Factory: demo-dot");
    expect(markdown).toContain("| Tỉ lệ qua Reviewer lần đầu | 2/3 (66.7%) |");
    expect(markdown).toContain("| Merge trước khi có VERDICT (H9) | 1 |");
    expect(markdown).toContain("Merge trước VERDICT / bypass");
    expect(markdown).toContain("Chưa có dữ liệu chi phí token");
  });

  it("does NOT subtract stuck idle gaps as rest time, and only subtracts explicit human pause windows", () => {
    const stuckData = {
      repo: "owner/fanplay",
      slug: "night-game",
      issues: [
        makeIssue({
          number: 1,
          title: "[night-game] 1. Stuck 8 hours",
          state: "closed",
          created_at: "2026-12-03T16:00:00Z",
          closed_at: "2026-12-04T00:04:00Z",
          comments: [
            makeComment(1, "reviewer-bot", "2026-12-04T00:00:00Z", "DIAGNOSIS: Stuck waiting"),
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
    };

    // Without intentional pause: 484m wall clock AND 484m active (stuck gap is NOT subtracted!)
    const unpaused = buildReportFromData(stuckData);
    expect(unpaused.report.summary.wallClockMinutes).toBe(484);
    expect(unpaused.report.summary.pauseCount).toBe(0);
    expect(unpaused.report.summary.pausedMinutes).toBe(0);
    expect(unpaused.report.summary.activeMinutes).toBe(484);
    expect(unpaused.markdown).toContain("không trừ khoảng kẹt như giờ nghỉ");

    // With explicit overlapping intentional pauses: merges [17:00..21:00] and [20:00..23:00] => 6h (360m)
    const pauses = [
      parsePauseWindow("2026-12-03T17:00:00Z..2026-12-03T21:00:00Z|dinner"),
      parsePauseWindow("2026-12-03T20:00:00Z..2026-12-03T23:00:00Z|sleep"),
    ];
    const paused = buildReportFromData(stuckData, undefined, undefined, pauses);
    expect(paused.report.summary.wallClockMinutes).toBe(484);
    expect(paused.report.summary.pauseCount).toBe(1);
    expect(paused.report.summary.pausedMinutes).toBe(360);
    expect(paused.report.summary.activeMinutes).toBe(124);
    expect(paused.markdown).toContain("trừ 1 khoảng tạm dừng chủ động");
    expect(() => parsePauseWindow("bad-spec")).toThrow(UsageError);
    expect(() => parsePauseWindow("2026-12-04T01:00:00Z..2026-12-03T01:00:00Z")).toThrow(
      UsageError,
    );
  });

  it("counts admin bypass on issue PRs (stale SHA, missing SHA, native reviews) and excludes sync/* PRs", () => {
    const shaOld = "a".repeat(40);
    const shaNew = "b".repeat(40);
    const shaApproved = "c".repeat(40);
    const shaSync = "d".repeat(40);

    const { report } = buildReportFromData({
      repo: "owner/fanplay",
      slug: "bypass-game",
      issues: [
        makeIssue({ number: 1, title: "Issue 1", created_at: "2026-12-05T10:00:00Z" }),
        makeIssue({ number: 2, title: "Issue 2", created_at: "2026-12-05T10:00:00Z" }),
      ],
      prs: [
        // PR #10: had PASS on shaOld, then new commit shaNew merged without verdict on shaNew -> BYPASS
        makePr({
          number: 10,
          title: "[bypass-game] #1",
          base: { ref: "game/bypass-game", sha: "0".repeat(40) },
          head: { ref: "issue/1-bypass-game", sha: shaNew },
          created_at: "2026-12-05T10:05:00Z",
          merged_at: "2026-12-05T10:20:00Z",
          comments: [
            makeComment(1, "reviewer", "2026-12-05T10:10:00Z", `VERDICT: PASS\nSHA: ${shaOld}`),
            makeComment(2, "reviewer", "2026-12-05T10:12:00Z", "VERDICT: PASS"),
          ],
        }),
        // PR #11: native GitHub APPROVED review on exact merged head.sha before merge -> VALID (not bypass)
        makePr({
          number: 11,
          title: "[bypass-game] #2",
          base: { ref: "game/bypass-game", sha: shaNew },
          head: { ref: "issue/2-bypass-game", sha: shaApproved },
          created_at: "2026-12-05T10:25:00Z",
          merged_at: "2026-12-05T10:40:00Z",
          reviews: [
            {
              id: 501,
              state: "APPROVED",
              body: "LGTM",
              commit_id: shaApproved,
              submitted_at: "2026-12-05T10:35:00Z",
              user: { login: "parkhip-bot-junior" },
            },
          ],
        }),
        // PR #12: sync/* PR merged by admin without review -> EXCLUDED from H9
        makePr({
          number: 12,
          title: "Sync main into game/bypass-game",
          base: { ref: "game/bypass-game", sha: shaApproved },
          head: { ref: "sync/bypass-game-main", sha: shaSync },
          created_at: "2026-12-05T10:45:00Z",
          merged_at: "2026-12-05T10:50:00Z",
        }),
      ],
      workflowRuns: [],
    });

    expect(report.prs.find((p) => p.number === 10)?.adminBypass).toBe(true);
    expect(report.prs.find((p) => p.number === 11)?.adminBypass).toBe(false);
    expect(report.prs.find((p) => p.number === 11)?.passedFirstReview).toBe(true);
    expect(report.prs.find((p) => p.number === 12)?.adminBypass).toBe(false);
    expect(report.summary.adminBypassCount).toBe(1);
  });
});

describe("factory report — MausBot cachedInput, botName, price sources, turn merging & latency", () => {
  it("subtracts cachedInput when input >= cachedInput, reads botName, separates reported/estimated/fallback and warns on null costUsd", () => {
    const logLines = [
      // 1) Chief: botName without role, reported costUsd, input >= cachedInput
      JSON.stringify({
        botName: "Chief",
        model: "claude-sonnet-5-5",
        input: 100_000,
        cachedInput: 80_000,
        output: 2_000,
        costUsd: 0.12,
        costSource: "reported",
        startedAt: "2026-12-05T10:00:00Z",
        endedAt: "2026-12-05T10:02:00Z",
      }),
      // 2) Reviewer: botName without role, null costUsd with known model gpt-6.1-terra -> estimated + warning
      JSON.stringify({
        botName: "Reviewer",
        model: "gpt-6.1-terra",
        input: 1_100_000,
        cachedInput: 1_000_000,
        output: 4_000,
        costUsd: null,
        startedAt: "2026-12-05T10:18:10Z",
        endedAt: "2026-12-05T10:20:10Z",
      }),
      // 3) Builder: botName without role, empty costUsd with unknown model "agent-default" -> fallback + warning
      //    Overlaps/touches turn 4 ([10:20:20..10:50:00] + [10:45:00..11:05:00] => 45m merged, not 50m!)
      JSON.stringify({
        botName: "Builder",
        model: "agent-default",
        input: 5_500_000,
        cachedInput: 5_000_000,
        output: 50_000,
        costUsd: null,
        startedAt: "2026-12-05T10:20:20Z",
        endedAt: "2026-12-05T10:50:00Z",
      }),
      // 4) Builder: known model deepseek/deepseek-v4.1-flash with durationSeconds and input < cachedInput edge guard
      JSON.stringify({
        botName: "Builder",
        model: "deepseek/deepseek-v4.1-flash",
        input: 100_000,
        cachedInput: 200_000,
        output: 10_000,
        costUsd: "",
        startedAt: "2026-12-05T10:45:00Z",
        durationSeconds: 1200, // ends 11:05:00Z
      }),
    ].join("\n");

    const sha = "1".repeat(40);
    const data = {
      repo: "owner/fanplay",
      slug: "slide-test",
      issues: [
        makeIssue({
          number: 1,
          title: "[slide-test] 1. Grid",
          created_at: "2026-12-05T10:00:00Z",
          closed_at: "2026-12-05T11:10:00Z",
        }),
      ],
      prs: [
        makePr({
          number: 10,
          title: "[slide-test] #1",
          base: { ref: "game/slide-test", sha: "0".repeat(40) },
          head: { ref: "issue/1-slide-test", sha },
          created_at: "2026-12-05T10:12:00Z",
          merged_at: "2026-12-05T11:10:00Z",
          comments: [
            makeComment(1, "reviewer", "2026-12-05T10:20:00Z", `VERDICT: FAIL\nSHA: ${sha}`),
          ],
        }),
      ],
      workflowRuns: [
        makeRun({
          id: 1,
          head_branch: "issue/1-slide-test",
          head_sha: sha,
          created_at: "2026-12-05T10:12:00Z",
          updated_at: "2026-12-05T10:18:00Z",
        }),
      ],
    };

    const { report, markdown } = buildReportFromData(data, logLines, "usage.jsonl");
    const cost = report.cost;
    expect(cost).not.toBeNull();
    if (!cost) return;

    // Uncached input: (100k-80k)=20k + (1.1M-1M)=100k + (5.5M-5M)=500k + (100k < 200k => 100k) = 720,000
    expect(cost.uncachedInputTokens).toBe(720_000);
    expect(cost.cachedInputTokens).toBe(6_280_000);
    expect(cost.outputTokens).toBe(66_000);
    expect(cost.nullCostTurns).toBe(3);
    expect(cost.warnings).toHaveLength(1);
    expect(cost.warnings[0]).toContain("3/4 lượt thiếu `costUsd`");

    // Price sources separated cleanly
    const chief = cost.byBot.find((b) => b.key === "Chief");
    const reviewer = cost.byBot.find((b) => b.key === "Reviewer");
    const builder = cost.byBot.find((b) => b.key === "Builder");
    expect(chief?.priceSources).toEqual(["reported"]);
    expect(reviewer?.priceSources).toEqual(["estimated"]);
    expect(builder?.priceSources).toEqual(["estimated", "fallback"]);

    // Merged active duration: Chief 2m + Reviewer 2m + Builder [10:20:20..11:05:00]=44.7m => 48.7m
    expect(cost.botActiveMinutes).toBe(48.7);
    expect(report.summary.botActiveMinutes).toBe(48.7);

    // Builder's 44.7m turn covers [10:20:20..11:05:00], so it is NOT counted as an idle gap!
    expect(report.idleGaps.every((g) => g.durationMinutes < 20)).toBe(true);

    // Handoff latencies from CI completion (10:18:00 -> 10:18:10 = 10s) and VERDICT (10:20:00 -> 10:20:20 = 20s)
    expect(report.summary.handoffLatency).toEqual({
      source: "turn-starts",
      sampleCount: 2,
      p50Seconds: 15,
      p95Seconds: 19.5,
      maxSeconds: 20,
    });

    expect(markdown).toContain("> **Cảnh báo:**");
    expect(markdown).toContain("| Input chưa cache | Input đã cache | Output |");
    expect(markdown).toContain("`reported`");
    expect(markdown).toContain("`estimated`");
    expect(markdown).toContain("`fallback`");
  });

  it("supports separate Anthropic cache_read fields and accurate model pricing lookup", () => {
    const data = sampleGameGitHubData();
    const { report } = buildReportFromData(data, SAMPLE_MAUSBOT_JSONL, "mausbot.jsonl");
    const cost = report.cost;
    expect(cost).not.toBeNull();
    if (!cost) return;

    expect(cost.totalTurns).toBe(4);
    expect(cost.uncachedInputTokens).toBe(210_000);
    expect(cost.cachedInputTokens).toBe(3_000_000);
    expect(cost.outputTokens).toBe(31_000);
    expect(cost.totalCostUsd).toBe(1);

    expect(resolveModelPricing("Chief", "claude-sonnet-5-5").source).toBe("estimated");
    expect(resolveModelPricing("Reviewer", "gpt-6.1-terra").source).toBe("estimated");
    expect(resolveModelPricing("Builder", "deepseek/deepseek-v4.1-flash").source).toBe("estimated");
    expect(resolveModelPricing("Builder", "agent-default").source).toBe("fallback");
    expect(resolveModelPricing("Builder", undefined).source).toBe("fallback");

    expect(
      mergeTimeWindows([
        { startMs: 10, endMs: 30 },
        { startMs: 30, endMs: 50 },
      ]),
    ).toEqual([{ startMs: 10, endMs: 50 }]);
    expect(computePercentile([], 50)).toBeNull();
    expect(computePercentile([10, 20, 30, 40, 100], 50)).toBe(30);
  });

  it("fails gracefully with UsageError on missing, empty, or malformed MausBot logs", async () => {
    await expect(loadMausbotLog("")).rejects.toThrow(UsageError);
    await expect(loadMausbotLog("/nonexistent/path/mausbot.jsonl")).rejects.toThrow(/Cannot read/);
    expect(() => parseMausbotLog("   \n  ")).toThrow(/no turn records/);
    expect(() => parseMausbotLog("{not-json}")).toThrow(/Malformed JSON.*line 1/);
    expect(() => parseMausbotLog('["array"]')).toThrow(/Expected JSON object/);
    expect(() => parseMausbotLog('{"input": 100}')).toThrow(/Missing "bot", "role", or "botName"/);
    expect(() => parseMausbotLog('{"botName": "Chief"}')).toThrow(/Missing token or cost/);
    expect(() => parseMausbotLog('{"botName": "Chief", "input": -5}')).toThrow(
      /Invalid numeric field/,
    );
  });

  it("queries GitHub strictly scoped to game/<slug> branches instead of scanning full repo history", async () => {
    const fixture = sampleGameGitHubData();
    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-report-"));
    const logFile = path.join(dir, "turns.jsonl");
    await writeFile(logFile, SAMPLE_MAUSBOT_JSONL, "utf8");

    const calledEndpoints: string[] = [];
    vi.mocked(api).mockImplementation((endpoint) => {
      calledEndpoints.push(endpoint);
      if (endpoint.includes("/actions/workflows/ci.yml/runs?")) {
        const branch = new URL(`https://api.github.com/${endpoint}`).searchParams.get("branch");
        const runs = fixture.workflowRuns.filter((r) => r.head_branch === branch);
        return Promise.resolve([{ workflow_runs: runs }]);
      }
      const prMatch = /\/pulls\/(\d+)$/.exec(endpoint)?.[1];
      if (prMatch) {
        return Promise.resolve(fixture.prs.find((p) => p.number === Number(prMatch)));
      }
      throw new Error(`Unexpected api call: ${endpoint}`);
    });

    vi.mocked(apiPages).mockImplementation((endpoint) => {
      calledEndpoints.push(endpoint);
      if (endpoint.includes("/issues?labels=")) return Promise.resolve(fixture.issues);
      if (endpoint.includes("/pulls?state=all&base=game%2Fdemo-dot")) {
        return Promise.resolve(fixture.prs.filter((p) => p.base.ref === "game/demo-dot"));
      }
      if (endpoint.includes("/pulls?state=all&base=main&head=owner%3Agame%2Fdemo-dot")) {
        return Promise.resolve(fixture.prs.filter((p) => p.base.ref === "main"));
      }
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
      const prReviews = /\/pulls\/(\d+)\/reviews$/.exec(endpoint)?.[1];
      if (prReviews) {
        const num = Number(prReviews);
        return Promise.resolve(
          fixture.prs.find((p) => p.number === Number(prReviews) || p.number === num)?.reviews ??
            [],
        );
      }
      throw new Error(`Unexpected apiPages call: ${endpoint}`);
    });

    const result = await runReport("demo-dot", { mausbotLogPath: logFile });
    expect(result.report.slug).toBe("demo-dot");
    expect(result.report.cost?.totalCostUsd).toBe(1);
    expect(result.report.prs).toHaveLength(4);
    expect(result.report.ci.totalRuns).toBe(5);

    // Assert NO unfiltered repo-wide PR or workflow run calls occurred
    expect(calledEndpoints).not.toContain("repos/owner/fanplay/pulls?state=all");
    expect(
      calledEndpoints
        .filter((e) => e.includes("/actions/workflows/ci.yml/runs"))
        .every((e) => e.includes("branch=")),
    ).toBe(true);

    await expect(runReport("INVALID SLUG!")).rejects.toThrow(UsageError);
  });
});

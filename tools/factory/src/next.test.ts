import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runNext } from "./next.ts";
import {
  BASE_SHA,
  ciRun,
  diagnosisComment,
  HEAD_SHA,
  makePrBody,
  OLD_SHA,
  REPO,
  setupGithubMock,
  verdictComment,
} from "./next-fixtures.ts";
import { parseIssueDependencies } from "./next-state.ts";

vi.mock("./github.ts");

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("FACTORY_REVIEWER_LOGIN", "reviewer");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parseIssueDependencies", () => {
  it("parses Vietnamese and English dependency headers while ignoring body references", () => {
    const body = `Game: tap-dot\nPhụ thuộc: #4, #6 (cùng file spec)\n\n## Ngoài phạm vi\nBỏ qua (#9).`;
    expect(parseIssueDependencies(body)).toEqual([4, 6]);
    expect(parseIssueDependencies("Phụ thuộc: không\n## Ngoài phạm vi\n(#5)")).toEqual([]);
    expect(parseIssueDependencies("- **Depends on**: #12")).toEqual([12]);
    expect(parseIssueDependencies(null)).toEqual([]);
  });
});

describe("factory next state machine", () => {
  it("returns SHIP_GAME when all game issues are closed and no PR is open", async () => {
    setupGithubMock({
      openPrNumbers: [],
      issues: [{ number: 4, state: "closed", body: "Phụ thuộc: không" }],
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("SHIP_GAME");
    expect(res.output).toContain("Action: SHIP_GAME");
    expect(res.output).toContain("Owner tiếp theo: @Chief");
    expect(res.output).toContain(`https://github.com/${REPO}/tree/game/tap-dot @ ${BASE_SHA}`);
    expect(res.output).toContain("skills/ship-game.md");
  });

  it("returns BUILD_ISSUE picking the lowest open issue with satisfied dependencies", async () => {
    setupGithubMock({
      openPrNumbers: [],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 5, title: "Blocked by #6", state: "open", body: "Phụ thuộc: #6" },
        { number: 6, title: "Ready after #4", state: "open", body: "Phụ thuộc: #4" },
      ],
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("BUILD_ISSUE");
    expect(res.decision.issue).toBe(6);
    expect(res.output).toContain("Issue: #6");
    expect(res.output).toContain("Owner tiếp theo: @Builder");
    expect(res.output).toContain("issue/6-tap-dot");
    expect(res.handoff.trimEnd().endsWith("@Builder")).toBe(true);
  });

  it("returns FIX_CI with failing job name and last 30 cleaned log lines when CI is red", async () => {
    const rawLines = Array.from(
      { length: 45 },
      (_, idx) => `check\tRun pnpm test:e2e\t2026-12-04T07:00:00.0000000Z failure line ${idx + 1}`,
    ).join("\n");
    setupGithubMock({
      runs: () => [ciRun("completed", "failure")],
      failedLog: rawLines,
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("FIX_CI");
    expect(res.decision.jobName).toBe("check (Run pnpm test:e2e)");
    expect(res.decision.logLines).toHaveLength(30);
    expect(res.decision.logLines?.[0]).toBe("failure line 16");
    expect(res.decision.logLines?.at(-1)).toBe("failure line 45");
    expect(res.output).toContain("Verdict: FAIL    CI: đỏ");
    expect(res.output).toContain("failure line 45");
    expect(res.output).not.toContain("failure line 15");
    expect(res.handoff.trimEnd().endsWith("@Builder")).toBe(true);
  });

  it("returns REVIEW_PR when CI is green and latest SHA has no verdict (ignoring stale SHA)", async () => {
    setupGithubMock({ prComments: [verdictComment("FAIL", OLD_SHA, 1)] });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("REVIEW_PR");
    expect(res.output).toContain("Owner tiếp theo: @Reviewer");
    expect(res.output).toContain("Verdict: BLOCKED    CI: xanh");
    expect(res.output).toContain("skills/review-pr.md");
    expect(res.handoff.trimEnd().endsWith("@Reviewer")).toBe(true);
  });

  it("returns FIX_REVIEW on 1st VERDICT: FAIL with link to the review comment", async () => {
    setupGithubMock({ prComments: [verdictComment("FAIL", HEAD_SHA, 1)] });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("FIX_REVIEW");
    expect(res.output).toContain("Owner tiếp theo: @Builder");
    expect(res.output).toContain(`https://github.com/${REPO}/pull/11#issuecomment-1`);
    expect(res.handoff.trimEnd().endsWith("@Builder")).toBe(true);
  });

  it("transitions 2nd consecutive FAIL -> DIAGNOSE -> FIX_REVIEW (with DIAGNOSIS) -> ESCALATE_HUMAN", async () => {
    setupGithubMock({
      prComments: [verdictComment("FAIL", OLD_SHA, 1), verdictComment("FAIL", HEAD_SHA, 2)],
    });
    const diagnoseRes = await runNext("tap-dot");
    expect(diagnoseRes.decision.action).toBe("DIAGNOSE");
    expect(diagnoseRes.output).toContain("Owner tiếp theo: @Reviewer");
    expect(diagnoseRes.output).toContain("DIAGNOSIS:");

    setupGithubMock({
      prComments: [verdictComment("FAIL", OLD_SHA, 1), verdictComment("FAIL", HEAD_SHA, 2)],
      issueComments: [diagnosisComment(3)],
    });
    const postDiagnosisFix = await runNext("tap-dot");
    expect(postDiagnosisFix.decision.action).toBe("FIX_REVIEW");
    expect(postDiagnosisFix.output).toContain(`https://github.com/${REPO}/issues/5#issuecomment-3`);
    expect(postDiagnosisFix.handoff.trimEnd().endsWith("@Builder")).toBe(true);

    const thirdSha = "d".repeat(40);
    setupGithubMock({
      prHeadSha: thirdSha,
      prBody: makePrBody(5, thirdSha),
      prComments: [
        verdictComment("FAIL", OLD_SHA, 1),
        verdictComment("FAIL", HEAD_SHA, 2),
        verdictComment("FAIL", thirdSha, 4),
      ],
      issueComments: [diagnosisComment(3)],
    });
    const escalateRes = await runNext("tap-dot");
    expect(escalateRes.decision.action).toBe("ESCALATE_HUMAN");
    expect(escalateRes.output).toContain("Owner tiếp theo: Con người");
    expect(escalateRes.output).toContain(`https://github.com/${REPO}/issues/5#issuecomment-3`);
  });

  it("returns MERGE_PR when CI is green and VERDICT: PASS matches exact head SHA", async () => {
    setupGithubMock({ prComments: [verdictComment("PASS", HEAD_SHA, 5)] });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("MERGE_PR");
    expect(res.output).toContain("Verdict: PASS    CI: xanh");
    expect(res.output).toContain("pnpm factory merge-pr 11 --apply");
    expect(res.handoff.trimEnd().endsWith("@Chief")).toBe(true);
  });

  it("returns ESCALATE_HUMAN for VERDICT: BLOCKED, invalid PR/test-gate, multiple PRs, or blocked deps", async () => {
    setupGithubMock({ prComments: [verdictComment("BLOCKED", HEAD_SHA, 2)] });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");

    setupGithubMock({
      baseSpec: 'test("shows the menu", fn);\ntest("plays a round", fn);\n',
      headSpec: 'test("shows the menu", fn);\n',
    });
    const deletedTest = await runNext("tap-dot");
    expect(deletedTest.decision.action).toBe("ESCALATE_HUMAN");
    expect(deletedTest.output).toContain("Deleted test(s)");

    setupGithubMock({ prBody: "Invalid body without sections" });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");

    setupGithubMock({ openPrNumbers: [11, 12] });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");

    setupGithubMock({
      openPrNumbers: [],
      issues: [{ number: 5, state: "open", body: "Phụ thuộc: #99" }],
    });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");
  });

  it("applies FACTORY_CHIEF_MENTION, FACTORY_BUILDER_MENTION and FACTORY_REVIEWER_MENTION overrides", async () => {
    const customEnv: NodeJS.ProcessEnv = {
      FACTORY_REVIEWER_LOGIN: "reviewer",
      FACTORY_CHIEF_MENTION: "@ChiefOps",
      FACTORY_BUILDER_MENTION: "@BuilderTerra",
      FACTORY_REVIEWER_MENTION: "@ReviewerSonnet",
    };
    setupGithubMock({ openPrNumbers: [] });
    const buildOut = (await runNext("tap-dot", { env: customEnv })).output;
    expect(buildOut).toContain("Owner tiếp theo: @BuilderTerra");
    expect(buildOut).toContain("bàn giao cho @ChiefOps. @BuilderTerra");

    setupGithubMock({ prComments: [] });
    const reviewOut = (await runNext("tap-dot", { env: customEnv })).output;
    expect(reviewOut).toContain("Owner tiếp theo: @ReviewerSonnet");
    expect(reviewOut).toContain("bàn giao cho @ChiefOps. @ReviewerSonnet");

    setupGithubMock({ prComments: [verdictComment("PASS", HEAD_SHA, 1)] });
    const mergeOut = (await runNext("tap-dot", { env: customEnv })).output;
    expect(mergeOut).toContain("Owner tiếp theo: @ChiefOps");
  });

  it("polls CI every interval, tracks mid-wait SHA updates, and escalates on timeout", async () => {
    let clockMs = 0;
    const sleeps: number[] = [];
    const waits: string[] = [];
    let currentSha = OLD_SHA;
    let attempt = 0;
    setupGithubMock({
      prHeadSha: () => currentSha,
      runs: () => {
        attempt += 1;
        if (attempt === 1) return [];
        if (attempt === 2) return [ciRun("in_progress", null, HEAD_SHA)];
        return [ciRun("completed", "success", HEAD_SHA)];
      },
    });
    const res = await runNext("tap-dot", {
      now: () => clockMs,
      sleep: (ms) => {
        sleeps.push(ms);
        clockMs += ms;
        currentSha = HEAD_SHA;
        return Promise.resolve();
      },
      onWait: (msg) => waits.push(msg),
    });
    expect(res.decision.action).toBe("REVIEW_PR");
    expect(res.decision.sha).toBe(HEAD_SHA);
    expect(sleeps).toEqual([20_000, 20_000]);
    expect(waits).toHaveLength(2);

    clockMs = 0;
    setupGithubMock({ runs: () => [] });
    const timedOut = await runNext("tap-dot", {
      timeoutSeconds: 60,
      intervalSeconds: 20,
      now: () => clockMs,
      sleep: (ms) => {
        clockMs += ms;
        return Promise.resolve();
      },
      onWait: () => undefined,
    });
    expect(timedOut.decision.action).toBe("ESCALATE_HUMAN");
    expect(timedOut.output).toContain("Verdict: BLOCKED    CI: đang chạy");
  });
});

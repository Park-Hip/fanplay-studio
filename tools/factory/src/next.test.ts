import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gh } from "./github.ts";
import {
  BASE_SHA,
  blockedComment,
  ciRun,
  diagnosisComment,
  HEAD_SHA,
  makePrBody,
  OLD_SHA,
  REPO,
  reviewItem,
  RUN_URL,
  setupGithubMock,
} from "./next-fixtures.ts";
import { decideNextStep, parseIssueDependencies } from "./next-state.ts";
import { selectLatestCiRun } from "./game-pr.ts";
import { runNext } from "./next.ts";
import { runForFailedCheck } from "./next-ci.ts";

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

describe("factory next state machine (V03-7: FIX_PR, native reviews, FIX_CI streak, BLOCKED:, rework)", () => {
  it("closes issues whose PRs already auto-merged into game/<slug> and advances to SHIP_GAME", async () => {
    setupGithubMock({
      openPrNumbers: [],
      closedPrs: [{ number: 11, headRef: "issue/5-tap-dot", mergedAt: "2026-12-06T08:00:00Z" }],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 5, state: "open", body: "Phụ thuộc: #4" },
      ],
    });
    const res = await runNext("tap-dot");
    expect(gh).toHaveBeenCalledWith("issue", "close", "5", "--repo", REPO);
    expect(res.decision.action).toBe("SHIP_GAME");
    expect(res.output).toContain("Action: SHIP_GAME");
    expect(res.output).toContain("Owner tiếp theo: @Chief");
    expect(res.output).toContain(`https://github.com/${REPO}/tree/game/tap-dot @ ${BASE_SHA}`);
  });

  it("returns BUILD_ISSUE with rework=false on fresh issue and rework=true when prior PR or comments exist", async () => {
    setupGithubMock({
      openPrNumbers: [],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 5, title: "Blocked by #6", state: "open", body: "Phụ thuộc: #6" },
        { number: 6, title: "Ready after #4", state: "open", body: "Phụ thuộc: #4" },
      ],
    });
    const fresh = await runNext("tap-dot");
    expect(fresh.decision.action).toBe("BUILD_ISSUE");
    expect(fresh.decision.issue).toBe(6);
    expect(fresh.decision.rework).toBe(false);
    expect(fresh.dispatch?.rework).toBe(false);

    setupGithubMock({
      openPrNumbers: [],
      closedPrs: [{ number: 10, headRef: "issue/6-tap-dot", mergedAt: null }],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 6, title: "Retry after closed PR", state: "open", body: "Phụ thuộc: #4" },
      ],
    });
    const retried = await runNext("tap-dot");
    expect(retried.decision.action).toBe("BUILD_ISSUE");
    expect(retried.decision.rework).toBe(true);
    expect(retried.dispatch?.rework).toBe(true);
  });

  it("routes pr-policy violations on issue PRs to FIX_PR (Builder) while escalating sync/* and fork PRs", async () => {
    setupGithubMock({ prBody: "/tmp/tmp.R1wjZtAo4v" });
    const badBody = await runNext("tap-dot");
    expect(badBody.decision.action).toBe("FIX_PR");
    expect(badBody.decision.issue).toBe(5);
    expect(badBody.decision.pr).toBe(11);
    expect(badBody.dispatch?.bot_ids).toEqual(["Builder"]);
    expect(badBody.dispatch?.rework).toBe(true);
    expect(badBody.output).toContain("PR body must follow");

    setupGithubMock({
      baseSpec: 'test("shows the menu", fn);\ntest("plays a round", fn);\n',
      headSpec: 'test("shows the menu", fn);\n',
    });
    const deletedTest = await runNext("tap-dot");
    expect(deletedTest.decision.action).toBe("FIX_PR");
    expect(deletedTest.output).toContain("Deleted test(s)");

    setupGithubMock({
      filename: "games/tap-dot/readiness.allow.json",
      patch: "@@ -1 +1 @@\n+{}",
    });
    const readinessViolation = await runNext("tap-dot");
    expect(readinessViolation.decision.action).toBe("FIX_PR");
    expect(readinessViolation.output).toContain("readiness.allow.json");

    setupGithubMock({ prHeadRef: "sync/tap-dot-main", prBody: "Sync main" });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");

    setupGithubMock({ prHeadRepo: "attacker/fanplay" });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");
  });

  it("transitions 1st CI red -> FIX_CI, 2nd consecutive FIX_CI red -> DIAGNOSE -> FIX_CI (with DIAGNOSIS) -> ESCALATE_HUMAN", async () => {
    const rawLines = Array.from(
      { length: 45 },
      (_, idx) => `check\tRun pnpm test:e2e\t2026-12-04T07:00:00.0000000Z failure line ${idx + 1}`,
    ).join("\n");

    // 1st CI failure -> FIX_CI
    setupGithubMock({
      runs: () => [ciRun("completed", "failure", HEAD_SHA, 1)],
      branchRuns: [ciRun("completed", "failure", HEAD_SHA, 1)],
      failedLog: rawLines,
    });
    const firstCiRed = await runNext("tap-dot");
    expect(firstCiRed.decision.action).toBe("FIX_CI");
    expect(firstCiRed.decision.jobName).toBe("check (Run pnpm test:e2e)");
    expect(firstCiRed.decision.logLines).toHaveLength(30);
    expect(firstCiRed.dispatch?.rework).toBe(true);

    // 2nd consecutive CI failure (with a cancelled run in between ignored) -> DIAGNOSE
    setupGithubMock({
      runs: () => [ciRun("completed", "failure", HEAD_SHA, 3)],
      branchRuns: [
        ciRun("completed", "failure", OLD_SHA, 1),
        ciRun("completed", "cancelled", HEAD_SHA, 2),
        ciRun("completed", "failure", HEAD_SHA, 3),
      ],
      failedLog: rawLines,
    });
    const secondCiRed = await runNext("tap-dot");
    expect(secondCiRed.decision.action).toBe("DIAGNOSE");
    expect(secondCiRed.dispatch?.bot_ids).toEqual(["Reviewer"]);
    expect(secondCiRed.output).toContain("trượt FIX_CI 2 lần liên tiếp");

    // Reviewer posts DIAGNOSIS (order 4 > failed CI order 3) -> FIX_CI with diagnosisUrl
    setupGithubMock({
      runs: () => [ciRun("completed", "failure", HEAD_SHA, 3)],
      branchRuns: [
        ciRun("completed", "failure", OLD_SHA, 1),
        ciRun("completed", "failure", HEAD_SHA, 3),
      ],
      issueComments: [diagnosisComment(4)],
      failedLog: rawLines,
    });
    const afterDiagCi = await runNext("tap-dot");
    expect(afterDiagCi.decision.action).toBe("FIX_CI");
    expect(afterDiagCi.decision.diagnosisUrl).toBe(
      `https://github.com/${REPO}/issues/5#issuecomment-4`,
    );
    expect(afterDiagCi.output).toContain(`https://github.com/${REPO}/issues/5#issuecomment-4`);

    // 3rd CI failure AFTER DIAGNOSIS (order 5 > diagnosis order 4) -> ESCALATE_HUMAN
    const thirdSha = "d".repeat(40);
    setupGithubMock({
      prHeadSha: thirdSha,
      prBody: makePrBody(5, thirdSha),
      runs: () => [ciRun("completed", "failure", thirdSha, 5)],
      branchRuns: [
        ciRun("completed", "failure", OLD_SHA, 1),
        ciRun("completed", "failure", HEAD_SHA, 3),
        ciRun("completed", "failure", thirdSha, 5),
      ],
      issueComments: [diagnosisComment(4)],
    });
    const escalatedCi = await runNext("tap-dot");
    expect(escalatedCi.decision.action).toBe("ESCALATE_HUMAN");
  });

  it("matches native GitHub reviews strictly by commit_id === headSha and marks re-review as rework", async () => {
    // Stale APPROVED or CHANGES_REQUESTED on OLD_SHA must NOT match HEAD_SHA
    setupGithubMock({ reviews: [reviewItem("APPROVED", OLD_SHA, 1)] });
    const afterPush = await runNext("tap-dot");
    expect(afterPush.decision.action).toBe("REVIEW_PR");
    expect(afterPush.decision.rework).toBe(true);
    expect(afterPush.dispatch?.rework).toBe(true);

    // Fresh PR with zero reviews -> rework=false
    setupGithubMock({ reviews: [] });
    const firstReview = await runNext("tap-dot");
    expect(firstReview.decision.action).toBe("REVIEW_PR");
    expect(firstReview.decision.rework).toBe(false);
    expect(firstReview.dispatch?.rework).toBe(false);
  });

  it("transitions native CHANGES_REQUESTED: 1st -> FIX_REVIEW, 2nd -> DIAGNOSE -> FIX_REVIEW (with DIAGNOSIS) -> ESCALATE_HUMAN", async () => {
    setupGithubMock({ reviews: [reviewItem("CHANGES_REQUESTED", HEAD_SHA, 1)] });
    const firstFail = await runNext("tap-dot");
    expect(firstFail.decision.action).toBe("FIX_REVIEW");
    expect(firstFail.output).toContain(`https://github.com/${REPO}/pull/11#pullrequestreview-501`);

    setupGithubMock({
      reviews: [
        reviewItem("CHANGES_REQUESTED", OLD_SHA, 1),
        reviewItem("CHANGES_REQUESTED", HEAD_SHA, 2),
      ],
    });
    const diagnoseRes = await runNext("tap-dot");
    expect(diagnoseRes.decision.action).toBe("DIAGNOSE");
    expect(diagnoseRes.output).toContain("Owner tiếp theo: @Reviewer");

    setupGithubMock({
      reviews: [
        reviewItem("CHANGES_REQUESTED", OLD_SHA, 1),
        reviewItem("CHANGES_REQUESTED", HEAD_SHA, 2),
      ],
      issueComments: [diagnosisComment(3)],
    });
    const postDiagnosisFix = await runNext("tap-dot");
    expect(postDiagnosisFix.decision.action).toBe("FIX_REVIEW");
    expect(postDiagnosisFix.output).toContain(`https://github.com/${REPO}/issues/5#issuecomment-3`);

    const thirdSha = "d".repeat(40);
    setupGithubMock({
      prHeadSha: thirdSha,
      prBody: makePrBody(5, thirdSha),
      reviews: [
        reviewItem("CHANGES_REQUESTED", OLD_SHA, 1),
        reviewItem("CHANGES_REQUESTED", HEAD_SHA, 2),
        reviewItem("CHANGES_REQUESTED", thirdSha, 4),
      ],
      issueComments: [diagnosisComment(3)],
    });
    const escalateRes = await runNext("tap-dot");
    expect(escalateRes.decision.action).toBe("ESCALATE_HUMAN");
    expect(escalateRes.output).toContain("Owner tiếp theo: Con người");
  });

  it("waits for GitHub auto-merge when APPROVED on headSha, closes the issue, and transitions to next step (no MERGE_PR)", async () => {
    let merged = false;
    let clockMs = 0;
    setupGithubMock({
      prAutoMerge: true,
      prMerged: () => merged,
      reviews: [reviewItem("APPROVED", HEAD_SHA, 2)],
    });
    const res = await runNext("tap-dot", {
      now: () => clockMs,
      sleep: (ms) => {
        clockMs += ms;
        merged = true;
        return Promise.resolve();
      },
      onWait: () => undefined,
    });
    expect(gh).toHaveBeenCalledWith("issue", "close", "5", "--repo", REPO);
    expect(res.decision.action).toBe("SHIP_GAME");

    // When auto_merge is NOT enabled on an approved PR, escalates cleanly with verdict PASS
    setupGithubMock({
      prAutoMerge: false,
      reviews: [reviewItem("APPROVED", HEAD_SHA, 2)],
    });
    const stuckApproval = await runNext("tap-dot");
    expect(stuckApproval.decision.action).toBe("ESCALATE_HUMAN");
    expect(stuckApproval.decision.verdict).toBe("PASS");
  });

  it("recognizes structured BLOCKED: comments from Builder (-> DIAGNOSE then ESCALATE_HUMAN) and Reviewer (-> ESCALATE_HUMAN)", async () => {
    // Builder BLOCKED: on open PR with no prior diagnosis -> DIAGNOSE
    setupGithubMock({
      prComments: [blockedComment(2, { login: "builder", sha: HEAD_SHA })],
    });
    const builderBlocked = await runNext("tap-dot");
    expect(builderBlocked.decision.action).toBe("DIAGNOSE");
    expect(builderBlocked.decision.verdict).toBe("BLOCKED");

    // Reviewer posts DIAGNOSIS (order 3 > blocked order 2) -> unblocks back to normal routing
    setupGithubMock({
      runs: () => [ciRun("completed", "failure", HEAD_SHA, 1)],
      branchRuns: [ciRun("completed", "failure", HEAD_SHA, 1)],
      prComments: [blockedComment(2, { login: "builder", sha: HEAD_SHA })],
      issueComments: [diagnosisComment(3)],
    });
    const unblocked = await runNext("tap-dot");
    expect(unblocked.decision.action).toBe("FIX_CI");

    // Builder posts another BLOCKED: AFTER DIAGNOSIS (order 4 > diagnosis order 3) -> ESCALATE_HUMAN
    setupGithubMock({
      prComments: [blockedComment(4, { login: "builder", sha: HEAD_SHA })],
      issueComments: [diagnosisComment(3)],
    });
    const postDiagBlocked = await runNext("tap-dot");
    expect(postDiagBlocked.decision.action).toBe("ESCALATE_HUMAN");

    // Reviewer posts BLOCKED: (e.g. missing CI artifact) -> ESCALATE_HUMAN immediately
    setupGithubMock({
      prComments: [
        blockedComment(2, { login: "reviewer", sha: HEAD_SHA, summary: "Thiếu e2e-evidence" }),
      ],
    });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");

    // Builder posts BLOCKED: on open issue before opening any PR -> ESCALATE_HUMAN
    setupGithubMock({
      openPrNumbers: [],
      issueCommentsMap: {
        5: [blockedComment(1, { login: "builder", target: "issue", summary: "Mâu thuẫn BRIEF" })],
      },
    });
    expect((await runNext("tap-dot")).decision.action).toBe("ESCALATE_HUMAN");
  });

  it("marks rework=true from priorDispatches in decideNextStep", () => {
    const res = decideNextStep({
      repo: REPO,
      slug: "tap-dot",
      gameBranchSha: BASE_SHA,
      gameBranchUrl: `https://github.com/${REPO}/tree/game/tap-dot`,
      issues: [{ number: 5, title: "Menu", state: "open", body: null, url: "https://x/5" }],
      priorDispatches: [{ action: "BUILD_ISSUE", issue: 5 }],
      openPrCount: 0,
      openPrNumbers: [],
      openPr: null,
      configuredReviewerLogin: "reviewer",
    });
    expect(res.action).toBe("BUILD_ISSUE");
    expect(res.rework).toBe(true);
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
        if (attempt === 2) return [ciRun("in_progress", null, HEAD_SHA, 1)];
        return [ciRun("completed", "success", HEAD_SHA, 2)];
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

  it("selects the latest non-cancelled CI run when duplicate runs share the same timestamp", async () => {
    const branch = "issue/5-tap-dot";
    const cancelledOld = {
      ...ciRun("completed", "cancelled", HEAD_SHA, 1, branch),
      html_url: `https://github.com/${REPO}/actions/runs/71`,
    };
    const runningNew = {
      ...ciRun("in_progress", null, HEAD_SHA, 2, branch),
      html_url: `https://github.com/${REPO}/actions/runs/72`,
    };
    const passedNew = {
      ...ciRun("completed", "success", HEAD_SHA, 2, branch),
      html_url: `https://github.com/${REPO}/actions/runs/72`,
    };
    const failedNewer = {
      ...ciRun("completed", "failure", HEAD_SHA, 3, branch),
      html_url: `https://github.com/${REPO}/actions/runs/73`,
    };

    expect(selectLatestCiRun([cancelledOld, runningNew], HEAD_SHA, branch)?.id).toBe(72);
    expect(selectLatestCiRun([cancelledOld, passedNew], HEAD_SHA, branch)?.id).toBe(72);
    expect(selectLatestCiRun([passedNew, failedNewer], HEAD_SHA, branch)?.id).toBe(73);
    expect(selectLatestCiRun([cancelledOld], HEAD_SHA, branch)?.id).toBe(71);
    expect(
      selectLatestCiRun(
        [
          { ...cancelledOld, id: 75 },
          { ...passedNew, id: 72 },
        ],
        HEAD_SHA,
        branch,
      )?.id,
    ).toBe(72);

    setupGithubMock({
      reviews: [],
      runs: () => [cancelledOld, passedNew],
      checks: () => [
        {
          name: "check",
          state: "SUCCESS",
          bucket: "pass",
          link: `${passedNew.html_url}/job/1`,
        },
      ],
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("REVIEW_PR");
    expect(res.decision.ci).toBe("xanh");
  });
});

describe("failed checks outside ci.yml and maintainer-owned paths (ADR-010)", () => {
  const policyRunUrl = `https://github.com/${REPO}/actions/runs/90`;
  const policyLog =
    "policy\tCheck game PR policy\t2026-12-09T08:00:00.0000000Z Error: Game PR changes a file outside its scope: tools/x.ts";

  it("fetches the failed log of the run a red policy check belongs to, not the green ci.yml run", async () => {
    setupGithubMock({
      reviews: [],
      checks: () => [
        { name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` },
        { name: "policy", state: "FAILURE", bucket: "fail", link: `${policyRunUrl}/job/5` },
      ],
      failedLog: policyLog,
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("FIX_CI");
    expect(res.decision.jobName).toBe("policy");
    expect(res.decision.logLines?.join("\n")).toContain("outside its scope: tools/x.ts");
    expect(gh).toHaveBeenCalledWith("run", "view", "90", "--repo", REPO, "--log-failed");
    expect(gh).not.toHaveBeenCalledWith("run", "view", "71", "--repo", REPO, "--log-failed");
  });

  it("points at the link instead of an unrelated log when a failed check has no Actions run", async () => {
    setupGithubMock({
      reviews: [],
      checks: () => [
        { name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` },
        { name: "external", state: "FAILURE", bucket: "fail", link: "https://ci.example/build/7" },
      ],
      failedLog: "log of the green ci.yml run",
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("FIX_CI");
    expect(res.decision.logLines).toEqual(["Xem chi tiết log tại https://ci.example/build/7"]);
    expect(gh).not.toHaveBeenCalledWith(
      "run",
      "view",
      expect.anything(),
      "--repo",
      REPO,
      "--log-failed",
    );
  });

  it("trusts a failed check's run only for this repository and this PR head", async () => {
    setupGithubMock({ reviews: [] });
    const ci = { ...ciRun("completed", "success", HEAD_SHA, 1), id: 77 };
    const checkAt = (link: string) => ({ name: "policy", state: "FAILURE", bucket: "fail", link });

    // Same run as ci.yml: unchanged. A run of this repository on the PR head: its own id.
    expect(await runForFailedCheck(REPO, ci, checkAt(`${RUN_URL}/job/1`), HEAD_SHA)).toEqual(ci);
    expect(
      await runForFailedCheck(REPO, ci, checkAt(`${policyRunUrl}/job/5`), HEAD_SHA),
    ).toMatchObject({ id: 90, html_url: policyRunUrl });

    // Another repository, a lookalike host, a non-numeric id and a non-run link fall back to the link.
    for (const link of [
      "https://github.com/other/repo/actions/runs/90/job/5",
      `https://github.com.evil.example/${REPO}/actions/runs/90`,
      `https://github.com/${REPO}/actions/runs/abc`,
      `https://github.com/${REPO}/pull/11`,
      "",
    ]) {
      const run = await runForFailedCheck(REPO, ci, checkAt(link), HEAD_SHA);
      expect(run.id, link).toBeUndefined();
      expect(run.html_url, link).toBe(link || ci.html_url);
    }

    // A run of another commit never supplies the log.
    setupGithubMock({ reviews: [], otherRunHeadSha: OLD_SHA });
    const stale = await runForFailedCheck(REPO, ci, checkAt(`${policyRunUrl}/job/5`), HEAD_SHA);
    expect(stale.id).toBeUndefined();
  });

  it("does not read a log from a run of another commit or repository", async () => {
    setupGithubMock({
      reviews: [],
      otherRunHeadSha: OLD_SHA,
      checks: () => [
        { name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` },
        { name: "policy", state: "FAILURE", bucket: "fail", link: `${policyRunUrl}/job/5` },
      ],
      failedLog: "log of an unrelated run",
    });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("FIX_CI");
    expect(res.decision.logLines).toEqual([`Xem chi tiết log tại ${policyRunUrl}/job/5`]);
    expect(gh).not.toHaveBeenCalledWith("run", "view", "90", "--repo", REPO, "--log-failed");
  });

  it("counts repeated red policy checks toward DIAGNOSE and then the human, like ci.yml failures", async () => {
    const policyFail = { conclusion: "failure", completedAt: "2026-12-09T08:05:00Z" };
    const checks = () => [
      { name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` },
      { name: "policy", state: "FAILURE", bucket: "fail", link: `${policyRunUrl}/job/5` },
    ];
    const green = (sha: string, order: number) => ({
      ...ciRun("completed", "success", sha, order),
      updated_at: `2026-12-09T08:0${order}:00Z`,
    });

    // First red policy: FIX_CI.
    setupGithubMock({
      runs: () => [green(HEAD_SHA, 1)],
      branchRuns: [green(HEAD_SHA, 1)],
      policyChecks: { [HEAD_SHA]: policyFail },
      checks,
    });
    expect((await runNext("tap-dot")).decision.action).toBe("FIX_CI");

    // The Builder pushed a new head and policy is red again: second consecutive failure -> DIAGNOSE.
    setupGithubMock({
      prHeadSha: HEAD_SHA,
      runs: () => [green(HEAD_SHA, 2)],
      branchRuns: [green(OLD_SHA, 1), green(HEAD_SHA, 2)],
      policyChecks: { [OLD_SHA]: policyFail, [HEAD_SHA]: policyFail },
      checks,
    });
    const second = await runNext("tap-dot");
    expect(second.decision.action).toBe("DIAGNOSE");
    expect(second.output).toContain("trượt FIX_CI 2 lần liên tiếp");

    // A green policy on the older head breaks the streak: still FIX_CI.
    setupGithubMock({
      prHeadSha: HEAD_SHA,
      runs: () => [green(HEAD_SHA, 2)],
      branchRuns: [green(OLD_SHA, 1), green(HEAD_SHA, 2)],
      policyChecks: { [HEAD_SHA]: policyFail },
      checks,
    });
    expect((await runNext("tap-dot")).decision.action).toBe("FIX_CI");

    // The Reviewer's DIAGNOSIS predates the newest red policy, so the human is next.
    setupGithubMock({
      prHeadSha: HEAD_SHA,
      runs: () => [green(HEAD_SHA, 3)],
      branchRuns: [green(OLD_SHA, 1), green(HEAD_SHA, 3)],
      policyChecks: {
        [OLD_SHA]: policyFail,
        [HEAD_SHA]: { conclusion: "failure", completedAt: "2026-12-09T08:10:00Z" },
      },
      checks,
      issueComments: [diagnosisComment(1)],
    });
    const afterDiagnosis = await runNext("tap-dot");
    expect(afterDiagnosis.decision.action).toBe("ESCALATE_HUMAN");
  });

  it("routes an approved PR that touches the lockfile to the maintainer instead of waiting for auto-merge", async () => {
    // Auto-merge is on: without the maintainer paths, next would wait for a merge that cannot land.
    setupGithubMock({
      prAutoMerge: true,
      extraFiles: ["pnpm-lock.yaml"],
      reviews: [reviewItem("APPROVED", HEAD_SHA, 2)],
    });
    const res = await runNext("tap-dot", {
      now: () => 0,
      sleep: () => Promise.reject(new Error("must not wait for auto-merge")),
      onWait: () => undefined,
    });
    expect(res.decision.action).toBe("ESCALATE_HUMAN");
    expect(res.decision.verdict).toBe("BLOCKED");
    expect(res.decision.reason).toContain("Code Owner review của người bảo trì");
    expect(res.decision.reason).toContain("pnpm-lock.yaml");
    expect(res.decision.reason).not.toContain("kiểm tra auto-merge");
  });

  it("keeps the generic stuck-approval message for PRs without maintainer-owned files", async () => {
    setupGithubMock({ prAutoMerge: false, reviews: [reviewItem("APPROVED", HEAD_SHA, 2)] });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("ESCALATE_HUMAN");
    expect(res.decision.reason).toContain("kiểm tra auto-merge");
  });
});

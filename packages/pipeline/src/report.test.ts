import { describe, expect, it } from "vitest";
import type { RunResult } from "./pipeline.ts";
import { issueComment, prBody } from "./report.ts";

const result: RunResult = {
  runId: "r",
  verdict: "FAIL",
  reason: "1 blocking issue(s) left after 2 repair round(s)",
  slug: "lamp-turn",
  gameDir: "/g",
  title: { en: "Lamp Turn", vi: "Chuyển Đèn" },
  rounds: 2,
  objectives: [
    { id: "AC1", verify: "test", status: "passed", detail: "3 runs passed" },
    { id: "AC3", verify: "visual", status: "failed", detail: "banner | hidden" },
  ],
  verify: {
    runId: "v",
    identity: { sourceHash: "s", distHash: "d", buildDigest: "0123456789abcdef0123" },
    tests: { passed: 30, failed: 1, skipped: 0 },
    steps: [],
  },
  critique: {
    buildDigest: "0123456789abcdef0123",
    verifyRunId: "v",
    verdict: "not_ready",
    scores: { clarity: 4, rules_match_design: 4, layout: 2, feedback: 4, polish: 3 },
    summary: "Banner hides the board.",
    notes: [],
  },
  openIssues: [{ source: "critic", owner: "implement", message: "Banner hides the board" }],
  agents: [],
  startedAt: "",
  finishedAt: "",
};

describe("issueComment", () => {
  it("summarizes a finished lượt with links, coverage and open issues", () => {
    const text = issueComment(
      result,
      { branch: "b", prUrl: "https://pr", previewUrl: undefined, problems: [] },
      "https://run",
    );
    expect(text).toContain("**Lượt chạy: FAIL** - Chuyển Đèn (Lamp Turn)");
    expect(text).toContain("- PR: https://pr");
    expect(text).toContain("- 1/2 tiêu chí đạt, 2 vòng sửa");
    expect(text).toContain("- **implement** (critic): Banner hides the board");
    expect(text).toContain("Chi tiết và bằng chứng: https://run");
  });

  it("explains a lượt that stopped before any result", () => {
    expect(issueComment(undefined, undefined, "https://run")).toContain("Xem log: https://run");
  });
});

describe("prBody", () => {
  it("escapes table cells and states how the PR is accepted", () => {
    const body = prBody(result, { previewUrl: undefined, runUrl: "https://run", issue: 7 });
    expect(body).toContain("| AC3 | critic xem ảnh | trượt | banner \\| hidden |");
    expect(body).toContain("Ý tưởng: #7");
    expect(body).toContain("build digest `0123456789abcdef`");
    expect(body).not.toMatch(/\n\n\n/);
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildDispatch, DISPATCH_LIMITS, formatNextOutput } from "./next-dispatch.ts";
import { HEAD_SHA, reviewItem, setupGithubMock } from "./next-fixtures.ts";
import type { Mentions, NextDecision } from "./next-state.ts";
import { runNext } from "./next.ts";

vi.mock("./github.ts");

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("FACTORY_REVIEWER_LOGIN", "reviewer");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

const MENTIONS: Mentions = { chief: "@Chief", builder: "@Builder Luna", reviewer: "@Reviewer" };
const SHA = "a".repeat(40);

function decision(overrides: Partial<NextDecision>): NextDecision {
  return {
    action: "BUILD_ISSUE",
    slug: "color-slide",
    issue: 43,
    issueUrl: "https://github.com/o/r/issues/43",
    pr: null,
    headRef: "issue/43-color-slide",
    targetUrl: "https://github.com/o/r/tree/game/color-slide",
    sha: SHA,
    verdict: "BLOCKED",
    ci: "xanh",
    reason: "Chưa có PR mở.",
    ...overrides,
  };
}

describe("buildDispatch", () => {
  it("hands BUILD_ISSUE to the Builder by bot name, without any @mention in the brief", () => {
    const d = buildDispatch(decision({}), MENTIONS);
    expect(d).not.toBeNull();
    expect(d?.tool).toBe("coordinate_bots");
    expect(d?.bot_ids).toEqual(["Builder Luna"]);
    expect(d?.rework).toBe(false);
    expect(d?.reason).toBe("color-slide issue #43: BUILD_ISSUE");
    expect(d?.message).toContain("Owner tiếp theo: Builder Luna");
    expect(d?.message).toContain("Làm issue #43 (https://github.com/o/r/issues/43)");
    expect(d?.message).toContain("theo skills/build-issue.md.\n");
    expect(d?.message).toContain("câu trả lời tự quay về Chief");
    expect(d?.message).toContain("không gọi close_thread");
    expect(d?.message).not.toContain("Làm theo charter");
    expect(d?.message).not.toContain("Đọc AGENTS.md");
    expect(d?.message).not.toMatch(/@\w/);
    expect(d?.done_when).toContain("`pnpm factory verify color-slide` PASS");
    expect(d?.done_when).toContain("gh pr merge --auto --squash");
  });

  it("hands REVIEW_PR and DIAGNOSE to the Reviewer with native gh pr review done_when", () => {
    const review = buildDispatch(decision({ action: "REVIEW_PR", pr: 46 }), MENTIONS);
    expect(review?.bot_ids).toEqual(["Reviewer"]);
    expect(review?.rework).toBe(false);
    expect(review?.done_when).toContain(SHA);
    expect(review?.done_when).toContain("gh pr review --approve");

    const reReview = buildDispatch(
      decision({ action: "REVIEW_PR", pr: 46, rework: true }),
      MENTIONS,
    );
    expect(reReview?.rework).toBe(true);

    const diagnose = buildDispatch(decision({ action: "DIAGNOSE", pr: 46 }), MENTIONS);
    expect(diagnose?.bot_ids).toEqual(["Reviewer"]);
    expect(diagnose?.done_when).toContain("DIAGNOSIS:");
    expect(diagnose?.reason).toBe("color-slide issue #43: DIAGNOSE");
  });

  it("marks FIX_PR, FIX_CI, FIX_REVIEW (and rework=true decisions) as rework", () => {
    const fixPr = buildDispatch(decision({ action: "FIX_PR", pr: 46 }), MENTIONS);
    const fixCi = buildDispatch(decision({ action: "FIX_CI", pr: 46 }), MENTIONS);
    const fixReview = buildDispatch(decision({ action: "FIX_REVIEW", pr: 46 }), MENTIONS);
    expect(fixPr?.bot_ids).toEqual(["Builder Luna"]);
    expect(fixPr?.rework).toBe(true);
    expect(fixPr?.reason).toBe("color-slide PR #46: FIX_PR");
    expect(fixPr?.done_when).toContain("pnpm factory pr-policy");
    expect(fixCi?.rework).toBe(true);
    expect(fixReview?.rework).toBe(true);
    expect(fixReview?.reason).toBe("color-slide PR #46: FIX_REVIEW");
  });

  it("returns null when Chief or a person acts next", () => {
    for (const action of ["SHIP_GAME", "ESCALATE_HUMAN"] as const) {
      expect(buildDispatch(decision({ action }), MENTIONS)).toBeNull();
    }
  });

  it("keeps a huge CI log inside MausBot limits and still ends with the report rule", () => {
    const logLines = Array.from({ length: 400 }, (_, i) => `${"x".repeat(80)} ${i}`);
    const d = buildDispatch(decision({ action: "FIX_CI", pr: 46, logLines }), MENTIONS);
    expect(d?.message.length).toBeLessThanOrEqual(DISPATCH_LIMITS.message);
    expect(d?.message).toContain("[đã cắt bớt, xem log đầy đủ trên GitHub]");
    expect(d?.message.trimEnd().endsWith("câu trả lời tự quay về Chief.")).toBe(true);
    expect(d?.done_when.length).toBeLessThanOrEqual(DISPATCH_LIMITS.done_when);
    expect(d?.reason.length).toBeLessThanOrEqual(DISPATCH_LIMITS.reason);
  });
});

describe("formatNextOutput", () => {
  it("appends the coordinate_bots arguments as one JSON line after the group block", () => {
    const out = formatNextOutput(decision({}), MENTIONS);
    const lines = out.split("\n");
    expect(lines[0]).toBe("Action: BUILD_ISSUE");
    expect(out).toContain("Giao việc: gọi coordinate_bots");
    const args = JSON.parse(lines.at(-1) ?? "") as Record<string, unknown>;
    expect(args).toMatchObject({ bot_ids: ["Builder Luna"], rework: false });
    expect(args).not.toHaveProperty("tool");
  });

  it("prints no dispatch for SHIP_GAME or ESCALATE_HUMAN", () => {
    const out = formatNextOutput(decision({ action: "SHIP_GAME" }), MENTIONS);
    expect(out).not.toContain("coordinate_bots");
  });
});

describe("runNext dispatch", () => {
  it("returns the Reviewer dispatch in the result and printed output", async () => {
    setupGithubMock({});
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("REVIEW_PR");
    expect(res.dispatch?.bot_ids).toEqual(["Reviewer"]);
    expect(res.dispatch?.done_when).toContain(HEAD_SHA);
    expect(res.output).toContain(JSON.stringify(res.dispatch?.done_when));
  });

  it("returns no dispatch when an approved PR without auto-merge escalates to human", async () => {
    setupGithubMock({ reviews: [reviewItem("APPROVED", HEAD_SHA, 1)] });
    const res = await runNext("tap-dot");
    expect(res.decision.action).toBe("ESCALATE_HUMAN");
    expect(res.dispatch).toBeNull();
  });
});

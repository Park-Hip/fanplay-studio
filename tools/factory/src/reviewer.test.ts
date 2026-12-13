import path from "node:path";
import { describe, expect, it } from "vitest";
import { ModelTimeoutError, type ModelCallInput } from "./model-call.ts";
import { CAPS, MODELS, notifyMarker, reviewMarker } from "./pipeline-contract.ts";
import { MAX_DIFF_CHARS, runReview, type ReviewModelFn, type ReviewerDeps } from "./reviewer.ts";
import type { ReviewVerdictValue } from "./reviewer-prompt.ts";
import { reviewErrorMarker } from "./reviewer-types.ts";
import { FakeGitHub, OTHER_SHA, successfulRun, TEST_SHA } from "./reviewer-test-fakes.ts";

const APPROVE: ReviewVerdictValue = { verdict: "approve", summary: "Ổn rồi.", findings: [] };
const BLOCKER = {
  severity: "blocker" as const,
  file: "games/test-game/src/main.ts",
  problem: "Màn thắng hiện sai số bước.",
  fix: "Hiện đúng số bước trên màn hình.",
};

interface Harness {
  gh: FakeGitHub;
  seen: { input?: ModelCallInput<ReviewVerdictValue>; calls: number };
  deps: ReviewerDeps;
}

function harness(overrides: { value?: ReviewVerdictValue; error?: Error } = {}): Harness {
  const gh = new FakeGitHub();
  const seen: Harness["seen"] = { calls: 0 };
  const callModelFn: ReviewModelFn = (input) => {
    seen.calls += 1;
    seen.input = input;
    if (overrides.error !== undefined) return Promise.reject(overrides.error);
    return Promise.resolve({
      value: overrides.value ?? APPROVE,
      model: MODELS.reviewer,
      durationMs: 1,
    });
  };
  const deps: ReviewerDeps = {
    github: gh,
    callModelFn,
    secretsToGuard: ["app-token", "reviewer-token", "test-private-key"],
  };
  return { gh, seen, deps };
}

function errorComment(sha: string = TEST_SHA, login = "parkhip-bot-junior") {
  return { user: { login }, body: `${notifyMarker("error")}\n${reviewErrorMarker(sha)}` };
}

describe("runReview", () => {
  it("approves a clean PR and passes the right model input", async () => {
    const { gh, seen, deps } = harness();
    const outcome = await runReview({ pr: 5, sha: TEST_SHA, runId: 4242 }, deps);
    expect(outcome.status).toBe("approved");
    expect(outcome.verdict).toBe("approve");
    expect(gh.postedReviews).toHaveLength(1);
    expect(gh.postedReviews[0]?.payload.event).toBe("APPROVE");
    expect(gh.postedReviews[0]?.payload.commitId).toBe(TEST_SHA);
    expect(gh.postedReviews[0]?.payload.body).toContain(`Commit: ${TEST_SHA}`);
    expect(gh.postedReviews[0]?.payload.body).toContain(reviewMarker(TEST_SHA));
    expect(seen.input?.model).toBe(MODELS.reviewer);
    expect(seen.input?.timeoutMinutes).toBe(CAPS.reviewerCallMinutes);
    expect(seen.input?.secretsToGuard).toEqual(["app-token", "reviewer-token", "test-private-key"]);
    const images = seen.input?.images ?? [];
    expect(images).toHaveLength(12);
    const names = images.map((image) => path.basename(image)).join(" ");
    for (const viewport of ["phone-portrait", "desktop-landscape", "square"]) {
      expect(names).toContain(viewport);
    }
  });

  it("selects the latest successful CI run when no run id is given", async () => {
    const { gh, deps } = harness();
    gh.runs = [
      { ...successfulRun(), id: 9999, conclusion: "failure" },
      { ...successfulRun(), id: 4242, conclusion: "success" },
    ];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("approved");
    expect(gh.artifactRunIds).toEqual([4242]);
  });

  it("requests changes when the model reports a blocker", async () => {
    const { gh, deps } = harness({
      value: { verdict: "request_changes", summary: "Chưa đạt.", findings: [BLOCKER] },
    });
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("request_changes");
    expect(gh.postedReviews[0]?.payload.event).toBe("REQUEST_CHANGES");
    expect(gh.postedReviews[0]?.payload.body).toContain("sai số bước");
  });

  it("forces request_changes when a blocker exists even if the model said approve", async () => {
    const { gh, deps } = harness({
      value: { verdict: "approve", summary: "Nhìn qua thì ổn.", findings: [BLOCKER] },
    });
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.verdict).toBe("request_changes");
    expect(gh.postedReviews[0]?.payload.event).toBe("REQUEST_CHANGES");
  });

  it("approves when only minor findings exist even if the model said request_changes", async () => {
    const { gh, deps } = harness({
      value: {
        verdict: "request_changes",
        summary: "Có vài điểm nhỏ.",
        findings: [{ ...BLOCKER, severity: "minor" }],
      },
    });
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.verdict).toBe("approve");
    expect(gh.postedReviews[0]?.payload.event).toBe("APPROVE");
  });

  it("exits stale without calling the model when --sha no longer matches the head", async () => {
    const { gh, seen, deps } = harness();
    const outcome = await runReview({ pr: 5, sha: OTHER_SHA }, deps);
    expect(outcome.status).toBe("stale");
    expect(seen.calls).toBe(0);
    expect(gh.postedReviews).toHaveLength(0);
    expect(gh.postedComments).toHaveLength(0);
  });

  it("exits stale without posting when the head moves during the model call", async () => {
    const { gh, seen, deps } = harness();
    gh.headShaAfterFirstGet = OTHER_SHA;
    const outcome = await runReview({ pr: 5, sha: TEST_SHA }, deps);
    expect(outcome.status).toBe("stale");
    expect(seen.calls).toBe(1);
    expect(gh.postedReviews).toHaveLength(0);
  });

  it("skips when parkhip-bot-junior already reviewed this sha", async () => {
    const { gh, seen, deps } = harness();
    gh.reviews = [
      { user: { login: "parkhip-bot-junior" }, body: `done\n${reviewMarker(TEST_SHA)}` },
    ];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("skipped");
    expect(seen.calls).toBe(0);
    expect(gh.postedReviews).toHaveLength(0);
  });

  it("requests changes without calling the model when the diff is oversized", async () => {
    const { gh, seen, deps } = harness();
    gh.diffText = "x".repeat(MAX_DIFF_CHARS + 1);
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("request_changes");
    expect(seen.calls).toBe(0);
    expect(gh.postedReviews[0]?.payload.event).toBe("REQUEST_CHANGES");
    expect(gh.postedReviews[0]?.payload.body).toContain("quá lớn");
  });

  it("posts an error comment and never approves when the artifact is missing", async () => {
    const { gh, seen, deps } = harness();
    gh.artifacts = [];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("error");
    expect(seen.calls).toBe(0);
    expect(gh.postedReviews).toHaveLength(0);
    expect(gh.postedComments).toHaveLength(1);
    expect(gh.postedComments[0]?.body).toContain(notifyMarker("error"));
  });

  it("posts an error comment on model timeout and never approves", async () => {
    const { gh, deps } = harness({ error: new ModelTimeoutError("too slow") });
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("error");
    expect(gh.postedReviews).toHaveLength(0);
    expect(gh.postedComments[0]?.body).toContain(notifyMarker("error"));
    expect(gh.postedComments[0]?.body).toContain("quá thời gian");
  });

  it("dry-run calls the model but posts nothing", async () => {
    const { gh, seen, deps } = harness();
    const outcome = await runReview({ pr: 5, dryRun: true }, deps);
    expect(outcome.status).toBe("dry_run");
    expect(outcome.verdict).toBe("approve");
    expect(seen.calls).toBe(1);
    expect(gh.postedReviews).toHaveLength(0);
    expect(gh.postedComments).toHaveLength(0);
  });

  it("stops at the error cap for this sha without calling the model or posting", async () => {
    const { gh, seen, deps } = harness();
    gh.comments = [errorComment(), errorComment(TEST_SHA, "ParkHip-Bot-Junior")];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("skipped");
    expect(outcome.reason).toBe("error cap reached");
    expect(seen.calls).toBe(0);
    expect(gh.postedComments).toHaveLength(0);
    expect(gh.postedReviews).toHaveLength(0);
  });

  it("proceeds past the error cap when --force is given", async () => {
    const { gh, seen, deps } = harness();
    gh.comments = [errorComment(), errorComment()];
    const outcome = await runReview({ pr: 5, force: true }, deps);
    expect(outcome.status).toBe("approved");
    expect(seen.calls).toBe(1);
    expect(gh.postedReviews).toHaveLength(1);
  });

  it("does not count error comments for a different sha toward the cap", async () => {
    const { gh, deps } = harness();
    gh.comments = [errorComment(OTHER_SHA), errorComment(OTHER_SHA)];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("approved");
  });

  it("does not count error comments by another login toward the cap", async () => {
    const { gh, deps } = harness();
    gh.comments = [errorComment(TEST_SHA, "someone-else"), errorComment(TEST_SHA, "someone-else")];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("approved");
  });

  it("adds the will-not-retry line only on the attempt that reaches the cap", async () => {
    const first = harness();
    first.gh.artifacts = [];
    const firstOutcome = await runReview({ pr: 5 }, first.deps);
    expect(firstOutcome.status).toBe("error");
    const firstBody = first.gh.postedComments[0]?.body ?? "";
    expect(firstBody.split("\n")).toContain(reviewErrorMarker(TEST_SHA));
    expect(firstBody).toContain(`Commit: ${TEST_SHA}`);
    expect(firstBody).toContain(notifyMarker("error"));
    expect(firstBody).not.toContain("không tự động thử lại");
    const second = harness();
    second.gh.artifacts = [];
    second.gh.comments = [errorComment()];
    const secondOutcome = await runReview({ pr: 5 }, second.deps);
    expect(secondOutcome.status).toBe("error");
    const secondBody = second.gh.postedComments[0]?.body ?? "";
    expect(secondBody.split("\n")).toContain(reviewErrorMarker(TEST_SHA));
    expect(secondBody).toContain("không tự động thử lại cho commit này");
    expect(secondBody).toContain("pnpm factory review --pr 5 --force");
  });

  it("skips closed, merged and draft PRs without posting", async () => {
    const mutations: Partial<FakeGitHub>[] = [
      { state: "closed" },
      { merged: true },
      { draft: true },
    ];
    for (const mutation of mutations) {
      const { gh, seen, deps } = harness();
      Object.assign(gh, mutation);
      const outcome = await runReview({ pr: 5 }, deps);
      expect(outcome.status).toBe("skipped");
      expect(outcome.reason).toBe("not open");
      expect(seen.calls).toBe(0);
      expect(gh.postedComments).toHaveLength(0);
      expect(gh.postedReviews).toHaveLength(0);
    }
  });

  it("rejects a CI run named CI whose path is not the ci workflow", async () => {
    const { gh, seen, deps } = harness();
    gh.runs = [{ ...successfulRun(), name: "CI", path: ".github/workflows/other.yml" }];
    const outcome = await runReview({ pr: 5 }, deps);
    expect(outcome.status).toBe("error");
    expect(seen.calls).toBe(0);
    expect(gh.postedReviews).toHaveLength(0);
    expect(gh.postedComments[0]?.body).toContain(reviewErrorMarker(TEST_SHA));
  });
});

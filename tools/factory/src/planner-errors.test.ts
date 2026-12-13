import { describe, expect, it, vi } from "vitest";
import { ModelTimeoutError, SecretLeakError } from "./model-call.ts";
import { formatStateComment, notifyMarker, parseStateComment } from "./pipeline-contract.ts";
import { runPlanner } from "./planner.ts";
import { PLAN_ERROR_MARKER } from "./planner-types.ts";
import {
  BOT_LOGIN,
  FAKE_KEY,
  FAKE_TOKEN,
  fakeBrief,
  makeWorld,
  type FakeWorld,
} from "./planner.fakes.ts";

function run(world: FakeWorld, overrides: { dryRun?: boolean } = {}) {
  return runPlanner({ idea: 7, sender: "operator", dryRun: overrides.dryRun === true }, world.deps);
}

function planErrorComments(world: FakeWorld) {
  return world.github.commentsOf(7).filter((comment) => comment.body.includes(PLAN_ERROR_MARKER));
}

function seedPlanError(world: FakeWorld, authorLogin: string): void {
  world.github.addComment(
    7,
    authorLogin,
    `${notifyMarker("error")}\n${PLAN_ERROR_MARKER}\nPlanner gặp lỗi.\n`,
  );
}

describe("runPlanner unexpected failures", () => {
  it("posts one error comment with both markers when the model times out, and writes no state", async () => {
    const world = makeWorld({
      callModelError: new ModelTimeoutError(`codex timed out with ${FAKE_TOKEN}`),
    });
    await expect(run(world)).rejects.toThrow("quá thời gian chờ");
    const errors = planErrorComments(world);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.authorLogin).toBe(BOT_LOGIN);
    expect(errors[0]?.body).toContain(notifyMarker("error"));
    expect(errors[0]?.body.split("\n")).toContain(PLAN_ERROR_MARKER);
    expect(errors[0]?.body).toContain("Planner quá thời gian chờ khi gọi mô hình.");
    expect(errors[0]?.body).not.toContain(FAKE_TOKEN);
    expect(world.github.stateComments(7)).toHaveLength(0);
    expect(world.prompts).toHaveLength(1);
  });

  it("maps a secret leak to a fixed sentence without the secret", async () => {
    const world = makeWorld({
      callModelError: new SecretLeakError(`answer leaked ${FAKE_TOKEN}`),
    });
    await expect(run(world)).rejects.toThrow("bí mật được bảo vệ");
    const errors = planErrorComments(world);
    expect(errors).toHaveLength(1);
    expect(errors[0]?.body).toContain("chứa bí mật được bảo vệ");
    expect(errors[0]?.body).not.toContain(FAKE_TOKEN);
    expect(errors[0]?.body).not.toContain("answer leaked");
  });

  it("scrubs secrets from a generic error and adds the no-retry line only on the second failure", async () => {
    const failure = new Error(`boom ${FAKE_TOKEN}\n  ${FAKE_KEY} ${"x".repeat(400)}`);
    const world = makeWorld({ callModelError: failure });
    await expect(run(world)).rejects.toThrow("boom");
    await expect(run(world)).rejects.toThrow("boom");
    const errors = planErrorComments(world);
    expect(errors).toHaveLength(2);
    expect(errors[0]?.body).not.toContain(FAKE_TOKEN);
    expect(errors[0]?.body).not.toContain(FAKE_KEY);
    expect(errors[0]?.body).toContain("***");
    expect(errors[0]?.body).not.toContain("không tự thử lại");
    expect(errors[1]?.body).toContain("Planner sẽ không tự thử lại lượt này.");
    const reasonLine = errors[0]?.body.split("\n").find((line) => line.startsWith("boom")) ?? "";
    expect(reasonLine.length).toBeLessThanOrEqual(300);
    expect(world.prompts).toHaveLength(2);
    expect(world.github.stateComments(7)).toHaveLength(0);
  });

  it("posts an error comment and leaves the planning state when scaffolding throws a non-push error", async () => {
    const world = makeWorld({
      scaffoldBranch: () => Promise.reject(new Error("scaffold boom")),
    });
    await expect(run(world)).rejects.toThrow("scaffold boom");
    const states = world.github.stateComments(7);
    expect(states).toHaveLength(1);
    expect(parseStateComment(states[0]?.body ?? "")?.status).toBe("planning");
    expect(planErrorComments(world)).toHaveLength(1);
    expect(world.github.taskIssues()).toHaveLength(0);
    expect(world.github.branches.size).toBe(0);
  });

  it("prints the scrubbed reason and still fails when the error comment cannot be posted", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    try {
      const world = makeWorld({ callModelError: new Error(`boom ${FAKE_TOKEN}`) });
      world.github.failOnNext("createComment:notify");
      await expect(run(world)).rejects.toThrow("***");
      const printed = errorSpy.mock.calls.map((call) => String(call[0] ?? "")).join(" ");
      expect(printed).toContain("***");
      expect(printed).not.toContain(FAKE_TOKEN);
      expect(planErrorComments(world)).toHaveLength(0);
      expect(world.github.stateComments(7)).toHaveLength(0);
    } finally {
      errorSpy.mockRestore();
    }
  });

  it("dry-run with a throwing model posts nothing", async () => {
    const world = makeWorld({ callModelError: new ModelTimeoutError("too slow") });
    await expect(run(world, { dryRun: true })).rejects.toThrow(ModelTimeoutError);
    expect(world.github.commentsOf(7)).toHaveLength(2);
    expect(planErrorComments(world)).toHaveLength(0);
    expect(world.github.stateComments(7)).toHaveLength(0);
  });
});

describe("runPlanner plan-error cap", () => {
  it("stops with no model call and no new notify after two bot plan-error comments", async () => {
    const world = makeWorld();
    seedPlanError(world, BOT_LOGIN);
    seedPlanError(world, BOT_LOGIN);
    const result = await run(world);
    expect(result.status).toBe("stopped");
    expect(result.reason).toContain("hai lần");
    expect(world.prompts).toHaveLength(0);
    const states = world.github.stateComments(7);
    expect(states).toHaveLength(1);
    expect(parseStateComment(states[0]?.body ?? "")?.status).toBe("stopped");
    expect(world.github.notifyComments(7, notifyMarker("error"))).toHaveLength(2);
    expect(planErrorComments(world)).toHaveLength(2);
    expect(world.github.taskIssues()).toHaveLength(0);
  });

  it("stops a planning idea at the cap instead of resuming dispatch", async () => {
    const world = makeWorld();
    world.github.putBriefOnBranch("rocket-sort", fakeBrief());
    world.github.addComment(
      7,
      BOT_LOGIN,
      formatStateComment({
        version: 1,
        idea: 7,
        slug: "rocket-sort",
        luot: 1,
        status: "planning",
        luotStartedAt: "2026-12-13T00:00:00.000Z",
        tasks: [],
        handledCommentIds: [],
      }),
    );
    seedPlanError(world, BOT_LOGIN);
    seedPlanError(world, BOT_LOGIN);
    const result = await run(world);
    expect(result.status).toBe("stopped");
    expect(result.slug).toBe("rocket-sort");
    expect(world.prompts).toHaveLength(0);
    expect(world.scaffoldCalls).toHaveLength(0);
    expect(world.github.taskIssues()).toHaveLength(0);
    const states = world.github.stateComments(7);
    expect(states).toHaveLength(1);
    expect(parseStateComment(states[0]?.body ?? "")?.status).toBe("stopped");
    expect(world.github.notifyComments(7, notifyMarker("error"))).toHaveLength(2);
  });

  it("ignores plan-error comments by another login and calls the model", async () => {
    const world = makeWorld();
    seedPlanError(world, "someone-else");
    seedPlanError(world, "someone-else");
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.prompts).toHaveLength(1);
    expect(world.github.taskIssues()).toHaveLength(3);
  });
});

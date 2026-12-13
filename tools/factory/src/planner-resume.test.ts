import { describe, expect, it } from "vitest";
import { notifyMarker, parseStateComment } from "./pipeline-contract.ts";
import { runPlanner } from "./planner.ts";
import { PushRejectedError } from "./planner-scaffold.ts";
import { FAKE_TOKEN, fakePlan, makeWorld, type FakeWorld } from "./planner.fakes.ts";

function run(world: FakeWorld) {
  return runPlanner({ idea: 7, sender: "operator" }, world.deps);
}

describe("runPlanner rerun after a crash at each write step", () => {
  it("crash at 7a (state comment): rerun replans and creates exactly one state comment", async () => {
    const world = makeWorld({ plans: [fakePlan(), fakePlan()] });
    world.github.failOnNext("createComment:state");
    await expect(run(world)).rejects.toThrow("simulated crash");
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.github.stateComments(7)).toHaveLength(1);
    expect(world.github.taskIssues()).toHaveLength(3);
  });

  it("crash at 7b (after branch push): rerun resumes from the BRIEF without a model call", async () => {
    let scaffoldCalls = 0;
    const world = makeWorld({
      plans: [fakePlan()],
      scaffoldBranch: (request) => {
        scaffoldCalls += 1;
        world.github.putBriefOnBranch(request.slug, request.brief);
        return scaffoldCalls === 1
          ? Promise.reject(new Error("simulated crash after branch push"))
          : Promise.resolve();
      },
    });
    await expect(run(world)).rejects.toThrow("simulated crash");
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.prompts).toHaveLength(1);
    expect(scaffoldCalls).toBe(1);
    expect(world.github.taskIssues()).toHaveLength(3);
    expect(world.github.stateComments(7)).toHaveLength(1);
  });

  it("crash at 7c (creating task 2): rerun reuses task 1 and creates no duplicates", async () => {
    const world = makeWorld({ plans: [fakePlan()] });
    world.github.failAfterSuccesses("createIssue", 1);
    await expect(run(world)).rejects.toThrow("simulated crash");
    expect(world.github.taskIssues()).toHaveLength(1);
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.prompts).toHaveLength(1);
    const tasks = world.github.taskIssues();
    expect(tasks).toHaveLength(3);
    expect(new Set(tasks.map((task) => task.title)).size).toBe(3);
    const subs = await world.github.listSubIssues(7);
    expect(subs).toHaveLength(3);
    expect(world.github.addSubCalls).toBe(3);
  });

  it("crash at 7d (state to building): rerun finishes dispatch without duplicating tasks", async () => {
    const world = makeWorld({ plans: [fakePlan()] });
    world.github.failOnNext("updateComment");
    await expect(run(world)).rejects.toThrow("simulated crash");
    expect(world.github.taskIssues()).toHaveLength(3);
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.prompts).toHaveLength(1);
    expect(world.github.taskIssues()).toHaveLength(3);
    expect(world.github.stateComments(7)).toHaveLength(1);
    expect(parseStateComment(world.github.stateComments(7)[0]?.body ?? "")?.status).toBe(
      "building",
    );
  });

  it("crash at 7e (blueprint label): rerun adds the label and the notify only", async () => {
    const world = makeWorld({ plans: [fakePlan()] });
    world.github.failOnNext("addLabel");
    await expect(run(world)).rejects.toThrow("simulated crash");
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.prompts).toHaveLength(1);
    expect(world.github.taskIssues()).toHaveLength(3);
    const first = world.github.taskIssues()[0];
    expect(first?.labels).toContain("blueprint");
    expect(world.github.notifyComments(7, notifyMarker("brief"))).toHaveLength(1);
  });

  it("crash at 7f (brief notify): rerun posts exactly one notify", async () => {
    const world = makeWorld({ plans: [fakePlan()] });
    world.github.failOnNext("createComment:notify");
    await expect(run(world)).rejects.toThrow("simulated crash");
    expect(world.github.notifyComments(7, notifyMarker("brief"))).toHaveLength(0);
    const result = await run(world);
    expect(result.status).toBe("building");
    expect(world.github.notifyComments(7, notifyMarker("brief"))).toHaveLength(1);
    expect(world.github.taskIssues()).toHaveLength(3);
  });

  it("rerun after a complete run reports already-planned and writes nothing new", async () => {
    const world = makeWorld({ plans: [fakePlan()] });
    await run(world);
    const commentCount = world.github.commentsOf(7).length;
    const result = await run(world);
    expect(result.status).toBe("already-planned");
    expect(world.prompts).toHaveLength(1);
    expect(world.github.commentsOf(7)).toHaveLength(commentCount);
    expect(world.github.taskIssues()).toHaveLength(3);
  });
});

describe("runPlanner push rejected", () => {
  it("stops cleanly with the rejection message and never leaks the token", async () => {
    const world = makeWorld({
      plans: [fakePlan()],
      scaffoldBranch: () =>
        Promise.reject(
          new PushRejectedError(
            `push creating game/rocket-sort was rejected: remote rejected https://x-access-token:${FAKE_TOKEN}@github.com/Park-Hip/fanplay-studio.git (stale check)`,
          ),
        ),
    });
    const result = await run(world);
    expect(result.status).toBe("stopped");
    expect(result.reason).toContain("was rejected");
    const states = world.github.stateComments(7);
    expect(states).toHaveLength(1);
    const state = parseStateComment(states[0]?.body ?? "");
    expect(state?.status).toBe("stopped");
    expect(state?.stopReason).toContain("was rejected");
    expect(world.github.notifyComments(7, notifyMarker("error"))).toHaveLength(1);
    const allBodies = world.github
      .commentsOf(7)
      .map((comment) => comment.body)
      .join("\n");
    expect(allBodies).not.toContain(FAKE_TOKEN);
    expect(world.github.taskIssues()).toHaveLength(0);
    expect(world.github.branches.size).toBe(0);
  });
});

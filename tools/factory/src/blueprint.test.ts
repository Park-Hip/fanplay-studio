import { describe, expect, it } from "vitest";
import {
  runBlueprint,
  type AgentCallResult,
  type BlueprintExecutor,
  type OpenPrOutcome,
  type OpenPrRequest,
  type VerifyOutcome,
} from "./blueprint.ts";

const SLUG = "demo";
const GAME_FILE = `games/${SLUG}/src/game.ts`;

class FakeExecutor implements BlueprintExecutor {
  agentResults: AgentCallResult[] = [
    { exitCode: 0, subtype: "success", usage: { input: 10 }, durationMs: 100, sessionId: "s1" },
  ];
  changedQueue: string[][] = [[GAME_FILE]];
  verifyResults: VerifyOutcome[] = [{ passed: true, summary: "PASS" }];
  verifyQuickResults: VerifyOutcome[] = [];
  assertError: Error | undefined;
  prompts: string[] = [];
  customMaxTurns: number[] = [];
  restored: string[][] = [];
  commits: { paths: string[]; message: string }[] = [];
  pushed: string[] = [];
  prRequests: OpenPrRequest[] = [];

  runAgent(request: {
    prompt: string;
    maxTurns: number;
    timeoutMs: number;
  }): Promise<AgentCallResult> {
    this.prompts.push(request.prompt);
    this.customMaxTurns.push(request.maxTurns);
    return Promise.resolve(this.agentResults.shift() ?? { exitCode: 1, subtype: "error" });
  }

  changedPaths(): Promise<string[]> {
    return Promise.resolve(this.changedQueue.shift() ?? []);
  }

  restorePaths(paths: string[]): Promise<void> {
    this.restored.push(paths);
    return Promise.resolve();
  }

  commit(paths: string[], message: string): Promise<string> {
    this.commits.push({ paths, message });
    return Promise.resolve(`fake-sha-${this.commits.length}`);
  }

  verify(): Promise<VerifyOutcome> {
    return Promise.resolve(
      this.verifyResults.shift() ?? { passed: false, summary: "no scripted verify" },
    );
  }

  verifyQuick(): Promise<VerifyOutcome> {
    return Promise.resolve(
      this.verifyQuickResults.shift() ?? { passed: true, summary: "quick PASS" },
    );
  }

  assertVerified(): Promise<void> {
    return this.assertError ? Promise.reject(this.assertError) : Promise.resolve();
  }

  push(branch: string): Promise<void> {
    this.pushed.push(branch);
    return Promise.resolve();
  }

  openPr(request: OpenPrRequest): Promise<OpenPrOutcome> {
    this.prRequests.push(request);
    return Promise.resolve({ url: "https://example.test/pull/7", number: 7 });
  }
}

function input() {
  return { slug: SLUG, issue: 42, prompt: "Làm tính năng X.", summary: "thêm tính năng X" };
}

describe("runBlueprint", () => {
  it("passes on the first attempt: commit, verify, push and PR in order", async () => {
    const executor = new FakeExecutor();
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("passed");
    expect(result.stage).toBe("done");
    expect(result.sha).toBe("fake-sha-1");
    expect(result.prNumber).toBe(7);
    expect(result.agentCalls).toBe(1);
    expect(result.verifyAttempts).toBe(1);
    expect(result.usages).toEqual([{ input: 10 }]);
    expect(result.totalDurationMs).toBe(100);
    expect(executor.commits).toEqual([
      { paths: [GAME_FILE], message: `[${SLUG}] #42: thêm tính năng X` },
    ]);
    expect(executor.pushed).toEqual([`issue/42-${SLUG}`]);
    expect(executor.prRequests).toEqual([
      {
        slug: SLUG,
        issue: 42,
        branch: `issue/42-${SLUG}`,
        base: `game/${SLUG}`,
        sha: "fake-sha-1",
        summary: "thêm tính năng X",
      },
    ]);
    expect(executor.customMaxTurns).toEqual([100]);
  });

  it("sends one narrow fix call after a failed verify and then passes", async () => {
    const executor = new FakeExecutor();
    executor.agentResults = [
      { exitCode: 0, subtype: "success", usage: { input: 10 }, durationMs: 100 },
      { exitCode: 0, subtype: "success", usage: { input: 20 }, durationMs: 50 },
    ];
    executor.changedQueue = [[GAME_FILE], [GAME_FILE, `games/${SLUG}/src/fix.ts`]];
    executor.verifyResults = [
      {
        passed: false,
        summary: "ok line\nFAIL hud overlaps kite\nother noise\nError: expect hud visible",
      },
      { passed: true, summary: "PASS" },
    ];
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("passed");
    expect(result.agentCalls).toBe(2);
    expect(result.verifyAttempts).toBe(2);
    expect(result.totalDurationMs).toBe(150);
    expect(executor.prompts[1]).toContain("FAIL hud overlaps kite");
    expect(executor.prompts[1]).toContain("Error: expect hud visible");
    expect(executor.prompts[1]).not.toContain("other noise");
    expect(executor.prompts[1]).toContain("Làm tính năng X.");
  });

  it("fails without push or PR when verification fails twice", async () => {
    const executor = new FakeExecutor();
    executor.agentResults = [
      { exitCode: 0, subtype: "success" },
      { exitCode: 0, subtype: "success" },
    ];
    executor.changedQueue = [[GAME_FILE], [GAME_FILE]];
    executor.verifyResults = [
      { passed: false, summary: "FAIL one" },
      { passed: false, summary: "FAIL two" },
    ];
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("failed");
    expect(result.stage).toBe("verify");
    expect(executor.pushed).toEqual([]);
    expect(executor.prRequests).toEqual([]);
    expect(executor.commits).toHaveLength(2);
  });

  it("fails at the verified-build gate on distHash mismatch and never pushes", async () => {
    const executor = new FakeExecutor();
    executor.assertError = new Error(`${SLUG}/dist differs from the verified build`);
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("failed");
    expect(result.stage).toBe("assert-verified");
    expect(result.reason).toContain("dist differs");
    expect(result.sha).toBe("fake-sha-1");
    expect(executor.pushed).toEqual([]);
    expect(executor.prRequests).toEqual([]);
  });

  it("fails when the agent produces no changes", async () => {
    const executor = new FakeExecutor();
    executor.changedQueue = [[]];
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("failed");
    expect(result.stage).toBe("capture");
    expect(result.reason).toContain("no changes");
    expect(executor.commits).toEqual([]);
  });

  it("restores and fails when the agent modifies a protected path", async () => {
    const executor = new FakeExecutor();
    const protectedPath = `games/${SLUG}/e2e/contract.spec.ts`;
    executor.changedQueue = [[GAME_FILE, protectedPath]];
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("failed");
    expect(result.stage).toBe("capture");
    expect(result.violations).toEqual([protectedPath]);
    expect(executor.restored).toEqual([[protectedPath]]);
    expect(executor.commits).toEqual([]);
    expect(executor.prRequests).toEqual([]);
  });

  it("fails without committing when the agent changes files outside the game", async () => {
    const executor = new FakeExecutor();
    executor.changedQueue = [["README.md", GAME_FILE]];
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("failed");
    expect(result.violations).toEqual(["README.md"]);
    expect(executor.commits).toEqual([]);
  });

  it("treats a max-turns exit as a failed agent call and records the patch paths", async () => {
    const executor = new FakeExecutor();
    executor.agentResults = [{ exitCode: 8, subtype: "max_turns", durationMs: 900 }];
    executor.changedQueue = [[GAME_FILE]];
    const result = await runBlueprint(executor, input());
    expect(result.status).toBe("failed");
    expect(result.stage).toBe("agent");
    expect(result.reason).toContain("max_turns");
    expect(result.changedPaths).toEqual([GAME_FILE]);
    expect(executor.commits).toEqual([]);
  });

  it("rejects invalid input before touching the executor", async () => {
    const executor = new FakeExecutor();
    await expect(runBlueprint(executor, { ...input(), issue: 0 })).rejects.toThrow(
      /positive integer/,
    );
    await expect(runBlueprint(executor, { ...input(), prompt: " " })).rejects.toThrow(/prompt/);
    expect(executor.prompts).toEqual([]);
  });

  it("build phase pushes a checkpoint and stops before the full verify and PR", async () => {
    const executor = new FakeExecutor();
    const result = await runBlueprint(executor, { ...input(), phase: "build" });
    expect(result.status).toBe("passed");
    expect(result.stage).toBe("build-done");
    expect(executor.pushed).toEqual([`issue/42-${SLUG}`]);
    expect(executor.prRequests).toEqual([]);
    expect(result.verifyAttempts).toBe(1);
  });

  it("verify phase runs only the full verify and the verified-build gate", async () => {
    const executor = new FakeExecutor();
    const result = await runBlueprint(executor, {
      slug: SLUG,
      issue: 42,
      prompt: "",
      summary: "",
      phase: "verify",
      sha: "abc123",
    });
    expect(result.status).toBe("passed");
    expect(result.sha).toBe("abc123");
    expect(executor.prompts).toEqual([]);
    expect(executor.pushed).toEqual([]);
    expect(executor.prRequests).toEqual([]);
  });

  it("open-pr phase asserts the verified build and opens the PR without the agent", async () => {
    const executor = new FakeExecutor();
    const result = await runBlueprint(executor, {
      ...input(),
      phase: "open-pr",
      sha: "abc123",
    });
    expect(result.status).toBe("passed");
    expect(executor.prompts).toEqual([]);
    expect(executor.prRequests).toEqual([
      {
        slug: SLUG,
        issue: 42,
        branch: `issue/42-${SLUG}`,
        base: `game/${SLUG}`,
        sha: "abc123",
        summary: "thêm tính năng X",
      },
    ]);
  });
});

import { describe, expect, it } from "vitest";
import type { AgentCallResult, OpenPrOutcome, OpenPrRequest } from "./blueprint.ts";
import {
  parseCritique,
  runIdea,
  type IdeaRunExecutor,
  type IdeaVerifyOutcome,
} from "./idea-run.ts";
import type { AgentRole } from "./idea-run-types.ts";

const SLUG = "flower-flip";
const GAME = `games/${SLUG}`;
const OK: AgentCallResult = { exitCode: 0, subtype: "success", durationMs: 60_000 };

interface Step {
  result?: AgentCallResult;
  changes?: string[];
  plan?: unknown;
  brief?: string;
  critique?: unknown;
}

const PASS = {
  verdict: "pass",
  summary: "Game khớp BRIEF.",
  scores: { brief: 0.9, mechanics: 0.9, layout: 0.8, text: 1 },
  findings: [],
};

function fix(...owners: ("planner" | "builder")[]): unknown {
  return {
    ...PASS,
    verdict: "fix",
    summary: "Cần sửa.",
    findings: owners.map((owner, i) => ({
      owner,
      problem: `lỗi ${owner} ${i}`,
      evidence: "phone-portrait.png",
    })),
  };
}

/** Scripted world: each agent call pops its role's next step and applies the files it changes. */
class FakeExecutor implements IdeaRunExecutor {
  steps: Record<AgentRole, Step[]> = {
    planner: [
      {
        plan: { status: "ok", slug: SLUG, title: "Flower Flip", summary: "Vườn hoa lật ô" },
        brief: "# BRIEF",
      },
    ],
    builder: [{ changes: [`${GAME}/src/game.ts`] }],
    critic: [{ critique: PASS }],
  };
  verifyResults: boolean[] = [true];
  taken: string[] = ["paper-kite"];
  publishError: Error | undefined;
  preflightProblems: string[] = [];
  calls: { role: AgentRole; prompt: string }[] = [];
  pending: string[] = [];
  plan: unknown;
  brief: string | undefined;
  critique: unknown;
  commits: string[][] = [];
  restored: string[][] = [];
  scaffolded: string[] = [];
  branches: string[] = [];
  baseBranches: { base: string; sha: string }[] = [];
  pushed: string[] = [];
  prs: OpenPrRequest[] = [];

  preflight() {
    return Promise.resolve(this.preflightProblems);
  }
  runAgent(role: AgentRole, request: { prompt: string }): Promise<AgentCallResult> {
    this.calls.push({ role, prompt: request.prompt });
    const step = this.steps[role].shift() ?? {};
    this.pending.push(...(step.changes ?? []));
    if (step.plan !== undefined) this.plan = step.plan;
    if (step.brief !== undefined) this.brief = step.brief;
    if (step.critique !== undefined) this.critique = step.critique;
    return Promise.resolve(step.result ?? OK);
  }
  takenSlugs() {
    return Promise.resolve(this.taken);
  }
  readPlan() {
    return Promise.resolve(this.plan);
  }
  readBrief() {
    return Promise.resolve(this.brief);
  }
  readCritique() {
    return Promise.resolve(this.critique);
  }
  clearCritique() {
    this.critique = undefined;
    return Promise.resolve();
  }
  startBranch(branch: string) {
    this.branches.push(branch);
    return Promise.resolve();
  }
  scaffold(slug: string) {
    this.scaffolded.push(slug);
    this.pending.push(`${GAME}/BRIEF.md`, `${GAME}/package.json`, "pnpm-lock.yaml");
    return Promise.resolve();
  }
  changedPaths() {
    return Promise.resolve([...this.pending]);
  }
  restorePaths(paths: string[]) {
    this.restored.push(paths);
    this.pending = this.pending.filter((p) => !paths.includes(p));
    return Promise.resolve();
  }
  commit(paths: string[]) {
    this.commits.push(paths);
    this.pending = [];
    return Promise.resolve(`sha-${this.commits.length}`);
  }
  verify(): Promise<IdeaVerifyOutcome> {
    const passed = this.verifyResults.shift() ?? true;
    return Promise.resolve({
      passed,
      summary: passed ? "PASS" : "FAIL gameplay.spec.ts: expected 3 got 2",
      evidence: [`/repo/${GAME}/test-results/phone-portrait.png`],
    });
  }
  assertVerified() {
    return Promise.resolve();
  }
  createBaseBranch(base: string, sha: string) {
    this.baseBranches.push({ base, sha });
    return Promise.resolve();
  }
  push(branch: string) {
    this.pushed.push(branch);
    return Promise.resolve();
  }
  openPr(request: OpenPrRequest): Promise<OpenPrOutcome> {
    this.prs.push(request);
    return Promise.resolve({ url: "https://github.com/o/r/pull/200", number: 200 });
  }
  publishPlaytest(slug: string) {
    if (this.publishError) return Promise.reject(this.publishError);
    return Promise.resolve(`https://o.github.io/r/${slug}/`);
  }
}

const INPUT = {
  issue: 121,
  idea: "Vườn hoa lật ô: chạm để lật hoa.",
  runDir: "/tmp/run",
  prompts: { planner: "PLANNER", builder: "BUILDER", critic: "CRITIC" },
};

const roles = (fake: FakeExecutor) => fake.calls.map((c) => c.role);

describe("runIdea", () => {
  it("delivers a PR and a playtest link when the first round passes", async () => {
    const fake = new FakeExecutor();
    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({
      status: "passed",
      stage: "done",
      slug: SLUG,
      prUrl: "https://github.com/o/r/pull/200",
      playtestUrl: `https://o.github.io/r/${SLUG}/`,
      repairRounds: 0,
      verifyAttempts: 1,
    });
    expect(roles(fake)).toEqual(["planner", "builder", "critic"]);
    expect(fake.branches).toEqual([`issue/121-${SLUG}`]);
    expect(fake.baseBranches).toEqual([{ base: `game/${SLUG}`, sha: "sha-1" }]);
    expect(fake.prs[0]).toMatchObject({
      branch: `issue/121-${SLUG}`,
      base: `game/${SLUG}`,
      summary: "Vườn hoa lật ô",
    });
    expect(fake.calls[0]?.prompt).toContain("paper-kite");
    expect(fake.calls[0]?.prompt).toContain("<idea>");
  });

  it("sends a failed verification back to the Builder with the failing lines", async () => {
    const fake = new FakeExecutor();
    fake.verifyResults = [false, true];
    fake.steps.builder.push({ changes: [`${GAME}/src/game.ts`] });

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "passed", repairRounds: 1, verifyAttempts: 2 });
    expect(roles(fake)).toEqual(["planner", "builder", "builder", "critic"]);
    expect(fake.calls[2]?.prompt).toContain("expected 3 got 2");
  });

  it("asks the Planner to fix the BRIEF before the Builder when a finding is the Planner's", async () => {
    const fake = new FakeExecutor();
    fake.steps.critic = [{ critique: fix("planner", "builder") }, { critique: PASS }];
    fake.steps.planner.push({ changes: [`${GAME}/BRIEF.md`] });
    fake.steps.builder.push({ changes: [`${GAME}/src/game.ts`] });

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "passed", repairRounds: 1 });
    expect(roles(fake)).toEqual(["planner", "builder", "critic", "planner", "builder", "critic"]);
    expect(fake.calls[3]?.prompt).toContain("lỗi planner 0");
    expect(fake.calls[4]?.prompt).toContain("lỗi builder 1");
  });

  it("only reruns the Builder when every finding is the Builder's", async () => {
    const fake = new FakeExecutor();
    fake.steps.critic = [{ critique: fix("builder") }, { critique: PASS }];
    fake.steps.builder.push({ changes: [`${GAME}/src/game.ts`] });

    await runIdea(fake, INPUT);

    expect(roles(fake)).toEqual(["planner", "builder", "critic", "builder", "critic"]);
  });

  it("stops with the open findings after the last repair round", async () => {
    const fake = new FakeExecutor();
    fake.steps.critic = [1, 2, 3].map(() => ({ critique: fix("builder") }));
    fake.steps.builder.push({ changes: [`${GAME}/src/a.ts`] }, { changes: [`${GAME}/src/b.ts`] });

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({
      status: "failed",
      stage: "critique",
      owner: "builder",
      repairRounds: 2,
    });
    expect(result.openFindings).toHaveLength(1);
    expect(fake.prs).toHaveLength(0);
  });

  it("stops before any agent call when the preflight finds a broken credential", async () => {
    const fake = new FakeExecutor();
    fake.preflightProblems = ["Reviewer token: REVIEWER_GH_TOKEN lacks the public_repo scope"];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "preflight", owner: "infra" });
    expect(result.reason).toContain("public_repo");
    expect(fake.calls).toEqual([]);
    expect(fake.branches).toEqual([]);
  });

  it("stops as an infrastructure failure when an agent call times out", async () => {
    const fake = new FakeExecutor();
    fake.steps.builder = [{ result: { exitCode: 1, subtype: "timeout" } }];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "build", owner: "infra" });
    expect(result.reason).toContain("timeout");
  });

  it("stops when the Critic returns a malformed critique", async () => {
    const fake = new FakeExecutor();
    fake.steps.critic = [{ critique: { verdict: "fix", summary: "x", scores: {}, findings: [] } }];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "critique", owner: "critic" });
  });

  it("restores and refuses Builder edits outside its game or to locked test files", async () => {
    const fake = new FakeExecutor();
    fake.steps.builder = [{ changes: [`${GAME}/e2e/contract.spec.ts`, "packages/kit/index.ts"] }];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "build", owner: "builder" });
    expect(fake.restored).toEqual([[`${GAME}/e2e/contract.spec.ts`, "packages/kit/index.ts"]]);
  });

  it("refuses a Critic that edits the repo", async () => {
    const fake = new FakeExecutor();
    fake.steps.critic = [{ critique: PASS, changes: [`${GAME}/src/game.ts`] }];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "critique", owner: "critic" });
  });

  it("ends out of scope without building anything", async () => {
    const fake = new FakeExecutor();
    fake.steps.planner = [
      { plan: { status: "out-of-scope", reason: "Game đua xe thời gian thực." } },
    ];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "out-of-scope", reason: "Game đua xe thời gian thực." });
    expect(fake.scaffolded).toEqual([]);
  });

  it("refuses a slug that is already taken", async () => {
    const fake = new FakeExecutor();
    fake.taken = [SLUG];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "plan", owner: "planner" });
    expect(fake.scaffolded).toEqual([]);
  });

  it("refuses a plan without a BRIEF", async () => {
    const fake = new FakeExecutor();
    fake.steps.planner = [{ plan: { status: "ok", slug: SLUG, title: "T", summary: "S" } }];

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({ status: "failed", stage: "plan", owner: "planner" });
  });

  it("keeps the PR link when publishing the playtest fails", async () => {
    const fake = new FakeExecutor();
    fake.publishError = new Error("git push gh-pages rejected");

    const result = await runIdea(fake, INPUT);

    expect(result).toMatchObject({
      status: "failed",
      stage: "publish",
      owner: "infra",
      prUrl: "https://github.com/o/r/pull/200",
    });
  });
});

describe("parseCritique", () => {
  it("accepts a pass with minor findings and rejects an unknown owner", () => {
    expect(
      parseCritique({ ...PASS, findings: [{ owner: "builder", problem: "p", evidence: "e" }] }),
    ).toMatchObject({ verdict: "pass" });
    expect(
      parseCritique({ ...PASS, findings: [{ owner: "critic", problem: "p", evidence: "e" }] }),
    ).toBeUndefined();
    expect(parseCritique({ ...PASS, scores: { ...PASS.scores, layout: 2 } })).toBeUndefined();
  });
});

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { AgentCall, AgentRun } from "./agents.ts";
import { parseConfig, type PipelineConfig } from "./config.ts";
import { issue, type Issue } from "./issues.ts";
import { runPipeline, type Runtime } from "./pipeline.ts";
import { GDD_SECTIONS } from "./spec.ts";
import type { VerifyReport } from "./verify.ts";

const config: PipelineConfig = parseConfig({
  agents: {
    "design-agent": {
      runtime: "opencode",
      model: "test/model",
      timeoutMinutes: 1,
      maxTurns: undefined,
    },
    "implement-agent": {
      runtime: "opencode",
      model: "test/model",
      timeoutMinutes: 1,
      maxTurns: undefined,
    },
    "critic-agent": {
      runtime: "opencode",
      model: "test/model",
      timeoutMinutes: 1,
      maxTurns: undefined,
    },
  },
  pipeline: { maxRepairRounds: 2, designRetries: 1, verifyTimeoutMinutes: 1 },
  spec: { minLevels: 3, minObjectives: 3 },
  critic: { minScore: 3 },
});

const GDD = `# Lamp\n\n${Array.from({ length: GDD_SECTIONS }, (_, i) => `## ${String(i + 1)}. Part\n\nText.\n`).join("\n")}`;
const SPEC = {
  schemaVersion: 1,
  title: { en: "Lamp Turn", vi: "Chuyển Đèn" },
  summary: "s",
  levels: [1, 2, 3].map((id) => ({ id, solution: [{ cell: id }] })),
  objectives: [
    { id: "AC1", action: "a", expected: "b", verify: "test" },
    { id: "AC2", action: "a", expected: "b", verify: "playthrough" },
    {
      id: "AC3",
      action: "Mở màn chính",
      expected: "Tài nguyên bắt buộc pipe-source hiện trên màn hình chính",
      verify: "visual",
    },
  ],
};
const VISUAL_PLAN = {
  schemaVersion: 1,
  sample: {
    id: "main-level",
    path: "art/reference/main.png",
    width: 1024,
    height: 768,
    prompt: "Flat 2D top-down puzzle board: pipes on the left, a sprout on the right.",
  },
  assets: [
    {
      id: "pipe-source",
      role: "pipe source the player rotates",
      appearsIn: "main level, left third of the board",
      required: true,
      referenceRegion: { x: 0.05, y: 0.3, width: 0.2, height: 0.4 },
    },
  ],
};
const SHOT = ".playtest/verify/r/evidence/square--won.png";
const SCORES = { clarity: 4, rules_match_design: 4, layout: 4, feedback: 4, polish: 4 };

type Step = (call: AgentCall) => unknown;

/** Writes a design (and a visual plan unless `plan` is undefined) like the design agent. */
const designWriting =
  (plan: unknown): Step =>
  (call) => {
    writeFileSync(path.join(call.gameDir, "GAME_DESIGN.md"), GDD);
    mkdirSync(path.join(call.gameDir, "design"), { recursive: true });
    writeFileSync(path.join(call.gameDir, "design", "spec.json"), JSON.stringify(SPEC));
    if (plan !== undefined) {
      const visualPlanPath =
        call.fields.VISUAL_PLAN_PATH ?? path.join(call.gameDir, "design", "visual-plan.json");
      writeFileSync(visualPlanPath, JSON.stringify(plan));
    }
    return { status: "done", summary: "designed", issues: [] };
  };
const designDone: Step = designWriting(VISUAL_PLAN);
const done =
  (summary = "ok", issues: unknown[] = []): Step =>
  () => ({ status: "done", summary, issues });
const critic =
  (extra: Record<string, unknown> = {}): Step =>
  (call) => ({
    build_digest: call.fields.BUILD_DIGEST,
    verdict: "ready",
    scores: SCORES,
    summary: "Fine.",
    objectives: [{ id: "AC3", verdict: "passed", evidence: [SHOT] }],
    issues: [],
    ...extra,
  });

function verifyReport(n: number, issues: Issue[]): VerifyReport {
  return {
    runId: `run-${String(n)}`,
    startedAt: "",
    finishedAt: "",
    identity: { sourceHash: "s", distHash: "d", buildDigest: `digest-${String(n)}` },
    verdict: issues.length === 0 ? "pass" : "fail",
    steps: [],
    tests: { passed: 10, failed: issues.length, skipped: 0 },
    failures: [],
    objectives: [
      { id: "AC1", verify: "test", status: "passed", detail: "" },
      { id: "AC2", verify: "playthrough", status: "passed", detail: "" },
      { id: "AC3", verify: "visual", status: "unverified", detail: "awaiting the critic" },
    ],
    evidence: [{ path: SHOT, project: "square", test: "t", name: "won", sha256: "x" }],
    issues,
  };
}

function fakeRuntime(script: Record<string, Step[]>, verifies: Issue[][]) {
  const calls: {
    name: string;
    mode: string | undefined;
    issues: string | undefined;
    visualPlanPath: string | undefined;
  }[] = [];
  let verifyCount = 0;
  const runtime: Runtime = {
    takenSlugs: () => Promise.resolve(new Set(["lamp-turn"])),
    scaffold: async (slug, idea) => {
      const dir = path.join(await mkdtemp(path.join(tmpdir(), "fanplay-run-")), slug);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, "index.html"), "<title>x</title>");
      writeFileSync(path.join(dir, "PROMPT.md"), idea);
      return dir;
    },
    install: () => Promise.resolve(),
    runAgent: (call): Promise<AgentRun> => {
      calls.push({
        name: call.name,
        mode: call.fields.MODE,
        issues: call.fields.ISSUES ?? call.fields.PREVIOUS_ISSUES,
        visualPlanPath: call.fields.VISUAL_PLAN_PATH,
      });
      const step = script[call.name]?.shift();
      if (!step) throw new Error(`unexpected ${call.name}`);
      return Promise.resolve({
        name: call.name,
        returned: step(call),
        problem: undefined,
        durationMs: 1,
        costUsd: 0.5,
        ownership: { changed: [], reverted: [] },
      });
    },
    verify: () => {
      verifyCount += 1;
      return Promise.resolve(verifyReport(verifyCount, verifies[verifyCount - 1] ?? []));
    },
  };
  return { runtime, calls };
}

const run = (runtime: Runtime) =>
  runPipeline({ idea: "# Lamp Turn\n\nRotate tiles.", config, runtime, log: () => undefined });

describe("runPipeline", () => {
  it("passes when verify and the critic approve the first build", async () => {
    const { runtime, calls } = fakeRuntime(
      { "design-agent": [designDone], "implement-agent": [done()], "critic-agent": [critic()] },
      [[]],
    );
    const result = await run(runtime);
    expect(result).toMatchObject({
      verdict: "PASS",
      slug: "lamp-turn-2",
      rounds: 0,
      title: SPEC.title,
      openIssues: [],
    });
    expect(result.objectives.map((o) => [o.id, o.status])).toEqual([
      ["AC1", "passed"],
      ["AC2", "passed"],
      ["AC3", "passed"],
    ]);
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "implement-agent:create",
      "critic-agent:",
    ]);
    expect(calls[0]?.visualPlanPath).toContain(path.join("design", "visual-plan.json"));
    expect(readFileSync(path.join(result.gameDir, "index.html"), "utf8")).toBe(
      "<title>Lamp Turn</title>",
    );
    expect(
      JSON.parse(readFileSync(path.join(result.gameDir, ".playtest", "state.json"), "utf8")),
    ).toMatchObject({ status: "PASS", phase: "done" });
  });

  it("routes verify failures to implement and critic design issues to design, then re-verifies", async () => {
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, done("level 2 rebalanced")],
        "implement-agent": [done(), done(), done()],
        "critic-agent": [
          critic({
            verdict: "not_ready",
            issues: [{ severity: "blocking", owner: "design", message: "Level 2 cannot be lost" }],
          }),
          critic(),
        ],
      },
      [[issue("verify:e2e", "implement", "[AC1] taps failed")], [], []],
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 2 });
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "implement-agent:create",
      "implement-agent:fix",
      "critic-agent:",
      "design-agent:revise",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    expect(calls[2]?.issues).toContain("[AC1] taps failed");
    expect(calls[4]?.issues).toContain("Level 2 cannot be lost");
    expect(calls[6]?.issues).toContain("Level 2 cannot be lost");
  });

  it("fails with the open issues once the repair rounds run out", async () => {
    const failing = [issue("verify:lint", "implement", "lint failed")];
    const { runtime } = fakeRuntime(
      { "design-agent": [designDone], "implement-agent": [done(), done(), done()] },
      [failing, failing, failing],
    );
    const result = await run(runtime);
    expect(result).toMatchObject({
      verdict: "FAIL",
      rounds: 2,
      reason: "1 blocking issue(s) left after 2 repair round(s)",
    });
    expect(result.openIssues.map((i) => i.message)).toEqual(["lint failed"]);
  });

  it("stops as BLOCKED on an infrastructure problem instead of spending a repair round", async () => {
    const { runtime, calls } = fakeRuntime(
      { "design-agent": [designDone], "implement-agent": [done()] },
      [[issue("verify:e2e", "infra", "Executable doesn't exist")]],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toMatch(/^infrastructure problem/);
    expect(calls).toHaveLength(2);
  });

  it("retries a design the gate rejects, then blocks when it still fails", async () => {
    const empty: Step = () => ({ status: "done", summary: "half", issues: [] });
    const retried = fakeRuntime(
      {
        "design-agent": [empty, designDone],
        "implement-agent": [done()],
        "critic-agent": [critic()],
      },
      [[]],
    );
    expect((await run(retried.runtime)).verdict).toBe("PASS");
    expect(retried.calls[1]).toMatchObject({ name: "design-agent", mode: "revise" });
    expect(retried.calls[1]?.issues).toContain("GAME_DESIGN.md is missing");

    const stuck = fakeRuntime({ "design-agent": [empty, empty] }, []);
    const result = await run(stuck.runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toMatch(/^the design gate still fails/);
  });

  it("retries design when the visual plan is missing, then passes on the revised plan", async () => {
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designWriting(undefined), designDone],
        "implement-agent": [done()],
        "critic-agent": [critic()],
      },
      [[]],
    );
    expect((await run(runtime)).verdict).toBe("PASS");
    expect(calls[0]?.visualPlanPath).toContain(path.join("design", "visual-plan.json"));
    expect(calls[1]).toMatchObject({ name: "design-agent", mode: "revise" });
    expect(calls[1]?.issues).toContain("design/visual-plan.json is missing");
  });

  it("blocks when the visual plan stays invalid after the design retries", async () => {
    const duplicatePlan = structuredClone(VISUAL_PLAN);
    const asset = duplicatePlan.assets[0];
    if (!asset) throw new Error("fixture asset list is empty");
    duplicatePlan.assets.push(structuredClone(asset));
    const { runtime, calls } = fakeRuntime(
      { "design-agent": [designWriting(duplicatePlan), designWriting(duplicatePlan)] },
      [],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("design/visual-plan.json");
    expect(result.reason).toContain("assets[1].id pipe-source is duplicated");
    expect(calls[1]).toMatchObject({ name: "design-agent", mode: "revise" });
    expect(calls[1]?.issues).toContain("pipe-source is duplicated");
  });

  it("blocks when the design agent declares the idea out of scope", async () => {
    const { runtime } = fakeRuntime(
      {
        "design-agent": [
          () => ({
            status: "blocked",
            summary: "real-time multiplayer is out of scope",
            issues: [],
          }),
        ],
      },
      [],
    );
    expect(await run(runtime)).toMatchObject({
      verdict: "BLOCKED",
      reason: "design-agent blocked: real-time multiplayer is out of scope",
    });
  });
});

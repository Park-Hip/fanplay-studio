import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { AgentCall, AgentRun } from "./agents.ts";
import { parseConfig, type PipelineConfig } from "./config.ts";
import type { ImageGenerationClient } from "./image-cloudflare.ts";
import { issue, type Issue } from "./issues.ts";
import { runPipeline, type Runtime } from "./pipeline.ts";
import { generateProductionAssets, generateProductionSample } from "./production-assets.ts";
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
  pipeline: {
    maxRepairRounds: 2,
    designRetries: 1,
    verifyTimeoutMinutes: 1,
    assetOutputWidth: 512,
    assetOutputHeight: 512,
  },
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
const cropRefined: Step = (call) => {
  const samplePath = call.fields.SAMPLE_PATH;
  if (!samplePath || !existsSync(samplePath)) throw new Error("sample PNG is missing");
  const planPath =
    call.fields.VISUAL_PLAN_PATH ?? path.join(call.gameDir, "design", "visual-plan.json");
  const plan = JSON.parse(readFileSync(planPath, "utf8")) as {
    assets: { referenceRegion: unknown }[];
  };
  const asset = plan.assets[0];
  if (!asset) throw new Error("fixture plan has no asset");
  asset.referenceRegion = { x: 0.06, y: 0.31, width: 0.21, height: 0.41 };
  writeFileSync(planPath, JSON.stringify(plan));
  return { status: "done", summary: "crop regions refined from the sample", issues: [] };
};
const cropRefineChangingRole: Step = (call) => {
  const planPath =
    call.fields.VISUAL_PLAN_PATH ?? path.join(call.gameDir, "design", "visual-plan.json");
  const plan = JSON.parse(readFileSync(planPath, "utf8")) as {
    assets: { role: string }[];
  };
  const asset = plan.assets[0];
  if (!asset) throw new Error("fixture plan has no asset");
  asset.role = "a role changed during crop refinement";
  writeFileSync(planPath, JSON.stringify(plan));
  return { status: "done", summary: "changed a frozen role", issues: [] };
};

async function solidPng(width: number, height: number): Promise<Buffer> {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      pixels[offset] = x % 256;
      pixels[offset + 1] = y % 256;
      pixels[offset + 2] = (x + y) % 256;
      pixels[offset + 3] = 255;
    }
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
}

function fakeImageClient(failOnCall = 0): ImageGenerationClient & { calls: number } {
  const client = {
    calls: 0,
    generate: async (request: {
      width: number;
      height: number;
    }): Promise<{ png: Buffer; width: number; height: number; requestId: string }> => {
      client.calls += 1;
      if (client.calls === failOnCall) throw new Error("simulated provider outage");
      return {
        png: await solidPng(request.width, request.height),
        width: request.width,
        height: request.height,
        requestId: `fake-image-${String(client.calls)}`,
      };
    },
  };
  return client;
}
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

function fakeRuntime(
  script: Record<string, Step[]>,
  verifies: Issue[][],
  production?: {
    generateSample?: Runtime["generateSample"];
    generateAssets?: Runtime["generateAssets"];
  },
) {
  const calls: {
    name: string;
    mode: string | undefined;
    issues: string | undefined;
    visualPlanPath: string | undefined;
    samplePath: string | undefined;
    visualManifestPath: string | undefined;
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
    generateSample:
      production?.generateSample ??
      ((dir, plan) => generateProductionSample(dir, plan, fakeImageClient())),
    generateAssets:
      production?.generateAssets ??
      ((dir, plan, sample, output) =>
        generateProductionAssets(dir, plan, sample, fakeImageClient(), output)),
    runAgent: (call): Promise<AgentRun> => {
      calls.push({
        name: call.name,
        mode: call.fields.MODE,
        issues: call.fields.ISSUES ?? call.fields.PREVIOUS_ISSUES,
        visualPlanPath: call.fields.VISUAL_PLAN_PATH,
        samplePath: call.fields.SAMPLE_PATH,
        visualManifestPath: call.fields.VISUAL_MANIFEST_PATH,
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
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done()],
        "critic-agent": [critic()],
      },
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
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
    ]);
    expect(calls[0]?.visualPlanPath).toContain(path.join("design", "visual-plan.json"));
    expect(calls[1]?.samplePath).toContain(path.join("art", "reference", "main.png"));
    expect(calls[2]?.visualManifestPath).toContain(
      path.join("public", "generated", "manifest.json"),
    );
    const manifest = JSON.parse(
      readFileSync(path.join(result.gameDir, "public/generated/manifest.json"), "utf8"),
    ) as { assets: { id: string; path: string }[] };
    expect(manifest.assets).toEqual([
      expect.objectContaining({ id: "pipe-source", path: "public/generated/pipe-source.png" }),
    ]);
    expect(existsSync(path.join(result.gameDir, "public/generated/pipe-source.png"))).toBe(true);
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
        "design-agent": [designDone, cropRefined, done("level 2 rebalanced")],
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
      "design-agent:crop-refine",
      "implement-agent:create",
      "implement-agent:fix",
      "critic-agent:",
      "design-agent:revise",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    expect(calls[3]?.issues).toContain("[AC1] taps failed");
    expect(calls[5]?.issues).toContain("Level 2 cannot be lost");
    expect(calls[7]?.issues).toContain("Level 2 cannot be lost");
  });

  it("fails with the open issues once the repair rounds run out", async () => {
    const failing = [issue("verify:lint", "implement", "lint failed")];
    const { runtime } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done(), done(), done()],
      },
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
      { "design-agent": [designDone, cropRefined], "implement-agent": [done()] },
      [[issue("verify:e2e", "infra", "Executable doesn't exist")]],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toMatch(/^infrastructure problem/);
    expect(calls).toHaveLength(3);
  });

  it("retries a design the gate rejects, then blocks when it still fails", async () => {
    const empty: Step = () => ({ status: "done", summary: "half", issues: [] });
    const retried = fakeRuntime(
      {
        "design-agent": [empty, designDone, cropRefined],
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
        "design-agent": [designWriting(undefined), designDone, cropRefined],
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

  it("stops at the assets phase when sample generation fails and writes no manifest", async () => {
    const { runtime, calls } = fakeRuntime({ "design-agent": [designDone] }, [], {
      generateSample: () => Promise.reject(new Error("simulated provider outage")),
    });
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("production assets blocked");
    expect(result.reason).toContain("sample generation failed for main-level");
    expect(result.reason).toContain("simulated provider outage");
    expect(calls.map((c) => c.name)).toEqual(["design-agent"]);
    expect(existsSync(path.join(result.gameDir, "public/generated/manifest.json"))).toBe(false);
    const audit = readFileSync(path.join(result.gameDir, ".playtest/audit.jsonl"), "utf8")
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line) as { event?: string; stopPhase?: string });
    expect(audit).toContainEqual(
      expect.objectContaining({ event: "stopped", stopPhase: "assets" }),
    );
  });

  it("stops when asset generation fails and publishes no partial manifest or runtime PNG", async () => {
    const client = fakeImageClient(2);
    const { runtime, calls } = fakeRuntime({ "design-agent": [designDone, cropRefined] }, [], {
      generateSample: (dir, plan) => generateProductionSample(dir, plan, client),
      generateAssets: (dir, plan, sample, output) =>
        generateProductionAssets(dir, plan, sample, client, output),
    });
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("production assets blocked");
    expect(result.reason).toContain("asset generation failed for pipe-source");
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
    ]);
    expect(existsSync(path.join(result.gameDir, "art/reference/main.png"))).toBe(true);
    expect(existsSync(path.join(result.gameDir, "public/generated/manifest.json"))).toBe(false);
    expect(existsSync(path.join(result.gameDir, "public/generated/pipe-source.png"))).toBe(false);
    expect(existsSync(path.join(result.gameDir, "art/crops/pipe-source.png"))).toBe(false);
  });

  it("retries crop refinement after a frozen field changes, restoring the plan first", async () => {
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefineChangingRole, cropRefined],
        "implement-agent": [done()],
        "critic-agent": [critic()],
      },
      [[]],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("PASS");
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
    ]);
    expect(calls[2]?.issues).toContain("assets[0].role (pipe-source) is frozen");
    const plan = JSON.parse(
      readFileSync(path.join(result.gameDir, "design/visual-plan.json"), "utf8"),
    ) as { assets: { role: string }[] };
    expect(plan.assets[0]?.role).toBe("pipe source the player rotates");
  });

  it("blocks at crop refinement when frozen fields stay changed after the retries", async () => {
    const { runtime, calls } = fakeRuntime(
      { "design-agent": [designDone, cropRefineChangingRole, cropRefineChangingRole] },
      [],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("production assets blocked");
    expect(result.reason).toContain("crop refinement still fails after 2 attempt(s)");
    expect(result.reason).toContain("assets[0].role (pipe-source) is frozen");
    expect(calls.map((c) => c.name)).toEqual(["design-agent", "design-agent", "design-agent"]);
    expect(existsSync(path.join(result.gameDir, "public/generated/manifest.json"))).toBe(false);
    const plan = JSON.parse(
      readFileSync(path.join(result.gameDir, "design/visual-plan.json"), "utf8"),
    ) as unknown;
    expect(plan).toEqual(VISUAL_PLAN);
  });
});

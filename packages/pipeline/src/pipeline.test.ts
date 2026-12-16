import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import type { AgentCall, AgentRun } from "./agents.ts";
import { parseConfig, type PipelineConfig } from "./config.ts";
import { buildIdentity, sha256, type BuildIdentity } from "./hash.ts";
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
async function seededPng(width: number, height: number, seed: number): Promise<Buffer> {
  const pixels = Buffer.alloc(width * height * 4);
  for (let index = 0; index < pixels.length; index += 4) {
    pixels[index] = (index / 4 + seed * 37) % 256;
    pixels[index + 1] = (index / 2 + seed * 91) % 256;
    pixels[index + 2] = (index / 3 + seed * 53) % 256;
    pixels[index + 3] = 255;
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .png()
    .toBuffer();
}

function countingClient(): ImageGenerationClient & { calls: number } {
  const client = {
    calls: 0,
    generate: async (request: {
      width: number;
      height: number;
    }): Promise<{ png: Buffer; width: number; height: number; requestId: string }> => {
      client.calls += 1;
      return {
        png: await seededPng(request.width, request.height, client.calls),
        width: request.width,
        height: request.height,
        requestId: `counting-${String(client.calls)}`,
      };
    },
  };
  return client;
}

function sharedProduction(client: ImageGenerationClient & { calls: number }): {
  generateSample: Runtime["generateSample"];
  generateAssets: Runtime["generateAssets"];
} {
  return {
    generateSample: (dir, plan) => generateProductionSample(dir, plan, client),
    generateAssets: (dir, plan, sample, output, options) =>
      generateProductionAssets(dir, plan, sample, client, output, options),
  };
}

const regionRevised: Step = (call) => {
  const planPath =
    call.fields.VISUAL_PLAN_PATH ?? path.join(call.gameDir, "design", "visual-plan.json");
  const plan = JSON.parse(readFileSync(planPath, "utf8")) as {
    assets: { referenceRegion: unknown }[];
  };
  const asset = plan.assets[0];
  if (!asset) throw new Error("fixture plan has no asset");
  asset.referenceRegion = { x: 0.11, y: 0.32, width: 0.22, height: 0.42 };
  writeFileSync(planPath, JSON.stringify(plan));
  return { status: "done", summary: "reference region moved", issues: [] };
};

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

function verifyReport(n: number, issues: Issue[], identity?: BuildIdentity): VerifyReport {
  return {
    runId: `run-${String(n)}`,
    startedAt: "",
    finishedAt: "",
    identity: identity ?? {
      sourceHash: "s",
      distHash: "d",
      buildDigest: `digest-${String(n)}`,
    },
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

const VISUAL_PROJECTS = ["phone-portrait", "desktop-landscape", "square"] as const;
const MANIFEST_TEST = "loads every manifest PNG asset in the browser and displays it";

function visualReport(
  n: number,
  issues: Issue[],
  identity: BuildIdentity,
  dir: string,
): VerifyReport {
  const runId = `run-${String(n)}`;
  const shots = VISUAL_PROJECTS.map(
    (project) => `.playtest/verify/${runId}/evidence/${project}--manifest-assets.png`,
  );
  const manifest = JSON.parse(
    readFileSync(path.join(dir, "public/generated/manifest.json"), "utf8"),
  ) as {
    planDigest: string;
    sample: { sha256: string };
    assets: { sha256: string }[];
  };
  const plan = JSON.parse(readFileSync(path.join(dir, "design/visual-plan.json"), "utf8")) as {
    sample: { id: string; path: string; width: number; height: number };
  };
  return {
    ...verifyReport(n, issues, identity),
    runId,
    evidence: shots.map((shotPath, index) => ({
      path: shotPath,
      project: VISUAL_PROJECTS[index] ?? "",
      test: MANIFEST_TEST,
      name: "manifest-assets",
      sha256: "x",
    })),
    visual: {
      present: true,
      validated: true,
      problems: [],
      runId,
      buildDigest: identity.buildDigest,
      planPath: "design/visual-plan.json",
      planDigest: manifest.planDigest,
      manifestPath: "public/generated/manifest.json",
      manifestPlanDigest: manifest.planDigest,
      manifestSha256: sha256(readFileSync(path.join(dir, "public/generated/manifest.json"))),
      sample: {
        id: plan.sample.id,
        path: plan.sample.path,
        sha256: manifest.sample.sha256,
        width: plan.sample.width,
        height: plan.sample.height,
      },
      requiredAssets: [
        {
          id: "pipe-source",
          objectiveIds: ["AC3"],
          manifestPath: "public/generated/pipe-source.png",
          manifestSha256: manifest.assets[0]?.sha256 ?? "",
          projects: [...VISUAL_PROJECTS],
          screenshots: shots.map((shotPath, index) => ({
            project: VISUAL_PROJECTS[index] ?? "",
            path: shotPath,
            test: MANIFEST_TEST,
            name: "manifest-assets",
            sha256: "x",
            via: "manifest-contract" as const,
          })),
          status: "passed" as const,
          detail: "runtime screenshots in all viewports",
        },
      ],
    },
  };
}

function fakeRuntime(
  script: Record<string, Step[]>,
  verifies: Issue[][],
  production?: {
    generateSample?: Runtime["generateSample"];
    generateAssets?: Runtime["generateAssets"];
  },
  makeReport?: (n: number, issues: Issue[], identity: BuildIdentity, dir: string) => VerifyReport,
) {
  const calls: {
    name: string;
    mode: string | undefined;
    issues: string | undefined;
    visualPlanPath: string | undefined;
    samplePath: string | undefined;
    visualManifestPath: string | undefined;
    criticFeedback: string | undefined;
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
        criticFeedback: call.fields.CRITIC_FEEDBACK,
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
    verify: async (verifyDir) => {
      verifyCount += 1;
      const identity = await buildIdentity(verifyDir);
      const issues = verifies[verifyCount - 1] ?? [];
      return makeReport
        ? makeReport(verifyCount, issues, identity, verifyDir)
        : verifyReport(verifyCount, issues, identity);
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

  it("makes zero extra image calls and keeps sample and manifest identity on a code-only repair", async () => {
    const client = countingClient();
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done(), done()],
        "critic-agent": [critic()],
      },
      [[issue("verify:e2e", "implement", "[AC1] taps failed")], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(2);
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    const manifest = JSON.parse(
      readFileSync(path.join(result.gameDir, "public/generated/manifest.json"), "utf8"),
    ) as { sample: { sha256: string } };
    expect(manifest.sample.sha256).toBe(
      sha256(readFileSync(path.join(result.gameDir, "art/reference/main.png"))),
    );
  });

  it("regenerates only the affected asset on a design region change and keeps the sample", async () => {
    const client = countingClient();
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined, regionRevised],
        "implement-agent": [done(), done()],
        "critic-agent": [
          critic({
            verdict: "not_ready",
            issues: [
              { severity: "blocking", owner: "design", message: "pipe-source region is off" },
            ],
          }),
          critic(),
        ],
      },
      [[], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(3);
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
      "design-agent:revise",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    const manifest = JSON.parse(
      readFileSync(path.join(result.gameDir, "public/generated/manifest.json"), "utf8"),
    ) as { sample: { sha256: string }; assets: { source: { referenceRegion: unknown } }[] };
    expect(manifest.sample.sha256).toBe(
      sha256(readFileSync(path.join(result.gameDir, "art/reference/main.png"))),
    );
    expect(manifest.assets[0]?.source.referenceRegion).toEqual({
      x: 0.11,
      y: 0.32,
      width: 0.22,
      height: 0.42,
    });
  });

  it("generates a new sample and crop-refines again when the sample prompt changes", async () => {
    const client = countingClient();
    let sampleBefore: string | undefined;
    const promptRevised: Step = (call) => {
      sampleBefore = sha256(readFileSync(path.join(call.gameDir, "art/reference/main.png")));
      const planPath =
        call.fields.VISUAL_PLAN_PATH ?? path.join(call.gameDir, "design/visual-plan.json");
      const plan = JSON.parse(readFileSync(planPath, "utf8")) as { sample: { prompt: string } };
      plan.sample.prompt = "A completely new sample prompt.";
      writeFileSync(planPath, JSON.stringify(plan));
      return { status: "done", summary: "sample prompt replaced", issues: [] };
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined, promptRevised, cropRefined],
        "implement-agent": [done(), done()],
        "critic-agent": [
          critic({
            verdict: "not_ready",
            issues: [
              { severity: "blocking", owner: "design", message: "sample prompt must change" },
            ],
          }),
          critic(),
        ],
      },
      [[], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(4);
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
      "design-agent:revise",
      "design-agent:crop-refine",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    const manifest = JSON.parse(
      readFileSync(path.join(result.gameDir, "public/generated/manifest.json"), "utf8"),
    ) as { sample: { sha256: string } };
    expect(manifest.sample.sha256).not.toBe(sampleBefore);
    expect(manifest.sample.sha256).toBe(
      sha256(readFileSync(path.join(result.gameDir, "art/reference/main.png"))),
    );
  });

  it("routes an assets-owner critic issue to production instead of implement-agent", async () => {
    const client = countingClient();
    const assetsCritic = critic({
      verdict: "not_ready",
      issues: [
        {
          severity: "blocking",
          owner: "assets",
          message: "pipe-source shape is wrong",
          evidence: [SHOT],
        },
      ],
    });
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done(), done()],
        "critic-agent": [assetsCritic, critic()],
      },
      [[], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(3);
    const fix = calls.find((c) => c.mode === "fix");
    expect(fix?.issues).toBeUndefined();
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
      "implement-agent:fix",
      "critic-agent:",
    ]);
  });

  it("preserves an assets issue reported by implement-agent for the production step", async () => {
    const client = countingClient();
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [
          done("built", [
            { owner: "assets", message: "generated sprite is wrong", assetIds: ["pipe-source"] },
          ]),
          done(),
        ],
        "critic-agent": [critic()],
      },
      [[], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(3);
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    expect(calls[3]?.issues).toBeUndefined();
  });

  it("restores a tampered generated PNG in production before the implement repair", async () => {
    const client = countingClient();
    const tampering: Step = (call) => {
      writeFileSync(path.join(call.gameDir, "public/generated/pipe-source.png"), "tampered");
      return { status: "done", summary: "built then tampered", issues: [] };
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [tampering, done()],
        "critic-agent": [critic()],
      },
      [[issue("verify:lint", "implement", "lint failed")], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(3);
    const manifest = JSON.parse(
      readFileSync(path.join(result.gameDir, "public/generated/manifest.json"), "utf8"),
    ) as { assets: { sha256: string }[] };
    expect(
      sha256(readFileSync(path.join(result.gameDir, "public/generated/pipe-source.png"))),
    ).toBe(manifest.assets[0]?.sha256);
    expect(calls[3]).toMatchObject({ name: "implement-agent", mode: "fix" });
  });

  it("stops BLOCKED when selective asset regeneration hits a provider failure", async () => {
    const client = fakeImageClient(3);
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done()],
        "critic-agent": [
          critic({
            verdict: "not_ready",
            issues: [
              {
                severity: "blocking",
                owner: "assets",
                message: "pipe-source shape is wrong",
                evidence: [SHOT],
              },
            ],
          }),
        ],
      },
      [[]],
      {
        generateSample: (dir, plan) => generateProductionSample(dir, plan, client),
        generateAssets: (dir, plan, sample, output, options) =>
          generateProductionAssets(dir, plan, sample, client, output, options),
      },
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("production assets blocked");
    expect(result.reason).toContain("simulated provider outage");
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
    ]);
  });

  it("fails with assets issues still open when the repair rounds run out", async () => {
    const client = countingClient();
    const assetsIssue = {
      severity: "blocking",
      owner: "assets",
      message: "pipe-source shape is wrong",
      evidence: [SHOT],
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done(), done(), done()],
        "critic-agent": [
          critic({ verdict: "not_ready", issues: [assetsIssue] }),
          critic({ verdict: "not_ready", issues: [assetsIssue] }),
          critic({ verdict: "not_ready", issues: [assetsIssue] }),
        ],
      },
      [[], [], []],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("FAIL");
    expect(result.rounds).toBe(2);
    expect(result.openIssues[0]).toMatchObject({ owner: "assets" });
    expect(client.calls).toBe(4);
    for (const fixCall of calls.filter((c) => c.mode === "fix")) {
      expect(fixCall.issues).toBeUndefined();
    }
  });

  it("re-requests the critic with gate feedback when it omits available citations, without an implement round", async () => {
    const protocolCritic: Step = (call) => {
      const runId = call.fields.VERIFY_RUN_ID ?? "";
      const all = VISUAL_PROJECTS.map(
        (project) => `.playtest/verify/${runId}/evidence/${project}--manifest-assets.png`,
      );
      return {
        build_digest: call.fields.BUILD_DIGEST,
        verify_run_id: runId,
        verdict: "ready",
        scores: SCORES,
        summary: "Fine.",
        objectives: [
          {
            id: "AC3",
            verdict: "passed",
            evidence: call.fields.CRITIC_FEEDBACK ? all : [all[2] ?? ""],
          },
        ],
        issues: [],
      };
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done()],
        "critic-agent": [protocolCritic, protocolCritic],
      },
      [[]],
      undefined,
      visualReport,
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 0 });
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
      "critic-agent:",
    ]);
    expect(calls[4]?.criticFeedback).toContain("pipe-source in phone-portrait, desktop-landscape");
    expect(calls[4]?.criticFeedback).toContain("phone-portrait--manifest-assets.png");
  });

  it("blocks instead of passing when the sample bytes change during the critic", async () => {
    const mutatingCritic: Step = (call) => {
      writeFileSync(path.join(call.gameDir, "art/reference/main.png"), "tampered sample");
      const runId = call.fields.VERIFY_RUN_ID ?? "";
      const all = VISUAL_PROJECTS.map(
        (project) => `.playtest/verify/${runId}/evidence/${project}--manifest-assets.png`,
      );
      return {
        build_digest: call.fields.BUILD_DIGEST,
        verify_run_id: runId,
        verdict: "ready",
        scores: SCORES,
        summary: "Fine.",
        objectives: [{ id: "AC3", verdict: "passed", evidence: all }],
        issues: [],
      };
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [done()],
        "critic-agent": [mutatingCritic],
      },
      [[]],
      undefined,
      visualReport,
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("build changed after verify run");
    expect(calls.map((c) => c.name)).toEqual([
      "design-agent",
      "design-agent",
      "implement-agent",
      "critic-agent",
    ]);
  });

  it("stops BLOCKED before verify when implement-agent returns blocked with no issues", async () => {
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [
          () => ({ status: "blocked", summary: "cannot build this design", issues: [] }),
        ],
      },
      [[]],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("implement-agent blocked: cannot build this design");
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
    ]);
  });

  it("revises a design whose gate passes but which returns a blocking design issue", async () => {
    const designWithIssue: Step = (call) => {
      designDone(call);
      return {
        status: "done",
        summary: "designed with a known ambiguity",
        issues: [{ owner: "design", message: "level 2 rule is ambiguous" }],
      };
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designWithIssue, designDone, cropRefined],
        "implement-agent": [done()],
        "critic-agent": [critic()],
      },
      [[]],
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("PASS");
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:revise",
      "design-agent:crop-refine",
      "implement-agent:create",
      "critic-agent:",
    ]);
    expect(calls[1]?.issues).toContain("level 2 rule is ambiguous");
  });

  it("stops BLOCKED when design-agent returns an infrastructure issue", async () => {
    const designInfra: Step = (call) => {
      designDone(call);
      return {
        status: "done",
        summary: "designed",
        issues: [{ owner: "infra", message: "model provider is down" }],
      };
    };
    const { runtime, calls } = fakeRuntime({ "design-agent": [designInfra] }, []);
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("design-agent reported an infrastructure issue");
    expect(result.reason).toContain("model provider is down");
    expect(calls.map((c) => c.name)).toEqual(["design-agent"]);
  });

  it("repairs a missing PNG from an already-invalid fresh verify report without a new sample", async () => {
    const client = countingClient();
    const deleting: Step = (call) => {
      rmSync(path.join(call.gameDir, "public/generated/pipe-source.png"), { force: true });
      return { status: "done", summary: "built without the sprite file", issues: [] };
    };
    const invalidBaseline = (
      n: number,
      issues: Issue[],
      identity: BuildIdentity,
      dir: string,
    ): VerifyReport => {
      const report = visualReport(n, issues, identity, dir);
      if (!report.visual) throw new Error("fixture visual missing");
      return {
        ...report,
        visual: {
          ...report.visual,
          validated: false,
          problems: ["assets pipe-source file is missing: public/generated/pipe-source.png"],
        },
      };
    };
    const criticAll: Step = (call) => {
      const runId = call.fields.VERIFY_RUN_ID ?? "";
      const all = VISUAL_PROJECTS.map(
        (project) => `.playtest/verify/${runId}/evidence/${project}--manifest-assets.png`,
      );
      return {
        build_digest: call.fields.BUILD_DIGEST,
        verify_run_id: runId,
        verdict: "ready",
        scores: SCORES,
        summary: "Fine.",
        objectives: [{ id: "AC3", verdict: "passed", evidence: all }],
        issues: [],
      };
    };
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [deleting, done()],
        "critic-agent": [criticAll],
      },
      [
        [
          issue(
            "verify:visual-evidence",
            "assets",
            "assets pipe-source file is missing: public/generated/pipe-source.png",
          ),
        ],
        [],
      ],
      sharedProduction(client),
      (n, issues, identity, dir) =>
        n === 1
          ? invalidBaseline(n, issues, identity, dir)
          : visualReport(n, issues, identity, dir),
    );
    const result = await run(runtime);
    expect(result).toMatchObject({ verdict: "PASS", rounds: 1 });
    expect(client.calls).toBe(3);
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
      "implement-agent:fix",
      "critic-agent:",
    ]);
    const manifest = JSON.parse(
      readFileSync(path.join(result.gameDir, "public/generated/manifest.json"), "utf8"),
    ) as { assets: { sha256: string }[] };
    expect(
      sha256(readFileSync(path.join(result.gameDir, "public/generated/pipe-source.png"))),
    ).toBe(manifest.assets[0]?.sha256);
  });

  it("blocks when an assets issue names an unknown asset id", async () => {
    const client = countingClient();
    const { runtime, calls } = fakeRuntime(
      {
        "design-agent": [designDone, cropRefined],
        "implement-agent": [
          done("built", [
            { owner: "assets", message: "generated sprite is wrong", assetIds: ["ghost"] },
          ]),
        ],
      },
      [[]],
      sharedProduction(client),
    );
    const result = await run(runtime);
    expect(result.verdict).toBe("BLOCKED");
    expect(result.reason).toContain("production assets blocked");
    expect(result.reason).toContain("unknown asset id(s) in an assets issue: ghost");
    expect(calls.map((c) => `${c.name}:${c.mode ?? ""}`)).toEqual([
      "design-agent:create",
      "design-agent:crop-refine",
      "implement-agent:create",
    ]);
  });
});

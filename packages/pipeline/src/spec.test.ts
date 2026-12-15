import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadConfig } from "./config.ts";
import { gamePaths, TEMPLATE_DIR } from "./paths.ts";
import { designGate, gddProblems, validateSpec, GDD_SECTIONS } from "./spec.ts";

const limits = { minLevels: 3, minObjectives: 3 };

function spec(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    title: { en: "Lamp Turn", vi: "Chuyển Đèn" },
    summary: "Xoay ô để nối đèn.",
    levels: [1, 2, 3].map((id) => ({ id, solution: [{ cell: id }] })),
    objectives: [
      { id: "AC1", action: "a", expected: "b", verify: "test" },
      { id: "AC2", action: "a", expected: "b", verify: "playthrough" },
      { id: "AC3", action: "a", expected: "b", verify: "visual" },
    ],
    ...overrides,
  };
}

describe("validateSpec", () => {
  it("accepts the template spec and the repository limits", () => {
    const raw: unknown = JSON.parse(
      readFileSync(path.join(TEMPLATE_DIR, "design", "spec.json"), "utf8"),
    );
    expect(validateSpec(raw, loadConfig().spec).problems).toEqual([]);
    expect(validateSpec(spec(), limits).spec).toBeDefined();
  });

  it("reports every broken rule at once", () => {
    const { spec: typed, problems } = validateSpec(
      spec({
        schemaVersion: 2,
        title: { en: "x".repeat(41), vi: "" },
        levels: [
          { id: 1, solution: [] },
          { id: 3, solution: [1] },
        ],
        objectives: [
          { id: "AC1", action: "a", expected: "b", verify: "visual" },
          { id: "AC1", action: "", expected: "b", verify: "video" },
        ],
      }),
      limits,
    );
    expect(typed).toBeUndefined();
    expect(problems).toEqual([
      "schemaVersion must be 1",
      "title.en must be at most 40 characters",
      "title.vi must be a non-empty string",
      "levels must hold at least 3 levels",
      "levels[0].solution must be a non-empty array of steps",
      "levels[1].id must be 2",
      "objectives must hold at least 3 entries",
      "objectives[1].id AC1 is duplicated",
      "objectives[1].action must be a non-empty string",
      "objectives[1].verify must be one of test, playthrough, visual",
      'at least one objective must have "verify": "test"',
    ]);
  });
});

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
    {
      id: "sprout-goal",
      role: "sprout the pipes must reach",
      appearsIn: "main level, right edge of the board",
      required: true,
      referenceRegion: { x: 0.75, y: 0.35, width: 0.15, height: 0.4 },
    },
  ],
};

function specNamingRequiredAsset(): Record<string, unknown> {
  return spec({
    objectives: [
      { id: "AC1", action: "a", expected: "b", verify: "test" },
      { id: "AC2", action: "a", expected: "b", verify: "playthrough" },
      {
        id: "AC3",
        action: "Mở màn chính",
        // One visual objective names every required id from VISUAL_PLAN.
        expected: "Tài nguyên bắt buộc pipe-source và sprout-goal hiện trên màn hình chính",
        verify: "visual",
      },
    ],
  });
}

const gateDirs: string[] = [];

afterEach(() => {
  for (const dir of gateDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function writeGateFile(dir: string, relative: string, contents: string): void {
  mkdirSync(path.dirname(path.join(dir, relative)), { recursive: true });
  writeFileSync(path.join(dir, relative), contents);
}

/** A temp game with a valid GDD and spec; the caller adds a visual plan (or not). */
function tempGame(specValue: Record<string, unknown> = specNamingRequiredAsset()): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-design-gate-"));
  gateDirs.push(dir);
  const sections = Array.from(
    { length: GDD_SECTIONS },
    (_, i) => `## ${String(i + 1)}. Part\n\ntext\n`,
  ).join("\n");
  writeGateFile(dir, "GAME_DESIGN.md", `# Game\n\n${sections}`);
  writeGateFile(dir, "design/spec.json", JSON.stringify(specValue));
  return dir;
}

function writeVisualPlan(dir: string, plan: unknown): void {
  writeGateFile(dir, "design/visual-plan.json", JSON.stringify(plan));
}

/** First entry of an asset list, which every fixture here guarantees to exist. */
function firstAsset<T>(items: readonly T[]): T {
  const item = items[0];
  if (!item) throw new Error("fixture asset list is empty");
  return item;
}

describe("designGate with a visual plan", () => {
  it("accepts a valid plan where one visual objective names both required ids, with no image or manifest", () => {
    const dir = tempGame();
    writeVisualPlan(dir, VISUAL_PLAN);
    const gate = designGate(gamePaths(dir), limits, { requireVisualPlan: true });
    expect(gate.problems).toEqual([]);
    expect(gate.spec).toBeDefined();
  });

  it("keeps the legacy default: no plan and no option passes", () => {
    const dir = tempGame(spec());
    expect(designGate(gamePaths(dir), limits).problems).toEqual([]);
    expect(designGate(gamePaths(dir), limits).spec).toBeDefined();
  });

  it("reports a missing plan specifically when a run requires one", () => {
    const dir = tempGame();
    const gate = designGate(gamePaths(dir), limits, { requireVisualPlan: true });
    expect(gate.spec).toBeUndefined();
    expect(gate.problems).toContain("design/visual-plan.json is missing");
  });

  it("reports broken JSON in the plan specifically", () => {
    const dir = tempGame();
    writeGateFile(dir, "design/visual-plan.json", "{ not json");
    const gate = designGate(gamePaths(dir), limits, { requireVisualPlan: true });
    expect(gate.problems.join("\n")).toContain("design/visual-plan.json is not valid JSON:");
  });

  it("reports duplicate ids, a bad region, no required asset and a wrong namespace", () => {
    const duplicate = structuredClone(VISUAL_PLAN);
    duplicate.assets.push(structuredClone(firstAsset(duplicate.assets)));
    const duplicateDir = tempGame();
    writeVisualPlan(duplicateDir, duplicate);
    expect(
      designGate(gamePaths(duplicateDir), limits, { requireVisualPlan: true }).problems,
    ).toContain("design/visual-plan.json: assets[2].id pipe-source is duplicated");

    const badRegion = structuredClone(VISUAL_PLAN);
    firstAsset(badRegion.assets).referenceRegion.x = 0.9;
    const regionDir = tempGame();
    writeVisualPlan(regionDir, badRegion);
    expect(
      designGate(gamePaths(regionDir), limits, { requireVisualPlan: true }).problems.join("\n"),
    ).toContain("extends past the right edge");

    const noRequired = structuredClone(VISUAL_PLAN);
    for (const asset of noRequired.assets) asset.required = false;
    const requiredDir = tempGame();
    writeVisualPlan(requiredDir, noRequired);
    expect(
      designGate(gamePaths(requiredDir), limits, { requireVisualPlan: true }).problems,
    ).toContain('design/visual-plan.json: at least one asset must have "required": true');

    const wrongNamespace = structuredClone(VISUAL_PLAN);
    wrongNamespace.sample.path = "design/main.png";
    const namespaceDir = tempGame();
    writeVisualPlan(namespaceDir, wrongNamespace);
    expect(
      designGate(gamePaths(namespaceDir), limits, { requireVisualPlan: true }).problems,
    ).toContain("design/visual-plan.json: sample.path must be under art/: design/main.png");
  });

  it("requires visual objectives naming every required asset id", () => {
    const dir = tempGame(spec());
    writeVisualPlan(dir, VISUAL_PLAN);
    const gate = designGate(gamePaths(dir), limits, { requireVisualPlan: true });
    expect(gate.spec).toBeUndefined();
    expect(gate.problems.join("\n")).toContain(
      "must name every required visual asset id as a full id in action or expected (missing: pipe-source, sprout-goal)",
    );
  });

  it("fails when a visual objective names only one of two required assets", () => {
    const onlyPipeSource = spec({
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
    });
    const dir = tempGame(onlyPipeSource);
    writeVisualPlan(dir, VISUAL_PLAN);
    const gate = designGate(gamePaths(dir), limits, { requireVisualPlan: true });
    expect(gate.spec).toBeUndefined();
    expect(gate.problems.join("\n")).toContain("(missing: sprout-goal)");
    expect(gate.problems.join("\n")).not.toContain("missing: pipe-source");
  });

  it("does not count a required id that appears only inside another word", () => {
    const plan = structuredClone(VISUAL_PLAN);
    plan.assets = plan.assets.map((asset) =>
      asset.id === "sprout-goal" ? { ...asset, id: "tree" } : asset,
    );
    const substringOnly = spec({
      objectives: [
        { id: "AC1", action: "a", expected: "b", verify: "test" },
        { id: "AC2", action: "a", expected: "b", verify: "playthrough" },
        {
          id: "AC3",
          action: "Mở màn chính",
          // "tree" occurs only inside "street" and "treehouse", never as an id.
          expected: "pipe-source hiện cạnh street và treehouse trên màn hình chính",
          verify: "visual",
        },
      ],
    });
    const dir = tempGame(substringOnly);
    writeVisualPlan(dir, plan);
    const gate = designGate(gamePaths(dir), limits, { requireVisualPlan: true });
    expect(gate.spec).toBeUndefined();
    expect(gate.problems.join("\n")).toContain("(missing: tree)");
    expect(gate.problems.join("\n")).not.toContain("missing: pipe-source");
  });

  it("still schema-checks a plan that is present under the legacy default", () => {
    const dir = tempGame();
    const plan = structuredClone(VISUAL_PLAN);
    plan.sample.path = "https://example.com/main.png";
    writeVisualPlan(dir, plan);
    const gate = designGate(gamePaths(dir), limits);
    expect(gate.problems.join("\n")).toContain("design/visual-plan.json:");
    expect(gate.problems.join("\n")).toContain("URL");
  });
});

describe("gddProblems", () => {
  const sections = Array.from(
    { length: GDD_SECTIONS },
    (_, i) => `## ${String(i + 1)}. Part\n\ntext\n`,
  ).join("\n");

  it("accepts every numbered section in order", () => {
    expect(gddProblems(`# Game\n\n${sections}`)).toEqual([]);
  });

  it("rejects a missing file, TODO and a missing or out-of-order section", () => {
    expect(gddProblems(undefined)).toEqual(["GAME_DESIGN.md is missing"]);
    expect(gddProblems(`${sections}\nTODO`)).toContain("GAME_DESIGN.md still contains TODO");
    const swapped = sections.replace("## 2. Part", "## X. Part") + "\n## 2. Late\n";
    expect(gddProblems(swapped)).toContain(
      'GAME_DESIGN.md is missing section "## 3. ..." (in order)',
    );
    expect(gddProblems(sections.replace("## 9. Part", "## Nine"))).toEqual([
      'GAME_DESIGN.md is missing section "## 9. ..." (in order)',
    ]);
  });
});

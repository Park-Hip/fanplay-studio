import { describe, expect, it } from "vitest";
import { bindCritique, type Critique } from "./critic.ts";
import type { GameSpec } from "./spec.ts";
import type { VerifyReport } from "./verify.ts";
import {
  MANIFEST_CONTRACT_EVIDENCE_NAME,
  MANIFEST_CONTRACT_TEST_TITLE,
  type VisualEvidence,
} from "./visual-evidence.ts";

const spec: GameSpec = {
  schemaVersion: 1,
  title: { en: "Lamp", vi: "Đèn" },
  summary: "s",
  levels: [],
  objectives: [
    { id: "AC1", action: "a", expected: "b", verify: "test" },
    { id: "AC3", action: "win", expected: "banner visible", verify: "visual" },
  ],
};

const report = {
  runId: "run-1",
  identity: { sourceHash: "s", distHash: "d", buildDigest: "digest-1" },
  evidence: [
    {
      path: ".playtest/verify/run-1/evidence/square--won.png",
      project: "square",
      test: "t",
      name: "won",
      sha256: "x",
    },
  ],
} as unknown as VerifyReport;

const shot = ".playtest/verify/run-1/evidence/square--won.png";
const scores = { clarity: 4, rules_match_design: 4, layout: 4, feedback: 4, polish: 4 };

function bind(
  raw: Record<string, unknown>,
  reportOverride: VerifyReport = report,
): Critique | string {
  return bindCritique(
    {
      build_digest: "digest-1",
      verdict: "ready",
      scores,
      summary: "Good.",
      objectives: [{ id: "AC3", verdict: "passed", evidence: [shot] }],
      issues: [],
      ...raw,
    },
    reportOverride,
    spec,
    3,
  );
}

const PROJECTS = ["phone-portrait", "desktop-landscape", "square"] as const;

function manifestShotPaths(): string[] {
  return PROJECTS.map(
    (project) =>
      `.playtest/verify/run-1/evidence/${project}--${MANIFEST_CONTRACT_EVIDENCE_NAME}.png`,
  );
}

function visualWith(overrides: Partial<VisualEvidence> = {}): VisualEvidence {
  return {
    present: true,
    validated: true,
    problems: [],
    runId: "run-1",
    buildDigest: "digest-1",
    planPath: "design/visual-plan.json",
    planDigest: "a".repeat(64),
    manifestPath: "public/generated/manifest.json",
    manifestPlanDigest: "a".repeat(64),
    manifestSha256: "b".repeat(64),
    sample: {
      id: "main-level",
      path: "art/reference/main.png",
      sha256: "c".repeat(64),
      width: 16,
      height: 12,
    },
    requiredAssets: [
      {
        id: "pipe-source",
        objectiveIds: ["AC3"],
        manifestPath: "public/generated/pipe-source.png",
        manifestSha256: "b".repeat(64),
        projects: [...PROJECTS],
        screenshots: PROJECTS.map((project, index) => ({
          project,
          path: manifestShotPaths()[index] ?? "",
          test: MANIFEST_CONTRACT_TEST_TITLE,
          name: MANIFEST_CONTRACT_EVIDENCE_NAME,
          sha256: "x",
          via: "manifest-contract" as const,
        })),
        status: "passed",
        detail: "runtime screenshots in all viewports",
      },
    ],
    ...overrides,
  };
}

function reportWithVisual(visual: VisualEvidence): VerifyReport {
  return {
    ...report,
    evidence: PROJECTS.map((project, index) => ({
      path: manifestShotPaths()[index] ?? "",
      project,
      test: MANIFEST_CONTRACT_TEST_TITLE,
      name: MANIFEST_CONTRACT_EVIDENCE_NAME,
      sha256: "x",
    })),
    visual,
  };
}

function bindVisual(raw: Record<string, unknown>, visual: VisualEvidence): Critique | string {
  return bind(
    {
      verify_run_id: "run-1",
      objectives: [{ id: "AC3", verdict: "passed", evidence: manifestShotPaths() }],
      ...raw,
    },
    reportWithVisual(visual),
  );
}

describe("bindCritique", () => {
  it("accepts a ready critique bound to this build with cited evidence", () => {
    const critique = bind({});
    expect(typeof critique).toBe("object");
    expect(critique).toMatchObject({
      verdict: "ready",
      buildDigest: "digest-1",
      verifyRunId: "run-1",
      issues: [],
      notes: [],
    });
  });

  it("rejects a critique of another build or with malformed scores", () => {
    expect(bind({ build_digest: "old" })).toBe("critic reviewed build old, not digest-1");
    expect(bind({ scores: { ...scores, polish: 6 } })).toBe(
      "scores.polish must be an integer from 1 to 5",
    );
    expect(bind({ verdict: "maybe" })).toBe('verdict must be "ready" or "not_ready"');
  });

  it("counts a visual pass without evidence from this run as unverified and blocks on it", () => {
    const critique = bind({
      objectives: [{ id: "AC3", verdict: "passed", evidence: ["elsewhere.png"] }],
    });
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.objectives[0]?.status).toBe("unverified");
    expect(critique.verdict).toBe("not_ready");
    expect(critique.notes).toEqual([
      "AC3: dropped evidence not in this verify run",
      'AC3: "passed" without a screenshot from this run counts as unverified',
    ]);
    expect(critique.issues[0]).toMatchObject({ owner: "implement", source: "critic" });
  });

  it("keeps blocking issues with their owner, ignores minor ones, and blocks low scores", () => {
    const critique = bind({
      issues: [
        {
          severity: "blocking",
          owner: "design",
          message: "Level 2 is unwinnable",
          evidence: [shot, "fake.png"],
        },
        { severity: "minor", owner: "implement", message: "Slightly dim" },
      ],
    });
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.issues).toEqual([
      { source: "critic", owner: "design", message: "Level 2 is unwinnable", evidence: [shot] },
    ]);

    const low = bind({ scores: { ...scores, layout: 2 } });
    if (typeof low === "string") throw new Error(low);
    expect(low.verdict).toBe("not_ready");
    expect(low.issues[0]?.message).toMatch(/^scores below 3: layout/);
  });

  it("reports a failed objective once when a blocking issue already cites its screenshot", () => {
    const failed = { id: "AC3", verdict: "failed", evidence: [shot], note: "Banner cut off" };
    const alone = bind({ verdict: "not_ready", objectives: [failed] });
    if (typeof alone === "string") throw new Error(alone);
    expect(alone.issues.map((i) => i.message)).toEqual([
      "AC3 (banner visible) fails on screen: Banner cut off",
    ]);

    const both = bind({
      verdict: "not_ready",
      objectives: [failed],
      issues: [
        { severity: "blocking", owner: "implement", message: "Banner cut off", evidence: [shot] },
      ],
    });
    if (typeof both === "string") throw new Error(both);
    expect(both.objectives[0]?.status).toBe("failed");
    expect(both.issues.map((i) => i.message)).toEqual(["Banner cut off"]);
  });

  it("turns an unexplained not_ready verdict into an issue", () => {
    const critique = bind({ verdict: "not_ready", summary: "Feels unfinished." });
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.issues.map((i) => i.message)).toEqual([
      "critic is not ready to ship: Feels unfinished.",
    ]);
  });

  it("rejects a critique that names a different verify run", () => {
    expect(bindVisual({ verify_run_id: "run-9" }, visualWith())).toBe(
      "critic reviewed verify run run-9, not run-1",
    );
  });

  it("requires the verify run id when the report has visual evidence", () => {
    expect(bindVisual({ verify_run_id: undefined }, visualWith())).toBe(
      "critic reviewed verify run missing, not run-1",
    );
  });

  it("passes a visual objective only when the critic cites runtime screenshots for every required asset in all three viewports", () => {
    const critique = bindVisual({}, visualWith());
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.objectives[0]?.status).toBe("passed");
    expect(critique.verdict).toBe("ready");
    expect(critique.issues).toEqual([]);
  });

  it("returns precise gate feedback when the critic cites only one viewport that the inventory has", () => {
    const [squareShot] = manifestShotPaths().slice(2);
    const critique = bindVisual(
      { objectives: [{ id: "AC3", verdict: "passed", evidence: [squareShot ?? ""] }] },
      visualWith(),
    );
    expect(typeof critique).toBe("string");
    if (typeof critique !== "string") throw new Error("expected gate feedback");
    expect(critique).toContain("AC3 claims passed");
    expect(critique).toContain("pipe-source in phone-portrait, desktop-landscape");
    expect(critique).toContain(manifestShotPaths()[0] ?? "");
    expect(critique).toContain(manifestShotPaths()[1] ?? "");
  });

  it("keeps a visual pass as an implement defect when a cited inventory viewport is missing", () => {
    const visual = visualWith();
    const asset = visual.requiredAssets[0];
    if (!asset) throw new Error("fixture asset is missing");
    const missingSquare = {
      ...visual,
      requiredAssets: [
        {
          ...asset,
          projects: ["phone-portrait", "desktop-landscape"],
          screenshots: asset.screenshots.filter((shot) => shot.project !== "square"),
          status: "unverified" as const,
        },
      ],
    };
    const critique = bindVisual(
      {
        objectives: [
          {
            id: "AC3",
            verdict: "passed",
            evidence: manifestShotPaths().filter((shot) => !shot.includes("square")),
          },
        ],
      },
      missingSquare,
    );
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.objectives[0]?.status).toBe("unverified");
    expect(critique.issues[0]).toMatchObject({ owner: "implement", source: "critic" });
    expect(critique.issues[0]?.message).toContain("lacks runtime screenshots in square");
  });

  it("preserves an explicit assets owner and derives its asset ids from cited screenshots", () => {
    const critique = bindVisual(
      {
        issues: [
          {
            severity: "blocking",
            owner: "assets",
            message: "pipe-source PNG is the wrong shape",
            evidence: manifestShotPaths(),
          },
        ],
      },
      visualWith(),
    );
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.issues).toEqual([
      {
        source: "critic",
        owner: "assets",
        message: "pipe-source PNG is the wrong shape",
        evidence: manifestShotPaths(),
        assetIds: ["pipe-source"],
      },
    ]);
    expect(critique.verdict).toBe("not_ready");
  });

  it("rejects a blocking issue whose owner is not a typed value instead of guessing one", () => {
    const critique = bindVisual(
      {
        issues: [
          {
            severity: "blocking",
            owner: "picture",
            message: "the sprite looks wrong",
            evidence: manifestShotPaths(),
          },
        ],
      },
      visualWith(),
    );
    expect(critique).toBe('issues[0].owner must be "design", "assets" or "implement", got picture');
  });

  it("counts a visual pass as unverified when the inventory lacks a viewport for a required asset", () => {
    const visual = visualWith();
    const asset = visual.requiredAssets[0];
    if (!asset) throw new Error("fixture asset is missing");
    const onlySquare = {
      ...visual,
      requiredAssets: [
        {
          ...asset,
          projects: ["square"],
          screenshots: asset.screenshots.filter((shot) => shot.project === "square"),
          status: "unverified" as const,
        },
      ],
    };
    const critique = bindVisual({}, onlySquare);
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.objectives[0]?.status).toBe("unverified");
    expect(critique.notes.join("\n")).toContain(
      "pipe-source lacks runtime screenshots in phone-portrait, desktop-landscape",
    );
  });

  it("counts a visual pass as unverified for stale visual evidence and for an unvalidated contract", () => {
    const staleDigest = bindVisual({}, visualWith({ buildDigest: "digest-old" }));
    if (typeof staleDigest === "string") throw new Error(staleDigest);
    expect(staleDigest.objectives[0]?.status).toBe("unverified");
    expect(staleDigest.notes.join("\n")).toContain("stale for this verify run or build");

    const staleRun = bindVisual({}, visualWith({ runId: "run-0" }));
    if (typeof staleRun === "string") throw new Error(staleRun);
    expect(staleRun.objectives[0]?.status).toBe("unverified");

    const invalid = bindVisual(
      {},
      visualWith({ validated: false, problems: ["planDigest does not match the visual plan"] }),
    );
    if (typeof invalid === "string") throw new Error(invalid);
    expect(invalid.objectives[0]?.status).toBe("unverified");
    expect(invalid.notes.join("\n")).toContain("not validated for this build");
  });

  it("never lets the reference sample certify a runtime visual objective", () => {
    const critique = bindVisual(
      {
        objectives: [{ id: "AC3", verdict: "passed", evidence: ["art/reference/main.png"] }],
      },
      visualWith(),
    );
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.objectives[0]?.status).toBe("unverified");
    expect(critique.verdict).toBe("not_ready");

    const visual = visualWith();
    const asset = visual.requiredAssets[0];
    if (!asset) throw new Error("fixture asset is missing");
    const forged = {
      ...reportWithVisual(visual),
      evidence: [
        {
          path: "art/reference/main.png",
          project: "square",
          test: MANIFEST_CONTRACT_TEST_TITLE,
          name: MANIFEST_CONTRACT_EVIDENCE_NAME,
          sha256: "x",
        },
      ],
      visual: {
        ...visual,
        requiredAssets: [
          {
            ...asset,
            screenshots: [
              {
                project: "square",
                path: "art/reference/main.png",
                test: MANIFEST_CONTRACT_TEST_TITLE,
                name: MANIFEST_CONTRACT_EVIDENCE_NAME,
                sha256: "x",
                via: "manifest-contract" as const,
              },
            ],
          },
        ],
      },
    } as unknown as VerifyReport;
    const forgedCritique = bind(
      {
        verify_run_id: "run-1",
        objectives: [{ id: "AC3", verdict: "passed", evidence: ["art/reference/main.png"] }],
      },
      forged,
    );
    if (typeof forgedCritique === "string") throw new Error(forgedCritique);
    expect(forgedCritique.objectives[0]?.status).toBe("unverified");
    expect(forgedCritique.notes.join("\n")).toContain("pipe-source lacks runtime screenshots");
  });
});

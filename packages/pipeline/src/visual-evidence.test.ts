import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { sha256 } from "./hash.ts";
import type { VerifyReport } from "./verify.ts";
import {
  createVisualFixture,
  VISUAL_FIXTURE_SAMPLE_PATH,
  type VisualFixture,
} from "./visual-fixture.ts";
import {
  MANIFEST_CONTRACT_EVIDENCE_NAME,
  MANIFEST_CONTRACT_TEST_TITLE,
  prepareVisualEvidence,
  visualCriticFields,
} from "./visual-evidence.ts";
import { VISUAL_PLAN_RELATIVE_PATH } from "./visual-contract.ts";

const dirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-visual-evidence-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

const PROJECTS = ["phone-portrait", "desktop-landscape", "square"] as const;
const RUN_ID = "run-1";

function writeSpec(
  dir: string,
  expected = "Tài nguyên bắt buộc pipe-source hiện trên màn hình chính",
): void {
  mkdirSync(path.join(dir, "design"), { recursive: true });
  writeFileSync(
    path.join(dir, "design", "spec.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        title: { en: "Fixture", vi: "Fixture" },
        summary: "fixture",
        levels: [{ id: 1, solution: [{ cell: 1 }] }],
        objectives: [
          { id: "AC1", action: "a", expected: "b", verify: "test" },
          { id: "AC3", action: "Mở màn chính", expected, verify: "visual" },
        ],
      },
      null,
      2,
    )}\n`,
  );
}

interface ShotSpec {
  project: string;
  test: string;
  name: string;
  shotRunId?: string;
  fileName?: string;
}

function makeShots(dir: string, specs: readonly ShotSpec[]): VerifyReport["evidence"] {
  const bytes = readFileSync(path.join(dir, VISUAL_FIXTURE_SAMPLE_PATH));
  return specs.map((spec) => {
    const shotRunId = spec.shotRunId ?? RUN_ID;
    const fileName = spec.fileName ?? `${spec.project}--${spec.name}.png`;
    const relative = `.playtest/verify/${shotRunId}/evidence/${fileName}`;
    const absolute = path.join(dir, relative);
    mkdirSync(path.dirname(absolute), { recursive: true });
    writeFileSync(absolute, bytes);
    return {
      path: relative,
      project: spec.project,
      test: spec.test,
      name: spec.name,
      sha256: sha256(bytes),
    };
  });
}

function manifestShots(
  dir: string,
  projects: readonly string[] = PROJECTS,
): VerifyReport["evidence"] {
  return makeShots(
    dir,
    projects.map((project) => ({
      project,
      test: MANIFEST_CONTRACT_TEST_TITLE,
      name: MANIFEST_CONTRACT_EVIDENCE_NAME,
    })),
  );
}

function reportWith(
  evidence: VerifyReport["evidence"],
  extra: Record<string, unknown> = {},
): VerifyReport {
  return {
    runId: RUN_ID,
    identity: { sourceHash: "s", distHash: "d", buildDigest: "digest-1" },
    evidence,
    failures: [],
    steps: [],
    issues: [],
    objectives: [{ id: "AC3", verify: "visual", status: "unverified", detail: "awaiting" }],
    verdict: "pass",
    ...extra,
  } as unknown as VerifyReport;
}

async function fixtureGame(): Promise<{ dir: string; fixture: VisualFixture }> {
  const dir = tempDir();
  const fixture = await createVisualFixture(dir);
  writeSpec(dir);
  return { dir, fixture };
}

function firstAsset(report: VerifyReport) {
  const asset = report.visual?.requiredAssets[0];
  if (!asset) throw new Error("visual evidence has no required asset");
  return asset;
}

describe("prepareVisualEvidence", () => {
  it("binds the validated plan, manifest and sample to this run and build when every required asset has runtime screenshots in three viewports", async () => {
    const { dir, fixture } = await fixtureGame();
    const report = reportWith(manifestShots(dir));
    const prepared = await prepareVisualEvidence(dir, report);

    expect(prepared.visual).toMatchObject({
      present: true,
      validated: true,
      problems: [],
      runId: RUN_ID,
      buildDigest: "digest-1",
      planPath: VISUAL_PLAN_RELATIVE_PATH,
      planDigest: fixture.manifest.planDigest,
      manifestPlanDigest: fixture.manifest.planDigest,
      sample: {
        id: fixture.manifest.sample.id,
        path: fixture.manifest.sample.path,
        sha256: fixture.manifest.sample.sha256,
      },
    });
    expect(prepared.visual?.manifestSha256).toMatch(/^[0-9a-f]{64}$/);
    const asset = firstAsset(prepared);
    expect(asset).toMatchObject({
      id: "pipe-source",
      objectiveIds: ["AC3"],
      manifestPath: "public/generated/pipe-source.png",
      manifestSha256: fixture.manifest.assets[0]?.sha256,
      projects: [...PROJECTS],
      status: "passed",
    });
    expect(asset.screenshots.map((shot) => shot.via)).toEqual([
      "manifest-contract",
      "manifest-contract",
      "manifest-contract",
    ]);
    expect(asset.screenshots.every((shot) => shot.path.startsWith(".playtest/verify/"))).toBe(true);
    expect(prepared.issues).toEqual([]);
    expect(prepared.verdict).toBe("pass");

    const fields = visualCriticFields(prepared);
    expect(fields.VISUAL_PLAN_PATH).toBe(VISUAL_PLAN_RELATIVE_PATH);
    expect(fields.VISUAL_MANIFEST_PATH).toBe("public/generated/manifest.json");
    expect(fields.VISUAL_SAMPLE_PATH).toBe(VISUAL_FIXTURE_SAMPLE_PATH);
    expect(JSON.parse(fields.VISUAL_EVIDENCE ?? "{}")).toMatchObject({
      runId: RUN_ID,
      buildDigest: "digest-1",
    });
  });

  it("counts a passing objective test screenshot in every viewport as runtime evidence for the asset its visual objective names", async () => {
    const { dir } = await fixtureGame();
    const shots = makeShots(
      dir,
      PROJECTS.map((project) => ({
        project,
        test: "[AC3] pipe-source visible on the main screen",
        name: "pipe-source-main",
      })),
    );
    const prepared = await prepareVisualEvidence(dir, reportWith(shots));

    const asset = firstAsset(prepared);
    expect(asset.status).toBe("passed");
    expect(asset.projects).toEqual([...PROJECTS]);
    expect(asset.screenshots.map((shot) => shot.via)).toEqual([
      "objective",
      "objective",
      "objective",
    ]);
    expect(prepared.issues).toEqual([]);
  });

  it("marks a required asset unverified and blocks the run when one viewport has no runtime screenshot", async () => {
    const { dir } = await fixtureGame();
    const prepared = await prepareVisualEvidence(
      dir,
      reportWith(manifestShots(dir, ["phone-portrait", "desktop-landscape"])),
    );

    const asset = firstAsset(prepared);
    expect(asset.status).toBe("unverified");
    expect(asset.projects).toEqual(["phone-portrait", "desktop-landscape"]);
    expect(asset.detail).toContain("square");
    expect(prepared.verdict).toBe("fail");
    expect(prepared.issues.map((item) => item.message).join("\n")).toContain(
      "required asset pipe-source is not shown in runtime screenshots",
    );
    expect(prepared.issues.map((item) => item.message).join("\n")).toContain("square");

    const again = await prepareVisualEvidence(dir, prepared);
    expect(again.issues).toHaveLength(prepared.issues.length);
  });

  it("adds no screenshot issue when the build itself failed before any test could run", async () => {
    const { dir } = await fixtureGame();
    const report = reportWith([], {
      steps: [{ name: "build", ok: false, durationMs: 1 }],
      verdict: "fail",
    });
    const prepared = await prepareVisualEvidence(dir, report);

    expect(firstAsset(prepared).status).toBe("unverified");
    expect(prepared.issues).toEqual([]);
    expect(prepared.verdict).toBe("fail");
  });

  it("does not let a screenshot from a failed contract run in one viewport certify that viewport", async () => {
    const { dir } = await fixtureGame();
    const report = reportWith(manifestShots(dir), {
      failures: [
        {
          file: "e2e/contract.spec.ts",
          title: MANIFEST_CONTRACT_TEST_TITLE,
          project: "square",
          status: "failed",
          screenshots: [],
        },
      ],
    });
    const prepared = await prepareVisualEvidence(dir, report);

    expect(firstAsset(prepared).projects).toEqual(["phone-portrait", "desktop-landscape"]);
    expect(firstAsset(prepared).status).toBe("unverified");
  });

  it("never counts the reference sample as a runtime screenshot", async () => {
    const { dir, fixture } = await fixtureGame();
    const bytes = readFileSync(path.join(dir, VISUAL_FIXTURE_SAMPLE_PATH));
    const referenceShots: VerifyReport["evidence"] = PROJECTS.map((project) => ({
      path: VISUAL_FIXTURE_SAMPLE_PATH,
      project,
      test: MANIFEST_CONTRACT_TEST_TITLE,
      name: MANIFEST_CONTRACT_EVIDENCE_NAME,
      sha256: sha256(bytes),
    }));
    const prepared = await prepareVisualEvidence(dir, reportWith(referenceShots));

    expect(prepared.visual?.sample.sha256).toBe(fixture.manifest.sample.sha256);
    expect(firstAsset(prepared).screenshots).toEqual([]);
    expect(firstAsset(prepared).status).toBe("unverified");
    expect(prepared.evidence.map((entry) => entry.path)).not.toContain(
      expect.stringContaining("manifest-assets"),
    );
  });

  it("rejects screenshots from a stale verify run, missing files and tampered bytes", async () => {
    const stale = await fixtureGame();
    const staleShots = makeShots(
      stale.dir,
      PROJECTS.map((project) => ({
        project,
        test: MANIFEST_CONTRACT_TEST_TITLE,
        name: MANIFEST_CONTRACT_EVIDENCE_NAME,
        shotRunId: "run-old",
      })),
    );
    const stalePrepared = await prepareVisualEvidence(stale.dir, reportWith(staleShots));
    expect(firstAsset(stalePrepared).screenshots).toEqual([]);
    expect(firstAsset(stalePrepared).status).toBe("unverified");

    const missing = await fixtureGame();
    const missingShots = manifestShots(missing.dir);
    rmSync(path.join(missing.dir, missingShots[0]?.path ?? ""), { force: true });
    const missingPrepared = await prepareVisualEvidence(missing.dir, reportWith(missingShots));
    expect(firstAsset(missingPrepared).projects).not.toContain("phone-portrait");

    const tampered = await fixtureGame();
    const tamperedShots = manifestShots(tampered.dir).map((entry, index) =>
      index === 0 ? { ...entry, sha256: "0".repeat(64) } : entry,
    );
    const tamperedPrepared = await prepareVisualEvidence(tampered.dir, reportWith(tamperedShots));
    expect(firstAsset(tamperedPrepared).projects).not.toContain("phone-portrait");
  });

  it("fails closed when the manifest is stale against the plan or the sample file is missing", async () => {
    const stale = await fixtureGame();
    const plan = JSON.parse(
      readFileSync(path.join(stale.dir, VISUAL_PLAN_RELATIVE_PATH), "utf8"),
    ) as { sample: { prompt: string } };
    plan.sample.prompt = "an edited prompt";
    writeFileSync(
      path.join(stale.dir, VISUAL_PLAN_RELATIVE_PATH),
      `${JSON.stringify(plan, null, 2)}\n`,
    );
    const stalePrepared = await prepareVisualEvidence(
      stale.dir,
      reportWith(manifestShots(stale.dir)),
    );
    expect(stalePrepared.visual?.validated).toBe(false);
    expect(stalePrepared.visual?.problems).toContain("planDigest does not match the visual plan");
    expect(stalePrepared.verdict).toBe("fail");

    const missing = await fixtureGame();
    const missingShots = manifestShots(missing.dir);
    rmSync(path.join(missing.dir, VISUAL_FIXTURE_SAMPLE_PATH));
    const missingPrepared = await prepareVisualEvidence(missing.dir, reportWith(missingShots));
    expect(missingPrepared.visual?.validated).toBe(false);
    expect(missingPrepared.visual?.problems.join("\n")).toContain("sample file is missing");
  });

  it("requires the full required asset id in a visual objective, not a substring inside another word", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    writeSpec(dir, "pipe-sourceful hiện cạnh xpipe-source trên màn hình chính");
    const prepared = await prepareVisualEvidence(dir, reportWith(manifestShots(dir)));

    expect(prepared.visual?.validated).toBe(false);
    expect(prepared.visual?.problems.join("\n")).toContain(
      'no objective with "verify": "visual" names required asset pipe-source as a full id',
    );
    expect(firstAsset(prepared).objectiveIds).toEqual([]);
  });

  it("leaves legacy games without a visual contract unchanged and sends the critic no visual fields", async () => {
    const dir = tempDir();
    const report = reportWith([]);
    const prepared = await prepareVisualEvidence(dir, report);

    expect(prepared.visual).toBeUndefined();
    expect(prepared.issues).toEqual([]);
    expect(prepared.verdict).toBe("pass");
    expect(visualCriticFields(prepared)).toEqual({});
  });
});

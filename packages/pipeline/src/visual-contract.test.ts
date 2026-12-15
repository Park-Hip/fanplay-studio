import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { sha256 } from "./hash.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  cropRegionToPixels,
  pngPathProblem,
  readPngDimensions,
  validateVisualManifest,
  validateVisualPlan,
  VISUAL_MANIFEST_RELATIVE_PATH,
  VISUAL_PLAN_RELATIVE_PATH,
  type VisualManifest,
  type VisualPlan,
} from "./visual-contract.ts";
import {
  createVisualFixture,
  VISUAL_FIXTURE_ASSET_PATH,
  VISUAL_FIXTURE_SAMPLE_PATH,
} from "./visual-fixture.ts";

const dirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-visual-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function readManifest(dir: string): VisualManifest {
  const raw: unknown = JSON.parse(
    readFileSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH), "utf8"),
  );
  return raw as VisualManifest;
}

function readPlan(dir: string): VisualPlan {
  const raw: unknown = JSON.parse(readFileSync(path.join(dir, VISUAL_PLAN_RELATIVE_PATH), "utf8"));
  return raw as VisualPlan;
}

/** First entry of a fixture list, which every fixture guarantees to exist. */
function firstAsset<T>(items: readonly T[]): T {
  const item = items[0];
  if (!item) throw new Error("fixture list is empty");
  return item;
}

function writeGameJson(dir: string, relative: string, value: unknown): void {
  writeFileSync(path.join(dir, relative), `${JSON.stringify(value, null, 2)}\n`);
}

async function fixturePlan(): Promise<VisualPlan> {
  return (await createVisualFixture(tempDir())).plan;
}

async function fixtureManifest(): Promise<VisualManifest> {
  return (await createVisualFixture(tempDir())).manifest;
}

describe("pngPathProblem", () => {
  it("accepts safe relative png paths", () => {
    expect(pngPathProblem("public/generated/pipe-source.png")).toBeUndefined();
    expect(pngPathProblem("art/reference/main.png")).toBeUndefined();
  });

  it("rejects traversal, absolute paths, drives, URLs and non-png files", () => {
    const cases: [unknown, string][] = [
      ["../escape.png", "traversal"],
      ["public/generated/../../escape.png", "traversal"],
      ["/etc/passwd.png", "absolute"],
      ["C:/games/escape.png", "drive"],
      ["https://example.com/a.png", "URL"],
      ["//example.com/a.png", "absolute"],
      ["art/a.jpg", ".png"],
      ["art\\a.png", "forward slashes"],
      ["art/a%2epng", "percent-encoding"],
      ["art//a.png", "empty path segments"],
      ["", "non-empty"],
      [42, "non-empty"],
    ];
    for (const [value, needle] of cases) {
      expect(pngPathProblem(value)).toContain(needle);
    }
  });
});

describe("readPngDimensions and cropRegionToPixels", () => {
  it("measures the real fixture PNGs by decoding them", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const sample = readFileSync(path.join(dir, VISUAL_FIXTURE_SAMPLE_PATH));
    const asset = readFileSync(path.join(dir, VISUAL_FIXTURE_ASSET_PATH));
    expect(sample.subarray(0, 8)).toEqual(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    await expect(readPngDimensions(sample)).resolves.toEqual({ width: 16, height: 12 });
    await expect(readPngDimensions(asset)).resolves.toEqual({ width: 8, height: 6 });
  });

  it("rejects non-PNG, header-only and truncated bytes", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const sample = readFileSync(path.join(dir, VISUAL_FIXTURE_SAMPLE_PATH));
    await expect(
      readPngDimensions(Buffer.from("not a png at all, just text")),
    ).resolves.toBeUndefined();
    await expect(readPngDimensions(Buffer.alloc(0))).resolves.toBeUndefined();
    // PNG signature + a complete IHDR chunk and nothing else: no image data at all.
    await expect(readPngDimensions(sample.subarray(0, 33))).resolves.toBeUndefined();
    await expect(
      readPngDimensions(sample.subarray(0, Math.floor(sample.length / 2))),
    ).resolves.toBeUndefined();
  });

  it("maps a normalized region to covering pixels inside the image", () => {
    expect(cropRegionToPixels({ x: 0.25, y: 0.25, width: 0.5, height: 0.5 }, 16, 12)).toEqual({
      x: 4,
      y: 3,
      width: 8,
      height: 6,
    });
    expect(cropRegionToPixels({ x: 0.26, y: 0.3, width: 0.3, height: 0.4 }, 16, 12)).toEqual({
      x: 4,
      y: 3,
      width: 5,
      height: 6,
    });
    expect(cropRegionToPixels({ x: 0.75, y: 0, width: 0.5, height: 0.5 }, 16, 12)).toBeUndefined();
  });
});

describe("computeVisualPlanDigest", () => {
  it("is stable under asset reordering and sensitive to prompt, role, appearance and region", async () => {
    const plan = await fixturePlan();
    const second = {
      id: "sprout",
      role: "goal plant",
      appearsIn: "main level, right edge",
      required: false,
      referenceRegion: { x: 0.75, y: 0.25, width: 0.25, height: 0.5 },
    };
    const withSecond = structuredClone(plan);
    withSecond.assets.push(second);
    const reordered = structuredClone(withSecond);
    reordered.assets.reverse();
    expect(computeVisualPlanDigest(reordered)).toBe(computeVisualPlanDigest(withSecond));

    const base = computeVisualPlanDigest(plan);
    const promptChanged = structuredClone(plan);
    promptChanged.sample.prompt = "a different prompt";
    expect(computeVisualPlanDigest(promptChanged)).not.toBe(base);

    const roleChanged = structuredClone(plan);
    firstAsset(roleChanged.assets).role = "a different role";
    expect(computeVisualPlanDigest(roleChanged)).not.toBe(base);

    const appearsChanged = structuredClone(plan);
    firstAsset(appearsChanged.assets).appearsIn = "somewhere else";
    expect(computeVisualPlanDigest(appearsChanged)).not.toBe(base);

    const regionChanged = structuredClone(plan);
    firstAsset(regionChanged.assets).referenceRegion = { x: 0, y: 0.25, width: 0.5, height: 0.5 };
    expect(computeVisualPlanDigest(regionChanged)).not.toBe(base);
  });
});

describe("validateVisualPlan", () => {
  it("accepts the fixture plan", async () => {
    expect(validateVisualPlan(await fixturePlan()).problems).toEqual([]);
  });

  it("blocks duplicate ids across the sample and assets", async () => {
    const plan = structuredClone(await fixturePlan());
    plan.assets.push(structuredClone(firstAsset(plan.assets)));
    const duplicateAsset = structuredClone(plan);
    expect(validateVisualPlan(plan).problems).toContain("assets[1].id pipe-source is duplicated");
    const sampleIdClash = structuredClone(duplicateAsset);
    firstAsset(sampleIdClash.assets).id = sampleIdClash.sample.id;
    expect(validateVisualPlan(sampleIdClash).problems).toContain(
      "assets[0].id main-level is duplicated",
    );
  });

  it("blocks regions outside the sample and plans without a required asset", async () => {
    const plan = structuredClone(await fixturePlan());
    const asset = firstAsset(plan.assets);
    asset.referenceRegion = { x: 0.75, y: 0.5, width: 0.5, height: 0.75 };
    asset.required = false;
    const { problems } = validateVisualPlan(plan);
    expect(problems).toContain(
      "assets[0].referenceRegion extends past the right edge (x + width must be at most 1)",
    );
    expect(problems).toContain(
      "assets[0].referenceRegion extends past the bottom edge (y + height must be at most 1)",
    );
    expect(problems).toContain('at least one asset must have "required": true');
  });

  it("blocks an unsafe sample path and an unknown schema version", async () => {
    const plan = structuredClone(await fixturePlan());
    plan.sample.path = "https://example.com/mockup.png";
    const badVersion = { ...structuredClone(plan), schemaVersion: 2 };
    expect(validateVisualPlan(badVersion).problems).toContain("schemaVersion must be 1");
    expect(validateVisualPlan(plan).problems.join("\n")).toContain("URL");
  });

  it("keeps the sample inside the art namespace and off the contract files", async () => {
    const plan = structuredClone(await fixturePlan());
    plan.sample.path = "design/mockup-main.png";
    expect(validateVisualPlan(plan).problems).toContain(
      "sample.path must be under art/: design/mockup-main.png",
    );
    plan.sample.path = VISUAL_MANIFEST_RELATIVE_PATH;
    const problems = validateVisualPlan(plan).problems;
    expect(problems).toContain(
      `sample.path must not overwrite a contract file: ${VISUAL_MANIFEST_RELATIVE_PATH}`,
    );
    expect(problems.join("\n")).toContain("must be under art/");
  });
});

describe("validateVisualManifest", () => {
  it("accepts the fixture manifest", async () => {
    expect(validateVisualManifest(await fixtureManifest()).problems).toEqual([]);
  });

  it("blocks duplicate ids, duplicate paths and malformed hashes", async () => {
    const manifest = structuredClone(await fixtureManifest());
    const asset = firstAsset(manifest.assets);
    asset.id = manifest.sample.id;
    asset.sha256 = "not-a-hash";
    manifest.planDigest = "also-not-a-hash";
    const { problems } = validateVisualManifest(manifest);
    expect(problems).toContain("assets[0].id main-level is duplicated");
    expect(problems).toContain("assets[0].sha256 must be a lowercase hex SHA-256");
    expect(problems).toContain("planDigest must be a lowercase hex SHA-256");

    const pathClash = structuredClone(await fixtureManifest());
    firstAsset(pathClash.assets).path = pathClash.sample.path;
    expect(validateVisualManifest(pathClash).problems).toContain(
      `assets[0].path ${pathClash.sample.path} is duplicated`,
    );
  });

  it("blocks traversal and URL paths", async () => {
    const manifest = structuredClone(await fixtureManifest());
    const asset = firstAsset(manifest.assets);
    asset.path = "../outside.png";
    expect(validateVisualManifest(manifest).problems.join("\n")).toContain("traversal");
    asset.path = "https://example.com/pipe.png";
    expect(validateVisualManifest(manifest).problems.join("\n")).toContain("URL");
  });

  it("keeps runtime assets at public/generated/<id>.png and the sample under art/", async () => {
    const manifest = structuredClone(await fixtureManifest());
    const asset = firstAsset(manifest.assets);
    asset.path = "assets/pipe-source.png";
    expect(validateVisualManifest(manifest).problems).toContain(
      "assets[0].path must be public/generated/pipe-source.png: assets/pipe-source.png",
    );
    asset.path = "public/generated/other.png";
    expect(validateVisualManifest(manifest).problems).toContain(
      "assets[0].path must be public/generated/pipe-source.png: public/generated/other.png",
    );
    asset.path = VISUAL_FIXTURE_ASSET_PATH;
    manifest.sample.path = "design/main.png";
    expect(validateVisualManifest(manifest).problems).toContain(
      "sample.path must be under art/: design/main.png",
    );
  });
});

describe("checkVisualContract", () => {
  it("leaves legacy games without a visual plan unchecked, as before", async () => {
    const result = await checkVisualContract(tempDir());
    expect(result.present).toBe(false);
    expect(result.problems).toEqual([]);
    expect(result.plan).toBeUndefined();
    expect(result.manifest).toBeUndefined();
  });

  it("accepts the real fixture built in a temporary directory", async () => {
    const dir = tempDir();
    const fixture = await createVisualFixture(dir);
    const result = await checkVisualContract(dir);
    expect(result.present).toBe(true);
    expect(result.problems).toEqual([]);
    expect(result.plan).toEqual(fixture.plan);
    expect(result.manifest).toEqual(fixture.manifest);
  });

  it("fails when only one half of the contract exists", async () => {
    const planOnly = tempDir();
    await createVisualFixture(planOnly);
    rmSync(path.join(planOnly, VISUAL_MANIFEST_RELATIVE_PATH));
    expect((await checkVisualContract(planOnly)).problems).toContain(
      `${VISUAL_PLAN_RELATIVE_PATH} exists but ${VISUAL_MANIFEST_RELATIVE_PATH} is missing`,
    );

    const manifestOnly = tempDir();
    await createVisualFixture(manifestOnly);
    rmSync(path.join(manifestOnly, VISUAL_PLAN_RELATIVE_PATH));
    expect((await checkVisualContract(manifestOnly)).problems).toContain(
      `${VISUAL_MANIFEST_RELATIVE_PATH} exists but ${VISUAL_PLAN_RELATIVE_PATH} is missing`,
    );
  });

  it("blocks missing sample and asset files", async () => {
    const missingAsset = tempDir();
    await createVisualFixture(missingAsset);
    rmSync(path.join(missingAsset, VISUAL_FIXTURE_ASSET_PATH));
    expect((await checkVisualContract(missingAsset)).problems).toContain(
      `assets pipe-source file is missing: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );

    const missingSample = tempDir();
    await createVisualFixture(missingSample);
    rmSync(path.join(missingSample, VISUAL_FIXTURE_SAMPLE_PATH));
    expect((await checkVisualContract(missingSample)).problems).toContain(
      `sample file is missing: ${VISUAL_FIXTURE_SAMPLE_PATH}`,
    );
  });

  it("blocks wrong declared sizes and wrong declared hashes", async () => {
    const wrongSize = tempDir();
    await createVisualFixture(wrongSize);
    const sizeManifest = readManifest(wrongSize);
    firstAsset(sizeManifest.assets).width = 9;
    writeGameJson(wrongSize, VISUAL_MANIFEST_RELATIVE_PATH, sizeManifest);
    expect((await checkVisualContract(wrongSize)).problems).toContain(
      `assets pipe-source declares 9x6 but PNG is 8x6: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );

    const wrongHash = tempDir();
    await createVisualFixture(wrongHash);
    const hashManifest = readManifest(wrongHash);
    firstAsset(hashManifest.assets).sha256 = "0".repeat(64);
    writeGameJson(wrongHash, VISUAL_MANIFEST_RELATIVE_PATH, hashManifest);
    expect((await checkVisualContract(wrongHash)).problems).toContain(
      `assets pipe-source sha256 does not match the file bytes: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );
  });

  it("blocks a different decodable PNG whose bytes no longer match the manifest hash", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const other = await sharp(path.join(dir, VISUAL_FIXTURE_SAMPLE_PATH))
      .extract({ left: 0, top: 0, width: 8, height: 6 })
      .png()
      .toBuffer();
    writeFileSync(path.join(dir, VISUAL_FIXTURE_ASSET_PATH), other);
    expect((await checkVisualContract(dir)).problems).toContain(
      `assets pipe-source sha256 does not match the file bytes: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );
  });

  it("blocks a header-only PNG even when the manifest hash matches the broken bytes", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const headerOnly = readFileSync(path.join(dir, VISUAL_FIXTURE_SAMPLE_PATH)).subarray(0, 33);
    writeFileSync(path.join(dir, VISUAL_FIXTURE_ASSET_PATH), headerOnly);
    const manifest = readManifest(dir);
    firstAsset(manifest.assets).sha256 = sha256(headerOnly);
    writeGameJson(dir, VISUAL_MANIFEST_RELATIVE_PATH, manifest);
    expect((await checkVisualContract(dir)).problems).toContain(
      `assets pipe-source file is not a decodable PNG: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );
  });

  it("blocks a truncated PNG even when the manifest hash matches the broken bytes", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const whole = readFileSync(path.join(dir, VISUAL_FIXTURE_ASSET_PATH));
    const broken = whole.subarray(0, Math.floor(whole.length / 2));
    writeFileSync(path.join(dir, VISUAL_FIXTURE_ASSET_PATH), broken);
    const manifest = readManifest(dir);
    firstAsset(manifest.assets).sha256 = sha256(broken);
    writeGameJson(dir, VISUAL_MANIFEST_RELATIVE_PATH, manifest);
    expect((await checkVisualContract(dir)).problems).toContain(
      `assets pipe-source file is not a decodable PNG: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );
  });

  it("blocks a non-PNG file even when its hash is declared honestly", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const text = Buffer.from("this is not a png");
    writeFileSync(path.join(dir, VISUAL_FIXTURE_ASSET_PATH), text);
    const manifest = readManifest(dir);
    firstAsset(manifest.assets).sha256 = sha256(text);
    writeGameJson(dir, VISUAL_MANIFEST_RELATIVE_PATH, manifest);
    expect((await checkVisualContract(dir)).problems).toContain(
      `assets pipe-source file is not a decodable PNG: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );
  });

  it("rejects a stale manifest after the plan prompt changes, with images untouched", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const plan = readPlan(dir);
    plan.sample.prompt = "an edited prompt";
    writeGameJson(dir, VISUAL_PLAN_RELATIVE_PATH, plan);
    expect((await checkVisualContract(dir)).problems).toContain(
      "planDigest does not match the visual plan",
    );
  });

  it("rejects a stale manifest after role or appearsIn changes, with images untouched", async () => {
    const roleDir = tempDir();
    await createVisualFixture(roleDir);
    const rolePlan = readPlan(roleDir);
    firstAsset(rolePlan.assets).role = "a different role";
    writeGameJson(roleDir, VISUAL_PLAN_RELATIVE_PATH, rolePlan);
    expect((await checkVisualContract(roleDir)).problems).toContain(
      "planDigest does not match the visual plan",
    );

    const appearsDir = tempDir();
    await createVisualFixture(appearsDir);
    const appearsPlan = readPlan(appearsDir);
    firstAsset(appearsPlan.assets).appearsIn = "somewhere else entirely";
    writeGameJson(appearsDir, VISUAL_PLAN_RELATIVE_PATH, appearsPlan);
    expect((await checkVisualContract(appearsDir)).problems).toContain(
      "planDigest does not match the visual plan",
    );
  });

  it("blocks a manifest asset that the plan does not declare, and a missing required asset", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const manifest = readManifest(dir);
    const asset = firstAsset(manifest.assets);
    asset.id = "unknown-asset";
    asset.path = "public/generated/unknown-asset.png";
    writeGameJson(dir, VISUAL_MANIFEST_RELATIVE_PATH, manifest);
    const problems = (await checkVisualContract(dir)).problems;
    expect(problems).toContain("assets unknown-asset is not in the visual plan");
    expect(problems).toContain("required asset pipe-source is missing from the visual manifest");
  });

  it("blocks a source reference that does not match the plan region or sample hash", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const manifest = readManifest(dir);
    const asset = firstAsset(manifest.assets);
    asset.source.referenceRegion = { x: 0.25, y: 0.25, width: 0.6, height: 0.5 };
    asset.source.sampleSha256 = "1".repeat(64);
    writeGameJson(dir, VISUAL_MANIFEST_RELATIVE_PATH, manifest);
    const problems = (await checkVisualContract(dir)).problems;
    expect(problems).toContain(
      "assets pipe-source.source.referenceRegion does not match the plan region",
    );
    expect(problems).toContain(
      "assets pipe-source.source.sampleSha256 does not match the manifest sample sha256",
    );
  });

  it("blocks a manifest sample that does not match the plan sample", async () => {
    const dir = tempDir();
    await createVisualFixture(dir);
    const manifest = readManifest(dir);
    manifest.sample.id = "other-scene";
    writeGameJson(dir, VISUAL_MANIFEST_RELATIVE_PATH, manifest);
    expect((await checkVisualContract(dir)).problems).toContain(
      "sample.id other-scene does not match the plan sample id main-level",
    );
  });
});

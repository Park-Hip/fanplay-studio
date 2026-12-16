import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  mkdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import { sha256 } from "./hash.ts";
import type { ImageGenerationClient } from "./image-cloudflare.ts";
import {
  changedAssetIds,
  generateProductionAssets,
  generateProductionSample,
  inspectProductionAssets,
  ProductionAssetsError,
  refinedPlanProblems,
  removedAssetIds,
  samplePlanChanged,
  type ProductionSample,
} from "./production-assets.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  VISUAL_MANIFEST_RELATIVE_PATH,
  type VisualPlan,
} from "./visual-contract.ts";

const dirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-production-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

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

const PLAN: VisualPlan = {
  schemaVersion: 1,
  sample: {
    id: "main-level",
    path: "art/reference/main.png",
    width: 320,
    height: 256,
    prompt: "Flat 2D puzzle board: a lamp on the left and a sprout on the right, no text.",
  },
  assets: [
    {
      id: "lamp",
      role: "lamp the player rotates",
      appearsIn: "main level, left third",
      required: true,
      referenceRegion: { x: 0.05, y: 0.25, width: 0.25, height: 0.5 },
    },
    {
      id: "sprout",
      role: "sprout the light must reach",
      appearsIn: "main level, right third",
      required: true,
      referenceRegion: { x: 0.7, y: 0.25, width: 0.25, height: 0.5 },
    },
  ],
};

function fakeClient(failOnCall: number): ImageGenerationClient & { calls: number } {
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
        requestId: `fake-${String(client.calls)}`,
      };
    },
  };
  return client;
}

async function sampleFor(dir: string, client: ImageGenerationClient): Promise<ProductionSample> {
  return generateProductionSample(dir, PLAN, client);
}

function writePlan(dir: string): void {
  mkdirSync(path.join(dir, "design"), { recursive: true });
  writeFileSync(path.join(dir, "design/visual-plan.json"), JSON.stringify(PLAN));
}

describe("generateProductionAssets", () => {
  it("publishes a checked manifest for a general plan", async () => {
    const dir = tempDir();
    writePlan(dir);
    const client = fakeClient(0);
    const sample = await sampleFor(dir, client);
    expect(sample.width).toBe(320);
    expect(existsSync(path.join(dir, PLAN.sample.path))).toBe(true);

    const result = await generateProductionAssets(dir, PLAN, sample, client, {
      width: 512,
      height: 512,
    });

    expect(client.calls).toBe(3);
    expect(result.requestIds).toEqual(["fake-2", "fake-3"]);
    expect(result.manifest.planDigest).toBe(computeVisualPlanDigest(PLAN));
    expect(result.manifest.assets.map((asset) => asset.id)).toEqual(["lamp", "sprout"]);
    expect(result.assets.every((asset) => asset.width === 512 && asset.height === 512)).toBe(true);
    for (const asset of PLAN.assets) {
      const bytes = readFileSync(path.join(dir, "public/generated", `${asset.id}.png`));
      expect(sha256(bytes)).toBe(
        result.manifest.assets.find((entry) => entry.id === asset.id)?.sha256,
      );
      expect(existsSync(path.join(dir, "art/crops", `${asset.id}.png`))).toBe(true);
    }
    const contract = await checkVisualContract(dir);
    expect(contract.present).toBe(true);
    expect(contract.problems).toEqual([]);
  });

  it("publishes no manifest and no runtime assets when an asset call fails", async () => {
    const dir = tempDir();
    writePlan(dir);
    const failing = fakeClient(2);
    const sampleClient = fakeClient(0);
    const sample = await sampleFor(dir, sampleClient);
    await expect(
      generateProductionAssets(dir, PLAN, sample, failing, { width: 512, height: 512 }),
    ).rejects.toMatchObject({ phase: "asset", assetId: "sprout" });

    expect(existsSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH))).toBe(false);
    expect(existsSync(path.join(dir, "public/generated/lamp.png"))).toBe(false);
    expect(existsSync(path.join(dir, "public/generated/sprout.png"))).toBe(false);
    expect(existsSync(path.join(dir, "art/crops/lamp.png"))).toBe(false);
    const contract = await checkVisualContract(dir);
    expect(contract.problems.join("\n")).toContain("is missing");
  });

  it("fails the sample phase without writing a sample when the provider fails", async () => {
    const dir = tempDir();
    const client = fakeClient(1);
    await expect(generateProductionSample(dir, PLAN, client)).rejects.toBeInstanceOf(
      ProductionAssetsError,
    );
    await expect(generateProductionSample(dir, PLAN, fakeClient(1))).rejects.toMatchObject({
      phase: "sample",
    });
    expect(existsSync(path.join(dir, PLAN.sample.path))).toBe(false);
    expect(existsSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH))).toBe(false);
  });

  it("rejects a symlinked art directory instead of writing through it", async () => {
    const dir = tempDir();
    const outside = tempDir();
    mkdirSync(path.join(dir, "art"), { recursive: true });
    rmSync(path.join(dir, "art"), { recursive: true, force: true });
    symlinkSync(outside, path.join(dir, "art"), "junction");
    const client = fakeClient(0);
    await expect(generateProductionSample(dir, PLAN, client)).rejects.toMatchObject({
      phase: "sample",
    });
    expect(existsSync(path.join(outside, "reference"))).toBe(false);
  });

  it("rejects a sample file changed after it was measured", async () => {
    const dir = tempDir();
    const client = fakeClient(0);
    const sample = await sampleFor(dir, client);
    writeFileSync(path.join(dir, PLAN.sample.path), await solidPng(319, 256));
    await expect(
      generateProductionAssets(dir, PLAN, sample, client, { width: 512, height: 512 }),
    ).rejects.toMatchObject({ phase: "validation" });
    expect(existsSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH))).toBe(false);
  });
});

describe("selective production asset regeneration", () => {
  it("classifies sample and asset plan changes without touching unrelated assets", () => {
    const prompted = structuredClone(PLAN);
    prompted.sample.prompt = "a new sample prompt";
    expect(samplePlanChanged(PLAN, prompted)).toBe(true);

    const regionChanged = structuredClone(PLAN);
    const lamp = regionChanged.assets[0];
    if (!lamp) throw new Error("fixture asset missing");
    lamp.referenceRegion = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    expect(samplePlanChanged(PLAN, regionChanged)).toBe(false);
    expect(changedAssetIds(PLAN, regionChanged)).toEqual(["lamp"]);

    const roleChanged = structuredClone(PLAN);
    const sprout = roleChanged.assets[1];
    if (!sprout) throw new Error("fixture asset missing");
    sprout.role = "a different sprout role";
    expect(changedAssetIds(PLAN, roleChanged)).toEqual(["sprout"]);

    const shrunk = structuredClone(PLAN);
    shrunk.assets = shrunk.assets.slice(0, 1);
    expect(removedAssetIds(PLAN, shrunk)).toEqual(["sprout"]);
    expect(changedAssetIds(PLAN, shrunk)).toEqual([]);
  });

  it("regenerates only the tampered asset and reseals the manifest from measured files", async () => {
    const dir = tempDir();
    writePlan(dir);
    const client = fakeClient(0);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, client, {
      width: 512,
      height: 512,
    });
    const callsAfterFirst = client.calls;
    writeFileSync(path.join(dir, "public/generated/lamp.png"), "tampered bytes");

    const inspection = await inspectProductionAssets(dir, PLAN, sample, first.manifest);
    expect(inspection).toMatchObject({
      sampleHealthy: true,
      unhealthyAssetIds: ["lamp"],
      missingCropIds: [],
    });

    const repaired = await generateProductionAssets(
      dir,
      PLAN,
      sample,
      client,
      {
        width: 512,
        height: 512,
      },
      { onlyAssetIds: [], previousManifest: first.manifest },
    );

    expect(client.calls).toBe(callsAfterFirst + 1);
    expect(repaired.requestIds).toHaveLength(1);
    expect(repaired.manifest.sample.sha256).toBe(first.manifest.sample.sha256);
    expect(repaired.manifest.assets.find((asset) => asset.id === "sprout")?.sha256).toBe(
      first.manifest.assets.find((asset) => asset.id === "sprout")?.sha256,
    );
    expect(repaired.manifest.assets.find((asset) => asset.id === "lamp")?.sha256).toBe(
      first.manifest.assets.find((asset) => asset.id === "lamp")?.sha256,
    );
    for (const asset of repaired.manifest.assets) {
      expect(sha256(readFileSync(path.join(dir, asset.path)))).toBe(asset.sha256);
    }
    expect((await checkVisualContract(dir)).problems).toEqual([]);
  });

  it("restores a missing crop locally with zero image API calls", async () => {
    const dir = tempDir();
    writePlan(dir);
    const client = fakeClient(0);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, client, {
      width: 512,
      height: 512,
    });
    const callsAfterFirst = client.calls;
    rmSync(path.join(dir, "art/crops/sprout.png"));

    const inspection = await inspectProductionAssets(dir, PLAN, sample, first.manifest);
    expect(inspection.missingCropIds).toEqual(["sprout"]);
    expect(inspection.unhealthyAssetIds).toEqual([]);

    const repaired = await generateProductionAssets(
      dir,
      PLAN,
      sample,
      client,
      {
        width: 512,
        height: 512,
      },
      { onlyAssetIds: [], previousManifest: first.manifest },
    );

    expect(client.calls).toBe(callsAfterFirst);
    expect(existsSync(path.join(dir, "art/crops/sprout.png"))).toBe(true);
    expect(repaired.manifest.assets.map((asset) => asset.sha256)).toEqual(
      first.manifest.assets.map((asset) => asset.sha256),
    );
  });

  it("reseals a deleted manifest from measured sample and asset files with zero API calls", async () => {
    const dir = tempDir();
    writePlan(dir);
    const client = fakeClient(0);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, client, {
      width: 512,
      height: 512,
    });
    const manifestBefore = readFileSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH), "utf8");
    rmSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH));
    const callsAfterFirst = client.calls;

    await generateProductionAssets(
      dir,
      PLAN,
      sample,
      client,
      {
        width: 512,
        height: 512,
      },
      { onlyAssetIds: [], previousManifest: first.manifest },
    );

    expect(client.calls).toBe(callsAfterFirst);
    expect(readFileSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH), "utf8")).toBe(
      manifestBefore,
    );
  });

  it("leaves the previous manifest untouched when a selective regeneration call fails", async () => {
    const dir = tempDir();
    writePlan(dir);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, fakeClient(0), {
      width: 512,
      height: 512,
    });
    const manifestBefore = readFileSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH), "utf8");
    writeFileSync(path.join(dir, "public/generated/lamp.png"), "tampered bytes");

    await expect(
      generateProductionAssets(
        dir,
        PLAN,
        sample,
        fakeClient(1),
        {
          width: 512,
          height: 512,
        },
        { onlyAssetIds: ["lamp"], previousManifest: first.manifest },
      ),
    ).rejects.toMatchObject({ phase: "asset", assetId: "lamp" });

    expect(readFileSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH), "utf8")).toBe(
      manifestBefore,
    );
    expect(sha256(readFileSync(path.join(dir, "public/generated/sprout.png")))).toBe(
      first.manifest.assets.find((asset) => asset.id === "sprout")?.sha256,
    );
  });

  it("reports every asset unhealthy when the requested output size differs from the sealed PNGs", async () => {
    const dir = tempDir();
    writePlan(dir);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, fakeClient(0), {
      width: 512,
      height: 512,
    });

    const inspection = await inspectProductionAssets(dir, PLAN, sample, first.manifest, {
      width: 256,
      height: 256,
    });
    expect(inspection.sampleHealthy).toBe(true);
    expect(inspection.unhealthyAssetIds).toEqual(["lamp", "sprout"]);
  });

  it("rejects a selective regeneration request naming an unknown asset id", async () => {
    const dir = tempDir();
    writePlan(dir);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, fakeClient(0), {
      width: 512,
      height: 512,
    });

    await expect(
      generateProductionAssets(
        dir,
        PLAN,
        sample,
        fakeClient(0),
        {
          width: 512,
          height: 512,
        },
        { onlyAssetIds: ["ghost"], previousManifest: first.manifest },
      ),
    ).rejects.toMatchObject({ phase: "validation" });
    expect(existsSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH))).toBe(true);
  });

  it("reports a missing sample as unhealthy so the caller regenerates the sample", async () => {
    const dir = tempDir();
    writePlan(dir);
    const sample = await sampleFor(dir, fakeClient(0));
    const first = await generateProductionAssets(dir, PLAN, sample, fakeClient(0), {
      width: 512,
      height: 512,
    });
    rmSync(path.join(dir, PLAN.sample.path));

    const inspection = await inspectProductionAssets(dir, PLAN, sample, first.manifest);
    expect(inspection.sampleHealthy).toBe(false);
    expect(inspection.unhealthyAssetIds).toEqual(["lamp", "sprout"]);
  });
});

describe("refinedPlanProblems", () => {
  it("allows region changes and reports every frozen field change", () => {
    const refined = structuredClone(PLAN);
    const first = refined.assets[0];
    if (!first) throw new Error("fixture asset missing");
    first.referenceRegion = { x: 0.1, y: 0.2, width: 0.3, height: 0.4 };
    expect(refinedPlanProblems(PLAN, refined)).toEqual([]);

    const changed = structuredClone(refined);
    changed.sample.prompt = "a different prompt";
    const second = changed.assets[1];
    if (!second) throw new Error("fixture asset missing");
    second.role = "a different role";
    const problems = refinedPlanProblems(PLAN, changed);
    expect(problems.join("\n")).toContain("sample.prompt is frozen");
    expect(problems.join("\n")).toContain("assets[1].role (sprout) is frozen");
  });
});

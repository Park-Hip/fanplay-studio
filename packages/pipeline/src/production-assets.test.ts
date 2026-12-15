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
  generateProductionAssets,
  generateProductionSample,
  ProductionAssetsError,
  refinedPlanProblems,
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

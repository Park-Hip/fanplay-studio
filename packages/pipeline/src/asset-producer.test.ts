import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterEach, describe, expect, it } from "vitest";
import {
  ASSET_SMOKE_ASSET_ID,
  ASSET_SMOKE_ASSET_PATH,
  ASSET_SMOKE_CROP_PATH,
  ASSET_SMOKE_PLAN,
  ASSET_SMOKE_SAMPLE_PATH,
  blockedAssetSmokeReport,
  fitReferencePng,
  runAssetSmoke,
  unexpectedAssetSmokeReport,
} from "./asset-producer.ts";
import { sha256 } from "./hash.ts";
import {
  createCloudflareFluxClient,
  type ImageTransport,
  type ImageTransportRequest,
} from "./image-cloudflare.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  cropRegionToPixels,
  readPngDimensions,
  VISUAL_MANIFEST_RELATIVE_PATH,
  VISUAL_PLAN_RELATIVE_PATH,
  type VisualManifest,
} from "./visual-contract.ts";

const dirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-assets-"));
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

function successBody(imageBase64: string): string {
  return JSON.stringify({
    success: true,
    errors: [],
    messages: [],
    result: { image: imageBase64 },
  });
}

function failureBody(): string {
  return JSON.stringify({
    success: false,
    errors: [{ code: 5001, message: "simulated provider outage" }],
    result: null,
  });
}

interface FakeProvider {
  transport: ImageTransport;
  requests: ImageTransportRequest[];
}

/**
 * Offline fake provider behind the real adapter. `failOnCall` is the 1-based
 * request number that should fail; 0 means every request succeeds.
 */
function fakeProvider(failOnCall: number): FakeProvider {
  const requests: ImageTransportRequest[] = [];
  const transport: ImageTransport = async (request) => {
    requests.push(request);
    if (requests.length === failOnCall) {
      return { status: 500, bodyText: failureBody(), headers: { "cf-ray": "fake-ray-fail" } };
    }
    const width = Number(request.body.get("width"));
    const height = Number(request.body.get("height"));
    const png = await solidPng(width, height);
    return {
      status: 200,
      bodyText: successBody(png.toString("base64")),
      headers: { "cf-ray": `fake-ray-${String(requests.length)}` },
    };
  };
  return { transport, requests };
}

function clientFor(provider: FakeProvider) {
  return createCloudflareFluxClient({
    accountId: "test-account",
    apiToken: "test-token",
    transport: provider.transport,
  });
}

async function assertReferenceBelow512(request: ImageTransportRequest): Promise<void> {
  const entry = request.body.get("input_image_0");
  if (entry === null || typeof entry === "string") {
    throw new Error("asset request must carry a binary input_image_0");
  }
  const dimensions = await readPngDimensions(Buffer.from(await entry.arrayBuffer()));
  if (!dimensions) throw new Error("reference image sent to the provider is not PNG");
  expect(dimensions.width).toBeLessThan(512);
  expect(dimensions.height).toBeLessThan(512);
}

describe("runAssetSmoke with a fake provider", () => {
  it("runs two sequential calls and writes contract-passing artifacts", async () => {
    const dir = tempDir();
    const provider = fakeProvider(0);
    const report = await runAssetSmoke(dir, clientFor(provider));

    expect(report.status).toBe("passed");
    expect(report.model).toBe("@cf/black-forest-labs/flux-2-klein-4b");
    expect(report.callsSucceeded).toBe(2);
    expect(report.callsFailed).toBe(0);
    expect(report.requestIds).toEqual(["fake-ray-1", "fake-ray-2"]);
    expect(report.error).toBeNull();
    expect(report.contract).toEqual({ present: true, problems: [] });

    expect(provider.requests).toHaveLength(2);
    const sampleRequest = provider.requests[0];
    const assetRequest = provider.requests[1];
    if (!sampleRequest || !assetRequest)
      throw new Error("fake provider did not receive both calls");
    expect(sampleRequest.body.get("width")).toBe("768");
    expect(sampleRequest.body.get("height")).toBe("1024");
    expect(sampleRequest.body.get("input_image_0")).toBeNull();
    expect(assetRequest.body.get("width")).toBe("512");
    expect(assetRequest.body.get("height")).toBe("512");
    await assertReferenceBelow512(assetRequest);

    const plan = JSON.parse(
      readFileSync(path.join(dir, VISUAL_PLAN_RELATIVE_PATH), "utf8"),
    ) as unknown;
    expect(plan).toEqual(ASSET_SMOKE_PLAN);

    const sampleBytes = readFileSync(path.join(dir, ASSET_SMOKE_SAMPLE_PATH));
    const cropBytes = readFileSync(path.join(dir, ASSET_SMOKE_CROP_PATH));
    const assetBytes = readFileSync(path.join(dir, ASSET_SMOKE_ASSET_PATH));
    const plannedAsset = ASSET_SMOKE_PLAN.assets[0];
    if (!plannedAsset) throw new Error("smoke plan has no asset");
    const expectedCrop = cropRegionToPixels(plannedAsset.referenceRegion, 768, 1024);
    if (!expectedCrop) throw new Error("smoke region does not map inside the sample");

    expect(report.sample).toEqual({
      path: ASSET_SMOKE_SAMPLE_PATH,
      width: 768,
      height: 1024,
      sha256: sha256(sampleBytes),
    });
    expect(report.crop?.path).toBe(ASSET_SMOKE_CROP_PATH);
    expect(report.crop?.width).toBe(expectedCrop.width);
    expect(report.crop?.height).toBe(expectedCrop.height);
    expect(report.crop?.sha256).toBe(sha256(cropBytes));
    expect(report.crop?.referenceWidth).toBeLessThan(512);
    expect(report.crop?.referenceHeight).toBeLessThan(512);
    expect(report.assets).toEqual([
      {
        id: ASSET_SMOKE_ASSET_ID,
        path: ASSET_SMOKE_ASSET_PATH,
        width: 512,
        height: 512,
        sha256: sha256(assetBytes),
      },
    ]);
    expect(report.source).toEqual({
      sampleId: ASSET_SMOKE_PLAN.sample.id,
      sampleSha256: sha256(sampleBytes),
      referenceRegion: plannedAsset.referenceRegion,
    });

    const manifest = JSON.parse(
      readFileSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH), "utf8"),
    ) as VisualManifest;
    expect(manifest.planDigest).toBe(computeVisualPlanDigest(ASSET_SMOKE_PLAN));
    expect(manifest.sample.sha256).toBe(sha256(sampleBytes));
    expect(manifest.assets[0]?.source.sampleSha256).toBe(sha256(sampleBytes));

    const contract = await checkVisualContract(dir);
    expect(contract.present).toBe(true);
    expect(contract.problems).toEqual([]);
  });

  it("never calls the second request when the sample request fails", async () => {
    const dir = tempDir();
    const provider = fakeProvider(1);
    const report = await runAssetSmoke(dir, clientFor(provider));

    expect(report.status).toBe("failed");
    expect(provider.requests).toHaveLength(1);
    expect(report.callsSucceeded).toBe(0);
    expect(report.callsFailed).toBe(1);
    expect(report.calls[1]?.attempted).toBe(false);
    expect(report.requestIds).toEqual(["fake-ray-fail"]);
    expect(report.error).toContain("sample request failed");
    expect(report.error).toContain("simulated provider outage");
    expect(existsSync(path.join(dir, VISUAL_PLAN_RELATIVE_PATH))).toBe(true);
    expect(existsSync(path.join(dir, ASSET_SMOKE_SAMPLE_PATH))).toBe(false);
    expect(existsSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH))).toBe(false);
    expect(report.contract?.present).toBe(true);
    expect(report.contract?.problems.join("\n")).toContain("is missing");
  });

  it("keeps the sample and crop but writes no manifest when the asset request fails", async () => {
    const dir = tempDir();
    const provider = fakeProvider(2);
    const report = await runAssetSmoke(dir, clientFor(provider));

    expect(report.status).toBe("failed");
    expect(provider.requests).toHaveLength(2);
    expect(report.callsSucceeded).toBe(1);
    expect(report.callsFailed).toBe(1);
    expect(report.error).toContain("asset request failed");
    expect(report.error).toContain("simulated provider outage");
    expect(report.sample?.sha256).toBe(
      sha256(readFileSync(path.join(dir, ASSET_SMOKE_SAMPLE_PATH))),
    );
    expect(report.crop?.sha256).toBe(sha256(readFileSync(path.join(dir, ASSET_SMOKE_CROP_PATH))));
    expect(report.assets).toEqual([]);
    expect(report.source).toBeNull();
    expect(existsSync(path.join(dir, ASSET_SMOKE_ASSET_PATH))).toBe(false);
    expect(existsSync(path.join(dir, VISUAL_MANIFEST_RELATIVE_PATH))).toBe(false);
  });
});

describe("fitReferencePng", () => {
  it("returns a small crop unchanged", async () => {
    const crop = await solidPng(120, 80);
    const fitted = await fitReferencePng(crop);
    expect(fitted.resized).toBe(false);
    expect(fitted.width).toBe(120);
    expect(fitted.height).toBe(80);
    expect(fitted.png.equals(crop)).toBe(true);
  });

  it("resizes a large crop inside 511x511 preserving aspect ratio", async () => {
    const crop = await solidPng(800, 400);
    const fitted = await fitReferencePng(crop);
    expect(fitted.resized).toBe(true);
    expect(fitted.width).toBe(511);
    expect(fitted.height).toBeLessThanOrEqual(511);
    expect(fitted.height).toBeGreaterThan(200);
    await expect(readPngDimensions(fitted.png)).resolves.toEqual({
      width: fitted.width,
      height: fitted.height,
    });
  });
});

describe("asset smoke report count honesty", () => {
  it("keeps known zero counts for a run blocked before the provider", () => {
    const report = blockedAssetSmokeReport("2026-12-15T00:00:00.000Z", "BLOCKED: missing secrets");
    expect(report.status).toBe("blocked");
    expect(report.callsSucceeded).toBe(0);
    expect(report.callsFailed).toBe(0);
    expect(report.callCountsKnown).toBe(true);
    expect(report.calls).toHaveLength(2);
    expect(report.calls.every((call) => !call.attempted)).toBe(true);
  });

  it("represents unknown counts as null with no calls for an unexpected failure", () => {
    const report = unexpectedAssetSmokeReport(
      "2026-12-15T00:00:00.000Z",
      "unexpected failure escaped the smoke run",
    );
    expect(report.status).toBe("failed");
    expect(report.callsSucceeded).toBeNull();
    expect(report.callsFailed).toBeNull();
    expect(report.callCountsKnown).toBe(false);
    expect(report.calls).toEqual([]);
  });
});

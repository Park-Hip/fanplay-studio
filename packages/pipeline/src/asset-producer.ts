import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { sha256 } from "./hash.ts";
import {
  CLOUDFLARE_FLUX_MODEL,
  CLOUDFLARE_REFERENCE_MAX_EDGE,
  ImageProviderError,
  type ImageGenerationClient,
} from "./image-cloudflare.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  cropRegionToPixels,
  readPngDimensions,
  VISUAL_MANIFEST_RELATIVE_PATH,
  VISUAL_PLAN_RELATIVE_PATH,
  VISUAL_RUNTIME_ROOT,
  type NormalizedBox,
  type VisualManifest,
  type VisualPlan,
} from "./visual-contract.ts";

/**
 * Version 1 asset producer smoke: exactly two sequential provider calls.
 *
 * Call one generates the sample mockup (768x1024 portrait) for a pipe-and-tree
 * puzzle level. The producer then crops the planned tree region out of that
 * exact mockup with sharp, writes the crop under `art/`, fits a reference
 * copy inside 511x511 when the crop is larger, and call two generates the
 * runtime asset PNG from that crop. If call one fails, call two never runs
 * and no other provider is tried.
 *
 * Outputs land in one output directory shaped like a game folder so the real
 * `checkVisualContract` gate can verify them: the plan at
 * `design/visual-plan.json`, the mockup and crop under `art/`, the runtime
 * PNG at `public/generated/<id>.png` and the manifest beside it. The returned
 * report is secret-free: model, call outcomes, request identifiers when the
 * provider sent them, measured sizes and hashes, and the specific error.
 */

export const ASSET_SMOKE_SAMPLE_ID = "pipe-tree-level";
export const ASSET_SMOKE_ASSET_ID = "tree";
export const ASSET_SMOKE_SAMPLE_PATH = "art/reference/pipe-tree-level.png";
export const ASSET_SMOKE_CROP_PATH = "art/crops/tree.png";
export const ASSET_SMOKE_ASSET_PATH = `${VISUAL_RUNTIME_ROOT}/${ASSET_SMOKE_ASSET_ID}.png`;
export const ASSET_SMOKE_OUTPUT_WIDTH = 512;
export const ASSET_SMOKE_OUTPUT_HEIGHT = 512;

const ASSET_SMOKE_REGION: NormalizedBox = { x: 0.58, y: 0.58, width: 0.36, height: 0.32 };

const ASSET_SMOKE_ASSET: VisualPlan["assets"][number] = {
  id: ASSET_SMOKE_ASSET_ID,
  role: "potted tree the routed water reaches at the goal",
  appearsIn: "main level, right side of the board",
  required: true,
  referenceRegion: ASSET_SMOKE_REGION,
};

/** The version 1 smoke plan: one portrait sample and one required tree asset. */
export const ASSET_SMOKE_PLAN: VisualPlan = {
  schemaVersion: 1,
  sample: {
    id: ASSET_SMOKE_SAMPLE_ID,
    path: ASSET_SMOKE_SAMPLE_PATH,
    width: 768,
    height: 1024,
    prompt:
      "Flat 2D puzzle game mockup in portrait: terracotta water pipes winding across the left and bottom of a board toward a single potted green tree with a small sprout on the right side, warm soil, plain light background, clean vector-like shapes, no text.",
  },
  assets: [ASSET_SMOKE_ASSET],
};

const ASSET_SMOKE_ASSET_PROMPT =
  "Isolated flat 2D puzzle asset of the same potted green tree with a small sprout from image 0, centered on a plain solid light background, clean vector-like shapes, one object only, no text, no pipes, no board.";

export interface AssetSmokeCallReport {
  step: "sample" | "asset";
  attempted: boolean;
  succeeded: boolean;
  requestId: string | null;
  error: string | null;
}

export interface AssetSmokeMeasuredImage {
  path: string;
  width: number;
  height: number;
  sha256: string;
}

export interface AssetSmokeReport {
  schemaVersion: 1;
  status: "passed" | "failed" | "blocked";
  model: string;
  generatedAt: string;
  plan: {
    path: string;
    planDigest: string;
  };
  calls: AssetSmokeCallReport[];
  /**
   * Provider call totals. They are real numbers on every completed outcome
   * (passed, provider-failed, and blocked before the provider). They are
   * `null` with `callCountsKnown: false` and an empty `calls` list when an
   * unexpected failure escaped the run and the true counts are unknown, so
   * a diagnostic report never presents fabricated zeros as fact.
   */
  callsSucceeded: number | null;
  callsFailed: number | null;
  callCountsKnown: boolean;
  sample: AssetSmokeMeasuredImage | null;
  crop: (AssetSmokeMeasuredImage & { referenceWidth: number; referenceHeight: number }) | null;
  assets: (AssetSmokeMeasuredImage & { id: string })[];
  source: {
    sampleId: string;
    sampleSha256: string;
    referenceRegion: NormalizedBox;
  } | null;
  requestIds: string[];
  contract: {
    present: boolean;
    problems: string[];
  } | null;
  error: string | null;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function errorRequestId(error: unknown): string | null {
  return error instanceof ImageProviderError && error.requestId !== undefined
    ? error.requestId
    : null;
}

async function writeOutputFile(
  outDir: string,
  relative: string,
  contents: Buffer | string,
): Promise<void> {
  const absolute = path.join(outDir, relative);
  await mkdir(path.dirname(absolute), { recursive: true });
  await writeFile(absolute, contents);
}

/** Writes the smoke visual plan into the output directory and returns it. */
export async function writeAssetSmokePlan(outDir: string): Promise<VisualPlan> {
  await writeOutputFile(
    outDir,
    VISUAL_PLAN_RELATIVE_PATH,
    `${JSON.stringify(ASSET_SMOKE_PLAN, null, 2)}\n`,
  );
  return ASSET_SMOKE_PLAN;
}

async function measurePng(bytes: Buffer, relative: string): Promise<AssetSmokeMeasuredImage> {
  const dimensions = await readPngDimensions(bytes);
  if (!dimensions) {
    throw new Error(`produced image is not a decodable PNG: ${relative}`);
  }
  return {
    path: relative,
    width: dimensions.width,
    height: dimensions.height,
    sha256: sha256(bytes),
  };
}

/**
 * Fits a reference crop for the provider: reference inputs must be strictly
 * smaller than 512x512, so a larger crop is resized inside 511x511 keeping
 * its aspect ratio. A crop already inside the limit is returned unchanged.
 */
export async function fitReferencePng(
  cropPng: Uint8Array,
): Promise<{ png: Buffer; width: number; height: number; resized: boolean }> {
  const dimensions = await readPngDimensions(Buffer.from(cropPng));
  if (!dimensions) {
    throw new Error("reference crop is not a decodable PNG");
  }
  if (
    dimensions.width <= CLOUDFLARE_REFERENCE_MAX_EDGE &&
    dimensions.height <= CLOUDFLARE_REFERENCE_MAX_EDGE
  ) {
    return {
      png: Buffer.from(cropPng),
      width: dimensions.width,
      height: dimensions.height,
      resized: false,
    };
  }
  const png = await sharp(Buffer.from(cropPng))
    .resize({
      width: CLOUDFLARE_REFERENCE_MAX_EDGE,
      height: CLOUDFLARE_REFERENCE_MAX_EDGE,
      fit: "inside",
    })
    .png()
    .toBuffer();
  const resizedDimensions = await readPngDimensions(png);
  if (!resizedDimensions) {
    throw new Error("resized reference crop is not a decodable PNG");
  }
  return {
    png,
    width: resizedDimensions.width,
    height: resizedDimensions.height,
    resized: true,
  };
}

function emptyAssetSmokeReport(
  generatedAt: string,
  status: AssetSmokeReport["status"],
  error: string | null,
  calls: AssetSmokeCallReport[],
  callCountsKnown: boolean,
): AssetSmokeReport {
  return {
    schemaVersion: 1,
    status,
    model: CLOUDFLARE_FLUX_MODEL,
    generatedAt,
    plan: {
      path: VISUAL_PLAN_RELATIVE_PATH,
      planDigest: computeVisualPlanDigest(ASSET_SMOKE_PLAN),
    },
    calls,
    callsSucceeded: callCountsKnown ? calls.filter((call) => call.succeeded).length : null,
    callsFailed: callCountsKnown
      ? calls.filter((call) => call.attempted && !call.succeeded).length
      : null,
    callCountsKnown,
    sample: null,
    crop: null,
    assets: [],
    source: null,
    requestIds: [],
    contract: null,
    error,
  };
}

/**
 * Report for a run that provably never reached the provider, for example
 * because secrets were missing. The zero counts are known facts here: no
 * call was attempted by construction, so `callCountsKnown` stays true.
 */
export function blockedAssetSmokeReport(generatedAt: string, error: string): AssetSmokeReport {
  return emptyAssetSmokeReport(
    generatedAt,
    "blocked",
    error,
    [
      { step: "sample", attempted: false, succeeded: false, requestId: null, error: null },
      { step: "asset", attempted: false, succeeded: false, requestId: null, error: null },
    ],
    true,
  );
}

/**
 * Report for a run that escaped through an unexpected failure (filesystem or
 * otherwise), where provider calls may or may not have happened before the
 * failure. Counts are unknown in that situation, so they are represented as
 * `null` with an empty `calls` list and `callCountsKnown: false` instead of
 * fabricated zeros that would read as facts.
 */
export function unexpectedAssetSmokeReport(generatedAt: string, error: string): AssetSmokeReport {
  return emptyAssetSmokeReport(generatedAt, "failed", error, [], false);
}

async function contractSnapshot(
  outDir: string,
): Promise<{ present: boolean; problems: string[] } | null> {
  try {
    const result = await checkVisualContract(outDir);
    return { present: result.present, problems: result.problems };
  } catch {
    return null;
  }
}

/**
 * Runs the two-call smoke into `outDir` and returns the secret-free report.
 * Provider failures are reported, not thrown, so the CLI can always write the
 * report file. A pass is reported only after `checkVisualContract` succeeds
 * on the files written to disk.
 */
export async function runAssetSmoke(
  outDir: string,
  client: ImageGenerationClient,
): Promise<AssetSmokeReport> {
  const planDigest = computeVisualPlanDigest(ASSET_SMOKE_PLAN);
  const sampleCall: AssetSmokeCallReport = {
    step: "sample",
    attempted: false,
    succeeded: false,
    requestId: null,
    error: null,
  };
  const assetCall: AssetSmokeCallReport = {
    step: "asset",
    attempted: false,
    succeeded: false,
    requestId: null,
    error: null,
  };
  const report = emptyAssetSmokeReport(
    new Date().toISOString(),
    "failed",
    null,
    [sampleCall, assetCall],
    true,
  );

  const finish = (status: "passed" | "failed"): AssetSmokeReport => {
    report.status = status;
    report.callCountsKnown = true;
    report.callsSucceeded = report.calls.filter((call) => call.succeeded).length;
    report.callsFailed = report.calls.filter((call) => call.attempted && !call.succeeded).length;
    report.requestIds = report.calls
      .map((call) => call.requestId)
      .filter((requestId): requestId is string => requestId !== null);
    return report;
  };

  await writeAssetSmokePlan(outDir);

  sampleCall.attempted = true;
  let samplePng: Buffer;
  let sampleMeasured: AssetSmokeMeasuredImage;
  try {
    const generated = await client.generate({
      prompt: ASSET_SMOKE_PLAN.sample.prompt,
      width: ASSET_SMOKE_PLAN.sample.width,
      height: ASSET_SMOKE_PLAN.sample.height,
      referenceImage: undefined,
    });
    sampleCall.succeeded = true;
    sampleCall.requestId = generated.requestId ?? null;
    samplePng = generated.png;
    await writeOutputFile(outDir, ASSET_SMOKE_PLAN.sample.path, samplePng);
    sampleMeasured = await measurePng(samplePng, ASSET_SMOKE_PLAN.sample.path);
    report.sample = sampleMeasured;
  } catch (error: unknown) {
    sampleCall.error = errorMessage(error);
    sampleCall.requestId = errorRequestId(error);
    report.error = `sample request failed: ${sampleCall.error}`;
    report.contract = await contractSnapshot(outDir);
    return finish("failed");
  }

  const plannedAsset = ASSET_SMOKE_ASSET;
  const cropRect = cropRegionToPixels(
    plannedAsset.referenceRegion,
    sampleMeasured.width,
    sampleMeasured.height,
  );
  if (!cropRect) {
    assetCall.error = "planned reference region does not map inside the generated sample";
    report.error = assetCall.error;
    report.contract = await contractSnapshot(outDir);
    return finish("failed");
  }

  let cropMeasured: AssetSmokeMeasuredImage;
  let fittedReference: { png: Buffer; width: number; height: number; resized: boolean };
  try {
    const cropPng = await sharp(samplePng)
      .extract({
        left: cropRect.x,
        top: cropRect.y,
        width: cropRect.width,
        height: cropRect.height,
      })
      .png()
      .toBuffer();
    await writeOutputFile(outDir, ASSET_SMOKE_CROP_PATH, cropPng);
    fittedReference = await fitReferencePng(cropPng);
    cropMeasured = await measurePng(cropPng, ASSET_SMOKE_CROP_PATH);
    report.crop = {
      ...cropMeasured,
      referenceWidth: fittedReference.width,
      referenceHeight: fittedReference.height,
    };
  } catch (error: unknown) {
    report.error = `reference crop failed: ${errorMessage(error)}`;
    report.contract = await contractSnapshot(outDir);
    return finish("failed");
  }

  assetCall.attempted = true;
  let assetMeasured: AssetSmokeMeasuredImage;
  try {
    const generated = await client.generate({
      prompt: ASSET_SMOKE_ASSET_PROMPT,
      width: ASSET_SMOKE_OUTPUT_WIDTH,
      height: ASSET_SMOKE_OUTPUT_HEIGHT,
      referenceImage: new Uint8Array(fittedReference.png),
    });
    assetCall.succeeded = true;
    assetCall.requestId = generated.requestId ?? null;
    await writeOutputFile(outDir, ASSET_SMOKE_ASSET_PATH, generated.png);
    assetMeasured = await measurePng(generated.png, ASSET_SMOKE_ASSET_PATH);
    report.assets = [{ ...assetMeasured, id: plannedAsset.id }];
    report.source = {
      sampleId: ASSET_SMOKE_PLAN.sample.id,
      sampleSha256: sampleMeasured.sha256,
      referenceRegion: { ...plannedAsset.referenceRegion },
    };
  } catch (error: unknown) {
    assetCall.error = errorMessage(error);
    assetCall.requestId = errorRequestId(error);
    report.error = `asset request failed: ${assetCall.error}`;
    report.contract = await contractSnapshot(outDir);
    return finish("failed");
  }

  const manifest: VisualManifest = {
    schemaVersion: 1,
    planDigest,
    sample: {
      id: ASSET_SMOKE_PLAN.sample.id,
      path: sampleMeasured.path,
      width: sampleMeasured.width,
      height: sampleMeasured.height,
      sha256: sampleMeasured.sha256,
    },
    assets: [
      {
        id: plannedAsset.id,
        path: assetMeasured.path,
        width: assetMeasured.width,
        height: assetMeasured.height,
        sha256: assetMeasured.sha256,
        source: {
          sampleId: ASSET_SMOKE_PLAN.sample.id,
          sampleSha256: sampleMeasured.sha256,
          referenceRegion: { ...plannedAsset.referenceRegion },
        },
      },
    ],
  };
  await writeOutputFile(
    outDir,
    VISUAL_MANIFEST_RELATIVE_PATH,
    `${JSON.stringify(manifest, null, 2)}\n`,
  );

  const contract = await contractSnapshot(outDir);
  report.contract = contract;
  if (!contract || !contract.present || contract.problems.length > 0) {
    const problems = contract?.problems ?? ["visual contract check could not run"];
    report.error = `checkVisualContract failed: ${problems.join("; ")}`;
    return finish("failed");
  }
  return finish("passed");
}

import { randomUUID } from "node:crypto";
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fitReferencePng } from "./asset-producer.ts";
import { sha256 } from "./hash.ts";
import { createCloudflareFluxClient, type ImageGenerationClient } from "./image-cloudflare.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  cropRegionToPixels,
  readPngDimensions,
  validateVisualManifest,
  validateVisualPlan,
  VISUAL_MANIFEST_RELATIVE_PATH,
  VISUAL_RUNTIME_ROOT,
  type VisualManifest,
  type VisualPlan,
  type VisualPlanAsset,
} from "./visual-contract.ts";

export const CLOUDFLARE_ACCOUNT_ENV = "CLOUDFLARE_ACCOUNT_ID";
export const CLOUDFLARE_TOKEN_ENV = "CLOUDFLARE_API_TOKEN";
export const PRODUCTION_STAGING_RELATIVE_PATH = ".playtest/production-assets/staging";
export const PRODUCTION_CROP_ROOT = "art/crops";

export type ProductionAssetsPhase =
  "validation" | "sample" | "crop" | "asset" | "publish" | "contract";

export class ProductionAssetsError extends Error {
  readonly phase: ProductionAssetsPhase;
  readonly assetId: string | undefined;

  constructor(phase: ProductionAssetsPhase, message: string, assetId?: string) {
    super(message);
    this.name = "ProductionAssetsError";
    this.phase = phase;
    this.assetId = assetId;
  }
}

export interface ProductionSample {
  id: string;
  path: string;
  width: number;
  height: number;
  sha256: string;
  requestId: string | null;
}

export interface ProductionOutputSize {
  width: number;
  height: number;
}

export interface ProductionAssetsOptions {
  onlyAssetIds?: readonly string[] | undefined;
  previousManifest?: VisualManifest | undefined;
}

export interface ProductionMeasuredImage {
  path: string;
  width: number;
  height: number;
  sha256: string;
}

export interface ProductionAssetsResult {
  sample: ProductionSample;
  crops: (ProductionMeasuredImage & { id: string })[];
  assets: (ProductionMeasuredImage & { id: string })[];
  manifest: VisualManifest;
  requestIds: string[];
}

export function createCloudflareClientFromEnv(
  env: NodeJS.ProcessEnv = process.env,
): ImageGenerationClient {
  return createCloudflareFluxClient({
    accountId: env[CLOUDFLARE_ACCOUNT_ENV]?.trim() ?? "",
    apiToken: env[CLOUDFLARE_TOKEN_ENV]?.trim() ?? "",
    transport: undefined,
  });
}

export function assetGenerationPrompt(asset: VisualPlanAsset): string {
  return `Isolated flat 2D game asset: ${asset.role}. It appears in ${asset.appearsIn}. Recreate the same object from image 0, centered on a plain solid light background, one object only, clean shapes, no text, no letters, no numbers.`;
}

export function refinedPlanProblems(before: VisualPlan, after: VisualPlan): string[] {
  const problems: string[] = [];
  const sampleFields = ["id", "path", "width", "height", "prompt"] as const;
  for (const field of sampleFields) {
    if (before.sample[field] !== after.sample[field]) {
      problems.push(`sample.${field} is frozen during crop refinement and must not change`);
    }
  }
  if (before.assets.length !== after.assets.length) {
    problems.push(
      `assets must keep the same ${String(before.assets.length)} entries during crop refinement`,
    );
    return problems;
  }
  before.assets.forEach((asset, index) => {
    const refined = after.assets[index];
    if (!refined) return;
    const fields = ["id", "role", "appearsIn", "required"] as const;
    for (const field of fields) {
      if (asset[field] !== refined[field]) {
        problems.push(
          `assets[${String(index)}].${field} (${asset.id}) is frozen during crop refinement and must not change`,
        );
      }
    }
  });
  return problems;
}

function sameRegion(
  a: VisualPlanAsset["referenceRegion"],
  b: VisualPlanAsset["referenceRegion"],
): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

export function samplePlanChanged(before: VisualPlan, after: VisualPlan): boolean {
  return (
    before.sample.id !== after.sample.id ||
    before.sample.path !== after.sample.path ||
    before.sample.width !== after.sample.width ||
    before.sample.height !== after.sample.height ||
    before.sample.prompt !== after.sample.prompt
  );
}

export function changedAssetIds(before: VisualPlan, after: VisualPlan): string[] {
  const previous = new Map(before.assets.map((asset) => [asset.id, asset]));
  const changed: string[] = [];
  for (const asset of after.assets) {
    const prior = previous.get(asset.id);
    if (
      prior?.role !== asset.role ||
      prior.appearsIn !== asset.appearsIn ||
      !sameRegion(prior.referenceRegion, asset.referenceRegion)
    ) {
      changed.push(asset.id);
    }
  }
  return changed;
}

export function removedAssetIds(before: VisualPlan, after: VisualPlan): string[] {
  const current = new Set(after.assets.map((asset) => asset.id));
  return before.assets.filter((asset) => !current.has(asset.id)).map((asset) => asset.id);
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function assertSafeRelative(
  gameDir: string,
  relative: string,
  phase: ProductionAssetsPhase,
  assetId?: string,
  allowFinalDirectory = false,
): string {
  const root = path.resolve(gameDir);
  const absolute = path.resolve(root, relative);
  if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
    throw new ProductionAssetsError(phase, `path ${relative} escapes the game directory`, assetId);
  }
  const segments = relative.split("/");
  let current = root;
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index] ?? "";
    current = path.join(current, segment);
    let stat: ReturnType<typeof lstatSync>;
    try {
      stat = lstatSync(current);
    } catch {
      continue;
    }
    const soFar = segments.slice(0, index + 1).join("/");
    if (stat.isSymbolicLink()) {
      throw new ProductionAssetsError(phase, `path component ${soFar} is a symlink`, assetId);
    }
    const isFinal = index === segments.length - 1;
    if (!isFinal && !stat.isDirectory()) {
      throw new ProductionAssetsError(phase, `path component ${soFar} is not a directory`, assetId);
    }
    if (isFinal && !allowFinalDirectory && stat.isDirectory()) {
      throw new ProductionAssetsError(phase, `path ${relative} is a directory`, assetId);
    }
  }
  return absolute;
}

function safeExistingFile(
  gameDir: string,
  relative: string,
  phase: ProductionAssetsPhase,
  assetId?: string,
): string {
  const absolute = assertSafeRelative(gameDir, relative, phase, assetId);
  if (!existsSync(absolute)) {
    throw new ProductionAssetsError(phase, `file is missing: ${relative}`, assetId);
  }
  const realRoot = realpathSync(path.resolve(gameDir));
  const realAbsolute = realpathSync(absolute);
  if (realAbsolute !== realRoot && !realAbsolute.startsWith(`${realRoot}${path.sep}`)) {
    throw new ProductionAssetsError(phase, `path ${relative} escapes the game directory`, assetId);
  }
  return absolute;
}

async function writeFileSafely(
  gameDir: string,
  relative: string,
  contents: Buffer,
  phase: ProductionAssetsPhase,
  assetId?: string,
): Promise<void> {
  const absolute = assertSafeRelative(gameDir, relative, phase, assetId);
  await mkdir(path.dirname(absolute), { recursive: true });
  assertSafeRelative(gameDir, relative, phase, assetId);
  const directory = path.dirname(relative);
  const temporaryRelative = `${directory}/.tmp-${path.basename(relative)}-${randomUUID()}`;
  const temporaryAbsolute = assertSafeRelative(gameDir, temporaryRelative, phase, assetId);
  try {
    await writeFile(temporaryAbsolute, contents, { flag: "wx" });
    await rename(temporaryAbsolute, absolute);
  } catch (error: unknown) {
    await rm(temporaryAbsolute, { force: true }).catch(() => undefined);
    if (error instanceof ProductionAssetsError) throw error;
    throw new ProductionAssetsError(
      phase,
      `failed to write ${relative}: ${errorMessage(error)}`,
      assetId,
    );
  }
}

async function measurePng(
  bytes: Buffer,
  relative: string,
  phase: ProductionAssetsPhase,
  assetId?: string,
): Promise<ProductionMeasuredImage> {
  const dimensions = await readPngDimensions(bytes);
  if (!dimensions) {
    throw new ProductionAssetsError(
      phase,
      `produced image is not a decodable PNG: ${relative}`,
      assetId,
    );
  }
  return {
    path: relative,
    width: dimensions.width,
    height: dimensions.height,
    sha256: sha256(bytes),
  };
}

function checkedPlan(plan: VisualPlan): VisualPlan {
  const checked = validateVisualPlan(plan);
  if (checked.problems.length > 0 || !checked.plan) {
    throw new ProductionAssetsError(
      "validation",
      `visual plan is invalid: ${checked.problems.join("; ")}`,
    );
  }
  return checked.plan;
}

export interface ProductionInspection {
  sampleHealthy: boolean;
  unhealthyAssetIds: string[];
  missingCropIds: string[];
}

async function cropPngForAsset(
  sampleBytes: Buffer,
  sampleWidth: number,
  sampleHeight: number,
  asset: VisualPlanAsset,
): Promise<Buffer> {
  const cropRect = cropRegionToPixels(asset.referenceRegion, sampleWidth, sampleHeight);
  if (!cropRect) {
    throw new ProductionAssetsError(
      "crop",
      `reference region for asset ${asset.id} does not map inside the sample`,
      asset.id,
    );
  }
  try {
    return await sharp(sampleBytes)
      .extract({
        left: cropRect.x,
        top: cropRect.y,
        width: cropRect.width,
        height: cropRect.height,
      })
      .png()
      .toBuffer();
  } catch (error: unknown) {
    if (error instanceof ProductionAssetsError) throw error;
    throw new ProductionAssetsError(
      "crop",
      `reference crop failed for asset ${asset.id}: ${errorMessage(error)}`,
      asset.id,
    );
  }
}

export async function inspectProductionAssets(
  gameDir: string,
  plan: VisualPlan,
  sample: ProductionSample,
  manifest: VisualManifest | undefined,
  output?: ProductionOutputSize,
): Promise<ProductionInspection> {
  const allIds = plan.assets.map((asset) => asset.id);
  let sampleBytes: Buffer;
  try {
    sampleBytes = await readFile(safeExistingFile(gameDir, plan.sample.path, "crop"));
  } catch {
    return { sampleHealthy: false, unhealthyAssetIds: [...allIds], missingCropIds: [...allIds] };
  }
  let measuredSample: ProductionMeasuredImage;
  try {
    measuredSample = await measurePng(sampleBytes, plan.sample.path, "crop");
  } catch {
    return { sampleHealthy: false, unhealthyAssetIds: [...allIds], missingCropIds: [...allIds] };
  }
  if (
    sample.id !== plan.sample.id ||
    sample.path !== plan.sample.path ||
    measuredSample.width !== sample.width ||
    measuredSample.height !== sample.height ||
    measuredSample.sha256 !== sample.sha256
  ) {
    return { sampleHealthy: false, unhealthyAssetIds: [...allIds], missingCropIds: [...allIds] };
  }
  const manifestById = new Map((manifest?.assets ?? []).map((asset) => [asset.id, asset]));
  const unhealthyAssetIds: string[] = [];
  const missingCropIds: string[] = [];
  for (const asset of plan.assets) {
    const entry = manifestById.get(asset.id);
    const assetPath = `${VISUAL_RUNTIME_ROOT}/${asset.id}.png`;
    let healthy = Boolean(entry) && entry?.path === assetPath;
    if (healthy && entry) {
      try {
        const bytes = await readFile(safeExistingFile(gameDir, assetPath, "asset", asset.id));
        const measured = await measurePng(bytes, assetPath, "asset", asset.id);
        healthy =
          measured.width === entry.width &&
          measured.height === entry.height &&
          measured.sha256 === entry.sha256 &&
          (!output || (measured.width === output.width && measured.height === output.height));
      } catch {
        healthy = false;
      }
    }
    if (!healthy) unhealthyAssetIds.push(asset.id);
    let cropHealthy: boolean;
    try {
      const expectedCrop = await cropPngForAsset(
        sampleBytes,
        measuredSample.width,
        measuredSample.height,
        asset,
      );
      const cropBytes = await readFile(
        safeExistingFile(gameDir, `${PRODUCTION_CROP_ROOT}/${asset.id}.png`, "crop", asset.id),
      );
      cropHealthy = cropBytes.equals(expectedCrop);
    } catch {
      cropHealthy = false;
    }
    if (!cropHealthy) missingCropIds.push(asset.id);
  }
  return { sampleHealthy: true, unhealthyAssetIds, missingCropIds };
}

export async function generateProductionSample(
  gameDir: string,
  plan: VisualPlan,
  client: ImageGenerationClient,
): Promise<ProductionSample> {
  const validPlan = checkedPlan(plan);
  assertSafeRelative(gameDir, validPlan.sample.path, "sample");
  let png: Buffer;
  let requestId: string | null;
  try {
    const generated = await client.generate({
      prompt: validPlan.sample.prompt,
      width: validPlan.sample.width,
      height: validPlan.sample.height,
      referenceImage: undefined,
    });
    png = generated.png;
    requestId = generated.requestId ?? null;
  } catch (error: unknown) {
    if (error instanceof ProductionAssetsError) throw error;
    throw new ProductionAssetsError(
      "sample",
      `sample generation failed for ${validPlan.sample.id}: ${errorMessage(error)}`,
    );
  }
  const measured = await measurePng(png, validPlan.sample.path, "sample");
  if (measured.width !== validPlan.sample.width || measured.height !== validPlan.sample.height) {
    throw new ProductionAssetsError(
      "sample",
      `sample generation for ${validPlan.sample.id} returned ${String(measured.width)}x${String(measured.height)} but the plan sample is ${String(validPlan.sample.width)}x${String(validPlan.sample.height)}`,
    );
  }
  await writeFileSafely(gameDir, validPlan.sample.path, png, "publish");
  return {
    id: validPlan.sample.id,
    path: measured.path,
    width: measured.width,
    height: measured.height,
    sha256: measured.sha256,
    requestId,
  };
}

export async function generateProductionAssets(
  gameDir: string,
  plan: VisualPlan,
  sample: ProductionSample,
  client: ImageGenerationClient,
  output: ProductionOutputSize,
  options?: ProductionAssetsOptions,
): Promise<ProductionAssetsResult> {
  const validPlan = checkedPlan(plan);
  if (
    !Number.isInteger(output.width) ||
    !Number.isInteger(output.height) ||
    output.width < 256 ||
    output.width > 1920 ||
    output.height < 256 ||
    output.height > 1920
  ) {
    throw new ProductionAssetsError(
      "validation",
      `asset output size must be between 256 and 1920 per edge, got ${String(output.width)}x${String(output.height)}`,
    );
  }
  if (
    sample.id !== validPlan.sample.id ||
    sample.path !== validPlan.sample.path ||
    sample.width !== validPlan.sample.width ||
    sample.height !== validPlan.sample.height
  ) {
    throw new ProductionAssetsError(
      "validation",
      `measured sample ${sample.id} does not match the plan sample ${validPlan.sample.id}`,
    );
  }
  const sampleAbsolute = safeExistingFile(gameDir, validPlan.sample.path, "crop");
  const sampleBytes = await readFile(sampleAbsolute);
  const measuredSample = await measurePng(sampleBytes, validPlan.sample.path, "crop");
  if (
    measuredSample.width !== sample.width ||
    measuredSample.height !== sample.height ||
    measuredSample.sha256 !== sample.sha256
  ) {
    throw new ProductionAssetsError(
      "validation",
      `sample file ${validPlan.sample.path} does not match the measured sample`,
    );
  }

  assertSafeRelative(gameDir, PRODUCTION_STAGING_RELATIVE_PATH, "publish", undefined, true);
  const stagingAbsolute = path.join(gameDir, PRODUCTION_STAGING_RELATIVE_PATH);
  await rm(stagingAbsolute, { recursive: true, force: true });
  await mkdir(stagingAbsolute, { recursive: true });
  assertSafeRelative(gameDir, PRODUCTION_STAGING_RELATIVE_PATH, "publish", undefined, true);

  const crops: (ProductionMeasuredImage & { id: string })[] = [];
  const assets: (ProductionMeasuredImage & { id: string })[] = [];
  const stagedCrops: { relative: string; bytes: Buffer }[] = [];
  const stagedAssets: { relative: string; bytes: Buffer }[] = [];
  const requestIds: string[] = [];

  const selective = options?.onlyAssetIds !== undefined;
  const onlyIds = new Set(options?.onlyAssetIds ?? []);
  const unknownOnlyIds = [...onlyIds].filter(
    (id) => !validPlan.assets.some((asset) => asset.id === id),
  );
  if (unknownOnlyIds.length > 0) {
    throw new ProductionAssetsError(
      "validation",
      `unknown asset id(s) requested for regeneration: ${unknownOnlyIds.join(", ")}`,
    );
  }
  const previousById = new Map(
    (options?.previousManifest?.assets ?? []).map((asset) => [asset.id, asset]),
  );

  for (const asset of validPlan.assets) {
    const cropPath = `${PRODUCTION_CROP_ROOT}/${asset.id}.png`;
    const assetPath = `${VISUAL_RUNTIME_ROOT}/${asset.id}.png`;
    const cropPng = await cropPngForAsset(
      sampleBytes,
      measuredSample.width,
      measuredSample.height,
      asset,
    );
    const cropMeasured = await measurePng(cropPng, cropPath, "crop", asset.id);
    crops.push({ ...cropMeasured, id: asset.id });

    const previousEntry = previousById.get(asset.id);
    let regenerate =
      !selective ||
      onlyIds.has(asset.id) ||
      (previousEntry !== undefined &&
        (previousEntry.source.sampleSha256 !== measuredSample.sha256 ||
          !sameRegion(previousEntry.source.referenceRegion, asset.referenceRegion) ||
          previousEntry.path !== assetPath));
    let reusedMeasured: ProductionMeasuredImage | undefined;
    if (!regenerate) {
      try {
        const existingBytes = await readFile(
          safeExistingFile(gameDir, assetPath, "asset", asset.id),
        );
        const measured = await measurePng(existingBytes, assetPath, "asset", asset.id);
        if (
          measured.width === output.width &&
          measured.height === output.height &&
          (!previousEntry ||
            (measured.width === previousEntry.width &&
              measured.height === previousEntry.height &&
              measured.sha256 === previousEntry.sha256))
        ) {
          reusedMeasured = measured;
        } else {
          regenerate = true;
        }
      } catch {
        regenerate = true;
      }
    }

    if (!regenerate && reusedMeasured) {
      assets.push({ ...reusedMeasured, id: asset.id });
      let cropCurrent: boolean;
      try {
        const existingCrop = await readFile(safeExistingFile(gameDir, cropPath, "crop", asset.id));
        cropCurrent = existingCrop.equals(cropPng);
      } catch {
        cropCurrent = false;
      }
      if (!cropCurrent) stagedCrops.push({ relative: cropPath, bytes: cropPng });
      continue;
    }

    let fitted: Awaited<ReturnType<typeof fitReferencePng>>;
    try {
      fitted = await fitReferencePng(cropPng);
    } catch (error: unknown) {
      if (error instanceof ProductionAssetsError) throw error;
      throw new ProductionAssetsError(
        "crop",
        `reference crop failed for asset ${asset.id}: ${errorMessage(error)}`,
        asset.id,
      );
    }
    const stagedCropRelative = `${PRODUCTION_STAGING_RELATIVE_PATH}/crops/${asset.id}.png`;
    await writeFileSafely(gameDir, stagedCropRelative, cropPng, "publish", asset.id);
    stagedCrops.push({ relative: cropPath, bytes: cropPng });

    let generatedPng: Buffer;
    let generatedRequestId: string | undefined;
    try {
      const generated = await client.generate({
        prompt: assetGenerationPrompt(asset),
        width: output.width,
        height: output.height,
        referenceImage: new Uint8Array(fitted.png),
      });
      generatedPng = generated.png;
      generatedRequestId = generated.requestId;
    } catch (error: unknown) {
      if (error instanceof ProductionAssetsError) throw error;
      throw new ProductionAssetsError(
        "asset",
        `asset generation failed for ${asset.id}: ${errorMessage(error)}`,
        asset.id,
      );
    }
    if (generatedRequestId) requestIds.push(generatedRequestId);
    const assetMeasured = await measurePng(generatedPng, assetPath, "asset", asset.id);
    if (assetMeasured.width !== output.width || assetMeasured.height !== output.height) {
      throw new ProductionAssetsError(
        "asset",
        `asset generation for ${asset.id} returned ${String(assetMeasured.width)}x${String(assetMeasured.height)} but ${String(output.width)}x${String(output.height)} was requested`,
        asset.id,
      );
    }
    const stagedAssetRelative = `${PRODUCTION_STAGING_RELATIVE_PATH}/generated/${asset.id}.png`;
    await writeFileSafely(gameDir, stagedAssetRelative, generatedPng, "publish", asset.id);
    assets.push({ ...assetMeasured, id: asset.id });
    stagedAssets.push({ relative: assetPath, bytes: generatedPng });
  }

  const manifest: VisualManifest = {
    schemaVersion: 1,
    planDigest: computeVisualPlanDigest(validPlan),
    sample: {
      id: validPlan.sample.id,
      path: validPlan.sample.path,
      width: measuredSample.width,
      height: measuredSample.height,
      sha256: measuredSample.sha256,
    },
    assets: validPlan.assets.map((asset) => {
      const produced = assets.find((entry) => entry.id === asset.id);
      if (!produced) {
        throw new ProductionAssetsError("asset", `asset ${asset.id} was not produced`, asset.id);
      }
      return {
        id: asset.id,
        path: produced.path,
        width: produced.width,
        height: produced.height,
        sha256: produced.sha256,
        source: {
          sampleId: validPlan.sample.id,
          sampleSha256: measuredSample.sha256,
          referenceRegion: { ...asset.referenceRegion },
        },
      };
    }),
  };
  const checkedManifest = validateVisualManifest(manifest);
  if (checkedManifest.problems.length > 0 || !checkedManifest.manifest) {
    throw new ProductionAssetsError(
      "validation",
      `visual manifest is invalid: ${checkedManifest.problems.join("; ")}`,
    );
  }
  const manifestBytes = Buffer.from(`${JSON.stringify(checkedManifest.manifest, null, 2)}\n`);
  await writeFileSafely(
    gameDir,
    `${PRODUCTION_STAGING_RELATIVE_PATH}/manifest.json`,
    manifestBytes,
    "publish",
  );

  const published: string[] = [];
  const rollback = async (): Promise<void> => {
    for (const relative of [...published].reverse()) {
      await rm(path.join(gameDir, relative), { force: true }).catch(() => undefined);
    }
  };
  try {
    for (const staged of stagedCrops) {
      await writeFileSafely(gameDir, staged.relative, staged.bytes, "publish");
      published.push(staged.relative);
    }
    for (const staged of stagedAssets) {
      await writeFileSafely(gameDir, staged.relative, staged.bytes, "publish");
      published.push(staged.relative);
    }
    await writeFileSafely(gameDir, VISUAL_MANIFEST_RELATIVE_PATH, manifestBytes, "publish");
    published.push(VISUAL_MANIFEST_RELATIVE_PATH);
  } catch (error: unknown) {
    await rollback();
    if (error instanceof ProductionAssetsError) throw error;
    throw new ProductionAssetsError(
      "publish",
      `publishing production assets failed: ${errorMessage(error)}`,
    );
  }

  const currentIds = new Set(validPlan.assets.map((asset) => asset.id));
  for (const previous of options?.previousManifest?.assets ?? []) {
    if (currentIds.has(previous.id)) continue;
    await rm(path.join(gameDir, previous.path), { force: true }).catch(() => undefined);
    await rm(path.join(gameDir, PRODUCTION_CROP_ROOT, `${previous.id}.png`), {
      force: true,
    }).catch(() => undefined);
  }

  const contract = await checkVisualContract(gameDir);
  if (!contract.present || contract.problems.length > 0) {
    await rollback();
    throw new ProductionAssetsError(
      "contract",
      `checkVisualContract failed after publishing production assets: ${contract.problems.join("; ") || "visual contract is not present"}`,
    );
  }

  return {
    sample,
    crops,
    assets,
    manifest: checkedManifest.manifest,
    requestIds,
  };
}

export function productionStagingPath(gameDir: string): string {
  return path.join(gameDir, PRODUCTION_STAGING_RELATIVE_PATH);
}

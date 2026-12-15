import { existsSync, lstatSync, readFileSync, realpathSync, type Stats } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { sha256 } from "./hash.ts";

/**
 * Version 1 of the visual contract for one main level.
 *
 * Two game-relative JSON files share the work:
 * - `design/visual-plan.json` (design writes it): the sample image, its prompt, and
 *   one normalized reference region per planned asset.
 * - `public/generated/manifest.json` (pipeline writes it): the sample and asset PNGs
 *   that actually exist, each bound to the plan entry and sample it came from.
 *
 * Output namespaces are fixed so Vite can bundle runtime assets from `public/`:
 * the sample and reference crops live under `art/`, runtime PNGs live at
 * `public/generated/<id>.png`, and the manifest sits beside them. Both namespaces
 * are pipeline-owned; design writes only the plan.
 *
 * Scope of version 1: one sample image, static PNG assets only. No video, no sprite
 * animation, and no GCA role taxonomy. A game with neither file is a legacy game and
 * checks exactly as before; a game with only one of the two files is incomplete.
 */

export const VISUAL_PLAN_SCHEMA_VERSION = 1;
export const VISUAL_MANIFEST_SCHEMA_VERSION = 1;
export const VISUAL_PLAN_RELATIVE_PATH = "design/visual-plan.json";
export const VISUAL_MANIFEST_RELATIVE_PATH = "public/generated/manifest.json";
/** Pipeline-owned namespace for the sample image and reference crops. */
export const VISUAL_ART_ROOT = "art";
/** Pipeline-owned namespace for runtime PNGs and the manifest, under Vite `public/`. */
export const VISUAL_RUNTIME_ROOT = "public/generated";

const ID_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_MAX_LENGTH = 64;
const SHA256_PATTERN = /^[0-9a-f]{64}$/;
const EPSILON = 1e-9;

/** A box in sample-image space: origin at the top-left, every value in [0, 1]. */
export interface NormalizedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface VisualPlanSample {
  id: string;
  /** Game-relative .png path of the sample image, always under `art/`. */
  path: string;
  width: number;
  height: number;
  /** Prompt that produces the sample image. */
  prompt: string;
}

export interface VisualPlanAsset {
  /** Stable id reused by the manifest and, later, by game code. */
  id: string;
  /** What the asset is, for example "lever the player rotates". */
  role: string;
  /** Where the asset appears in the main level. */
  appearsIn: string;
  required: boolean;
  /** Region of the sample image this asset is derived from. */
  referenceRegion: NormalizedBox;
}

export interface VisualPlan {
  schemaVersion: typeof VISUAL_PLAN_SCHEMA_VERSION;
  sample: VisualPlanSample;
  assets: VisualPlanAsset[];
}

export interface VisualManifestSample {
  id: string;
  path: string;
  width: number;
  height: number;
  sha256: string;
}

export interface VisualManifestAssetSource {
  sampleId: string;
  /** SHA-256 of the exact sample bytes this asset was derived from. */
  sampleSha256: string;
  /** Copy of the plan region; must equal the plan entry exactly. */
  referenceRegion: NormalizedBox;
}

export interface VisualManifestAsset {
  id: string;
  path: string;
  width: number;
  height: number;
  sha256: string;
  source: VisualManifestAssetSource;
}

export interface VisualManifest {
  schemaVersion: typeof VISUAL_MANIFEST_SCHEMA_VERSION;
  /** Digest of the exact normalized plan this manifest was built from. */
  planDigest: string;
  sample: VisualManifestSample;
  assets: VisualManifestAsset[];
}

export interface VisualContractResult {
  /** False only when neither file exists: a legacy game, checked as before. */
  present: boolean;
  problems: string[];
  plan: VisualPlan | undefined;
  manifest: VisualManifest | undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

function unknownKeys(
  record: Record<string, unknown>,
  allowed: readonly string[],
  at: string,
  problems: string[],
): void {
  for (const key of Object.keys(record)) {
    if (!allowed.includes(key)) problems.push(`${at}.${key} is not a known field`);
  }
}

function checkId(value: unknown, at: string, problems: string[]): void {
  if (typeof value !== "string" || value.length > ID_MAX_LENGTH || !ID_PATTERN.test(value)) {
    problems.push(`${at} must be a stable kebab-case id (a-z, 0-9, dashes)`);
  }
}

function checkDimensions(record: Record<string, unknown>, at: string, problems: string[]): void {
  if (!positiveInteger(record.width)) problems.push(`${at}.width must be a positive integer`);
  if (!positiveInteger(record.height)) problems.push(`${at}.height must be a positive integer`);
}

function checkSha256(value: unknown, at: string, problems: string[]): void {
  if (typeof value !== "string" || !SHA256_PATTERN.test(value)) {
    problems.push(`${at} must be a lowercase hex SHA-256`);
  }
}

/**
 * Why a value is not a safe game-relative .png path, or undefined when it is one.
 * Rejects absolute paths, drive paths, URLs, percent-encoding, backslashes and any
 * `..`, `.` or empty segment, so a manifest can never point outside the game folder
 * or at a network resource.
 */
export function pngPathProblem(value: unknown): string | undefined {
  if (typeof value !== "string" || value.trim().length === 0 || value.trim() !== value) {
    return "must be a non-empty relative path string without surrounding whitespace";
  }
  if (value.includes("\\")) return 'must use forward slashes, not "\\"';
  if (/^[a-z][a-z0-9+.-]*:/i.test(value)) {
    return "must be a relative path, not a URL or a drive path";
  }
  if (value.startsWith("/")) return "must be a relative path, not an absolute path";
  if (value.includes("%")) return "must not contain percent-encoding";
  if (value.includes("?") || value.includes("#")) return "must not contain a query or fragment";
  if (!/\.png$/i.test(value)) return "must end in .png";
  const segments = value.split("/");
  if (segments.some((segment) => segment.length === 0)) {
    return "must not contain empty path segments";
  }
  if (segments.some((segment) => segment === "." || segment === "..")) {
    return "must not contain path traversal segments";
  }
  return undefined;
}

function checkPngPath(value: unknown, at: string, problems: string[]): void {
  const problem = pngPathProblem(value);
  if (problem) problems.push(`${at}.path ${problem}: ${String(value)}`);
}

function checkNotContractFile(value: unknown, at: string, problems: string[]): void {
  if (value === VISUAL_PLAN_RELATIVE_PATH || value === VISUAL_MANIFEST_RELATIVE_PATH) {
    problems.push(`${at}.path must not overwrite a contract file: ${value}`);
  }
}

/** Sample images live in the pipeline-owned `art/` namespace. */
function checkArtPath(value: unknown, at: string, problems: string[]): void {
  checkPngPath(value, at, problems);
  checkNotContractFile(value, at, problems);
  if (typeof value !== "string" || !value.startsWith(`${VISUAL_ART_ROOT}/`)) {
    problems.push(`${at}.path must be under ${VISUAL_ART_ROOT}/: ${String(value)}`);
  }
}

/** Runtime PNGs live at exactly `public/generated/<id>.png` so Vite serves them as `generated/<id>.png`. */
function checkRuntimeAssetPath(value: unknown, id: unknown, at: string, problems: string[]): void {
  checkPngPath(value, at, problems);
  checkNotContractFile(value, at, problems);
  if (typeof id === "string" && ID_PATTERN.test(id)) {
    const expected = `${VISUAL_RUNTIME_ROOT}/${id}.png`;
    if (value !== expected) problems.push(`${at}.path must be ${expected}: ${String(value)}`);
  } else if (typeof value !== "string" || !value.startsWith(`${VISUAL_RUNTIME_ROOT}/`)) {
    problems.push(`${at}.path must be under ${VISUAL_RUNTIME_ROOT}/: ${String(value)}`);
  }
}

function collectRegionProblems(value: unknown, at: string, problems: string[]): void {
  const region = asRecord(value);
  if (!region) {
    problems.push(`${at} must be an object`);
    return;
  }
  unknownKeys(region, ["x", "y", "width", "height"], at, problems);
  const numbers: Partial<Record<"x" | "y" | "width" | "height", number>> = {};
  for (const field of ["x", "y", "width", "height"] as const) {
    const fieldValue = region[field];
    if (typeof fieldValue !== "number" || !Number.isFinite(fieldValue)) {
      problems.push(`${at}.${field} must be a finite number`);
    } else {
      numbers[field] = fieldValue;
    }
  }
  const { x, y, width, height } = numbers;
  if (x === undefined || y === undefined || width === undefined || height === undefined) return;
  if (x < 0 || x > 1) problems.push(`${at}.x must be between 0 and 1`);
  if (y < 0 || y > 1) problems.push(`${at}.y must be between 0 and 1`);
  if (width <= 0 || width > 1) problems.push(`${at}.width must be greater than 0 and at most 1`);
  if (height <= 0 || height > 1) problems.push(`${at}.height must be greater than 0 and at most 1`);
  if (x >= 0 && width > 0 && x + width > 1 + EPSILON) {
    problems.push(`${at} extends past the right edge (x + width must be at most 1)`);
  }
  if (y >= 0 && height > 0 && y + height > 1 + EPSILON) {
    problems.push(`${at} extends past the bottom edge (y + height must be at most 1)`);
  }
}

/**
 * Stable digest of a plan: the manifest records it so any later edit to the prompt,
 * a role, an appearance note or a reference region invalidates the old manifest even
 * when every image byte stays the same. Assets are sorted by id and fields are
 * picked in a fixed order, so the digest does not depend on JSON key order.
 */
export function computeVisualPlanDigest(plan: VisualPlan): string {
  const canonical = {
    schemaVersion: plan.schemaVersion,
    sample: {
      id: plan.sample.id,
      path: plan.sample.path,
      width: plan.sample.width,
      height: plan.sample.height,
      prompt: plan.sample.prompt,
    },
    assets: [...plan.assets]
      .sort((a, b) => a.id.localeCompare(b.id))
      .map((asset) => ({
        id: asset.id,
        role: asset.role,
        appearsIn: asset.appearsIn,
        required: asset.required,
        referenceRegion: {
          x: asset.referenceRegion.x,
          y: asset.referenceRegion.y,
          width: asset.referenceRegion.width,
          height: asset.referenceRegion.height,
        },
      })),
  };
  return sha256(JSON.stringify(canonical));
}

/** Structural checks for a parsed visual plan. Collects every problem found. */
export function validateVisualPlan(raw: unknown): {
  plan: VisualPlan | undefined;
  problems: string[];
} {
  const problems: string[] = [];
  const root = asRecord(raw);
  if (!root) return { plan: undefined, problems: ["visual plan must be a JSON object"] };
  unknownKeys(root, ["schemaVersion", "sample", "assets"], "visual plan", problems);
  if (root.schemaVersion !== VISUAL_PLAN_SCHEMA_VERSION) {
    problems.push(`schemaVersion must be ${String(VISUAL_PLAN_SCHEMA_VERSION)}`);
  }

  const seenIds = new Set<string>();
  const sample = asRecord(root.sample);
  if (!sample) {
    problems.push("sample must be an object");
  } else {
    unknownKeys(sample, ["id", "path", "width", "height", "prompt"], "sample", problems);
    checkId(sample.id, "sample.id", problems);
    if (typeof sample.id === "string") seenIds.add(sample.id);
    checkArtPath(sample.path, "sample", problems);
    checkDimensions(sample, "sample", problems);
    if (!text(sample.prompt)) problems.push("sample.prompt must be a non-empty string");
  }

  const assets = Array.isArray(root.assets) ? root.assets : [];
  if (!Array.isArray(root.assets) || assets.length === 0) {
    problems.push("assets must be a non-empty array");
  }
  let requiredCount = 0;
  assets.forEach((entry: unknown, index) => {
    const at = `assets[${String(index)}]`;
    const asset = asRecord(entry);
    if (!asset) {
      problems.push(`${at} must be an object`);
      return;
    }
    unknownKeys(asset, ["id", "role", "appearsIn", "required", "referenceRegion"], at, problems);
    checkId(asset.id, `${at}.id`, problems);
    if (typeof asset.id === "string") {
      if (seenIds.has(asset.id)) problems.push(`${at}.id ${asset.id} is duplicated`);
      else seenIds.add(asset.id);
    }
    if (!text(asset.role)) problems.push(`${at}.role must be a non-empty string`);
    if (!text(asset.appearsIn)) problems.push(`${at}.appearsIn must be a non-empty string`);
    if (typeof asset.required !== "boolean") {
      problems.push(`${at}.required must be a boolean`);
    } else if (asset.required) {
      requiredCount += 1;
    }
    collectRegionProblems(asset.referenceRegion, `${at}.referenceRegion`, problems);
  });
  if (Array.isArray(root.assets) && assets.length > 0 && requiredCount === 0) {
    problems.push('at least one asset must have "required": true');
  }
  return { plan: problems.length === 0 ? (raw as VisualPlan) : undefined, problems };
}

/** Structural checks for a parsed visual manifest. Collects every problem found. */
export function validateVisualManifest(raw: unknown): {
  manifest: VisualManifest | undefined;
  problems: string[];
} {
  const problems: string[] = [];
  const root = asRecord(raw);
  if (!root) return { manifest: undefined, problems: ["visual manifest must be a JSON object"] };
  unknownKeys(
    root,
    ["schemaVersion", "planDigest", "sample", "assets"],
    "visual manifest",
    problems,
  );
  if (root.schemaVersion !== VISUAL_MANIFEST_SCHEMA_VERSION) {
    problems.push(`schemaVersion must be ${String(VISUAL_MANIFEST_SCHEMA_VERSION)}`);
  }
  checkSha256(root.planDigest, "planDigest", problems);

  const seenIds = new Set<string>();
  const seenPaths = new Set<string>();
  const claimPath = (value: unknown, at: string): void => {
    if (typeof value !== "string") return;
    if (seenPaths.has(value)) problems.push(`${at}.path ${value} is duplicated`);
    else seenPaths.add(value);
  };
  const sample = asRecord(root.sample);
  if (!sample) {
    problems.push("sample must be an object");
  } else {
    unknownKeys(sample, ["id", "path", "width", "height", "sha256"], "sample", problems);
    checkId(sample.id, "sample.id", problems);
    if (typeof sample.id === "string") seenIds.add(sample.id);
    checkArtPath(sample.path, "sample", problems);
    claimPath(sample.path, "sample");
    checkDimensions(sample, "sample", problems);
    checkSha256(sample.sha256, "sample.sha256", problems);
  }

  const assets = Array.isArray(root.assets) ? root.assets : [];
  if (!Array.isArray(root.assets) || assets.length === 0) {
    problems.push("assets must be a non-empty array");
  }
  assets.forEach((entry: unknown, index) => {
    const at = `assets[${String(index)}]`;
    const asset = asRecord(entry);
    if (!asset) {
      problems.push(`${at} must be an object`);
      return;
    }
    unknownKeys(asset, ["id", "path", "width", "height", "sha256", "source"], at, problems);
    checkId(asset.id, `${at}.id`, problems);
    if (typeof asset.id === "string") {
      if (seenIds.has(asset.id)) problems.push(`${at}.id ${asset.id} is duplicated`);
      else seenIds.add(asset.id);
    }
    checkRuntimeAssetPath(asset.path, asset.id, at, problems);
    claimPath(asset.path, at);
    checkDimensions(asset, at, problems);
    checkSha256(asset.sha256, `${at}.sha256`, problems);
    const source = asRecord(asset.source);
    if (!source) {
      problems.push(`${at}.source must be an object`);
    } else {
      unknownKeys(
        source,
        ["sampleId", "sampleSha256", "referenceRegion"],
        `${at}.source`,
        problems,
      );
      checkId(source.sampleId, `${at}.source.sampleId`, problems);
      checkSha256(source.sampleSha256, `${at}.source.sampleSha256`, problems);
      collectRegionProblems(source.referenceRegion, `${at}.source.referenceRegion`, problems);
    }
  });
  return { manifest: problems.length === 0 ? (raw as VisualManifest) : undefined, problems };
}

function regionsEqual(a: NormalizedBox, b: NormalizedBox): boolean {
  return a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height;
}

/** Plan-to-manifest binding: the plan digest, ids, the sample, and every source reference. */
function crossProblems(plan: VisualPlan, manifest: VisualManifest): string[] {
  const problems: string[] = [];
  if (manifest.planDigest !== computeVisualPlanDigest(plan)) {
    problems.push("planDigest does not match the visual plan");
  }
  if (manifest.sample.id !== plan.sample.id) {
    problems.push(
      `sample.id ${manifest.sample.id} does not match the plan sample id ${plan.sample.id}`,
    );
  }
  if (manifest.sample.path !== plan.sample.path) {
    problems.push(
      `sample.path ${manifest.sample.path} does not match the plan sample path ${plan.sample.path}`,
    );
  }
  if (
    manifest.sample.width !== plan.sample.width ||
    manifest.sample.height !== plan.sample.height
  ) {
    problems.push("sample dimensions in the manifest do not match the plan sample dimensions");
  }
  const planById = new Map(plan.assets.map((asset) => [asset.id, asset]));
  const manifestIds = new Set<string>();
  for (const asset of manifest.assets) {
    manifestIds.add(asset.id);
    const planned = planById.get(asset.id);
    if (!planned) {
      problems.push(`assets ${asset.id} is not in the visual plan`);
      continue;
    }
    if (asset.path === plan.sample.path) {
      problems.push(`assets ${asset.id}.path duplicates the sample path ${plan.sample.path}`);
    }
    if (asset.source.sampleId !== plan.sample.id) {
      problems.push(
        `assets ${asset.id}.source.sampleId ${asset.source.sampleId} does not match the plan sample id ${plan.sample.id}`,
      );
    }
    if (asset.source.sampleSha256 !== manifest.sample.sha256) {
      problems.push(
        `assets ${asset.id}.source.sampleSha256 does not match the manifest sample sha256`,
      );
    }
    if (!regionsEqual(asset.source.referenceRegion, planned.referenceRegion)) {
      problems.push(`assets ${asset.id}.source.referenceRegion does not match the plan region`);
    }
  }
  for (const planned of plan.assets) {
    if (planned.required && !manifestIds.has(planned.id)) {
      problems.push(`required asset ${planned.id} is missing from the visual manifest`);
    }
  }
  return problems;
}

/**
 * Dimensions from fully decoding a PNG with sharp, or undefined when the bytes are
 * not a PNG or decoding fails for any reason (truncated file, corrupt image data).
 * A header-only or truncated PNG therefore never passes the gate, even when the
 * manifest hash honestly matches the broken bytes.
 */
export async function readPngDimensions(
  bytes: Uint8Array,
): Promise<{ width: number; height: number } | undefined> {
  try {
    const input = Buffer.from(bytes);
    const metadata = await sharp(input).metadata();
    if (metadata.format !== "png") return undefined;
    if (!positiveInteger(metadata.width) || !positiveInteger(metadata.height)) return undefined;
    const decoded = await sharp(input).raw().toBuffer({ resolveWithObject: true });
    return { width: decoded.info.width, height: decoded.info.height };
  } catch {
    return undefined;
  }
}

/**
 * Pixel rectangle for a normalized region of a `sampleWidth` x `sampleHeight` image.
 * Left/top edges floor and right/bottom edges ceil, so the crop always covers the
 * region and stays inside the image. Undefined for an invalid region or size.
 */
export function cropRegionToPixels(
  region: NormalizedBox,
  sampleWidth: number,
  sampleHeight: number,
): { x: number; y: number; width: number; height: number } | undefined {
  const problems: string[] = [];
  collectRegionProblems(region, "region", problems);
  if (problems.length > 0) return undefined;
  if (!positiveInteger(sampleWidth) || !positiveInteger(sampleHeight)) return undefined;
  const x0 = Math.floor(region.x * sampleWidth);
  const y0 = Math.floor(region.y * sampleHeight);
  const x1 = Math.min(sampleWidth, Math.ceil((region.x + region.width) * sampleWidth));
  const y1 = Math.min(sampleHeight, Math.ceil((region.y + region.height) * sampleHeight));
  if (x1 <= x0 || y1 <= y0) return undefined;
  return { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}

/** Resolves a manifest path inside the game, refusing symlink escapes. */
function resolveGameFile(
  gameDir: string,
  relative: string,
): { absolute: string; problem: string | undefined } {
  const root = path.resolve(gameDir);
  const absolute = path.resolve(root, relative);
  if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
    return { absolute, problem: `path ${relative} escapes the game directory` };
  }
  const segments = relative.split("/");
  let current = root;
  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index] ?? "";
    current = path.join(current, segment);
    let stat: Stats;
    try {
      stat = lstatSync(current);
    } catch {
      return { absolute, problem: undefined };
    }
    const soFar = segments.slice(0, index + 1).join("/");
    if (stat.isSymbolicLink()) {
      return { absolute, problem: `path component ${soFar} is a symlink` };
    }
    const isFinal = index === segments.length - 1;
    if (isFinal ? !stat.isFile() : !stat.isDirectory()) {
      return {
        absolute,
        problem: isFinal
          ? `path ${relative} is not a regular file`
          : `path component ${soFar} is not a directory`,
      };
    }
  }
  const realRoot = realpathSync(root);
  const realAbsolute = realpathSync(absolute);
  if (realAbsolute !== realRoot && !realAbsolute.startsWith(`${realRoot}${path.sep}`)) {
    return { absolute, problem: `path ${relative} escapes the game directory` };
  }
  return { absolute, problem: undefined };
}

async function measuredFileProblems(
  gameDir: string,
  relative: string,
  declared: { width: number; height: number; sha256: string },
  at: string,
): Promise<string[]> {
  if (!existsSync(path.resolve(gameDir, relative))) {
    return [`${at} file is missing: ${relative}`];
  }
  const resolved = resolveGameFile(gameDir, relative);
  if (resolved.problem) return [`${at} ${resolved.problem}: ${relative}`];
  const bytes = readFileSync(resolved.absolute);
  const dimensions = await readPngDimensions(bytes);
  if (!dimensions) return [`${at} file is not a decodable PNG: ${relative}`];
  const problems: string[] = [];
  if (dimensions.width !== declared.width || dimensions.height !== declared.height) {
    problems.push(
      `${at} declares ${String(declared.width)}x${String(declared.height)} but PNG is ${String(dimensions.width)}x${String(dimensions.height)}: ${relative}`,
    );
  }
  if (sha256(bytes) !== declared.sha256) {
    problems.push(`${at} sha256 does not match the file bytes: ${relative}`);
  }
  return problems;
}

function readJson(
  absolute: string,
  relative: string,
): { raw: unknown; problem: string | undefined } {
  try {
    return { raw: JSON.parse(readFileSync(absolute, "utf8")) as unknown, problem: undefined };
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return { raw: undefined, problem: `${relative} is not valid JSON: ${message}` };
  }
}

/**
 * The visual gate for one game directory.
 *
 * - Neither file exists: `{ present: false, problems: [] }`, so legacy games without a
 *   visual plan are checked exactly as before.
 * - Both files exist: structural checks, plan-to-manifest binding, then a measurement
 *   pass that reads the real sample and asset PNGs and compares size and SHA-256.
 * - Exactly one file exists: the game is incomplete and the gate fails.
 */
export async function checkVisualContract(gameDir: string): Promise<VisualContractResult> {
  const planAbsolute = path.join(gameDir, VISUAL_PLAN_RELATIVE_PATH);
  const manifestAbsolute = path.join(gameDir, VISUAL_MANIFEST_RELATIVE_PATH);
  const planExists = existsSync(planAbsolute);
  const manifestExists = existsSync(manifestAbsolute);
  if (!planExists && !manifestExists) {
    return { present: false, problems: [], plan: undefined, manifest: undefined };
  }
  const problems: string[] = [];
  if (planExists && !manifestExists) {
    problems.push(
      `${VISUAL_PLAN_RELATIVE_PATH} exists but ${VISUAL_MANIFEST_RELATIVE_PATH} is missing`,
    );
  }
  if (!planExists && manifestExists) {
    problems.push(
      `${VISUAL_MANIFEST_RELATIVE_PATH} exists but ${VISUAL_PLAN_RELATIVE_PATH} is missing`,
    );
  }

  let plan: VisualPlan | undefined;
  if (planExists) {
    const read = readJson(planAbsolute, VISUAL_PLAN_RELATIVE_PATH);
    if (read.problem) problems.push(read.problem);
    else {
      const checked = validateVisualPlan(read.raw);
      plan = checked.plan;
      problems.push(
        ...checked.problems.map((problem) => `${VISUAL_PLAN_RELATIVE_PATH}: ${problem}`),
      );
    }
  }
  let manifest: VisualManifest | undefined;
  if (manifestExists) {
    const read = readJson(manifestAbsolute, VISUAL_MANIFEST_RELATIVE_PATH);
    if (read.problem) problems.push(read.problem);
    else {
      const checked = validateVisualManifest(read.raw);
      manifest = checked.manifest;
      problems.push(
        ...checked.problems.map((problem) => `${VISUAL_MANIFEST_RELATIVE_PATH}: ${problem}`),
      );
    }
  }
  if (!plan || !manifest) {
    return { present: true, problems, plan, manifest };
  }

  problems.push(...crossProblems(plan, manifest));
  problems.push(
    ...(await measuredFileProblems(gameDir, manifest.sample.path, manifest.sample, "sample")),
  );
  for (const asset of manifest.assets) {
    problems.push(
      ...(await measuredFileProblems(gameDir, asset.path, asset, `assets ${asset.id}`)),
    );
  }
  return { present: true, problems, plan, manifest };
}

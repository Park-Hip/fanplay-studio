import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { sha256 } from "./hash.ts";
import {
  computeVisualPlanDigest,
  cropRegionToPixels,
  VISUAL_MANIFEST_RELATIVE_PATH,
  VISUAL_PLAN_RELATIVE_PATH,
  type VisualManifest,
  type VisualPlan,
} from "./visual-contract.ts";

/**
 * A real, buildable visual-contract fixture: a sample PNG, a PNG cropped from a plan
 * region of that sample, the plan, and a manifest whose sizes and hashes are measured
 * from the bytes written. Tests point the checker at a fresh temporary directory.
 *
 * Images are produced with sharp (raw pixels in, cropped PNG out). This is a test
 * fixture builder only; it makes no production provider choice.
 */

export const VISUAL_FIXTURE_SAMPLE_PATH = "art/reference/main.png";
export const VISUAL_FIXTURE_ASSET_ID = "pipe-source";
export const VISUAL_FIXTURE_ASSET_PATH = "public/generated/pipe-source.png";

const SAMPLE_WIDTH = 16;
const SAMPLE_HEIGHT = 12;

export interface VisualFixture {
  dir: string;
  plan: VisualPlan;
  manifest: VisualManifest;
}

function samplePixel(x: number, y: number): readonly [number, number, number, number] {
  return [(x * 37 + y * 11) % 256, (x * 13 + y * 53) % 256, (x * 71 + y * 7) % 256, 255];
}

function samplePixels(width: number, height: number): Buffer {
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const [r, g, b, a] = samplePixel(x, y);
      pixels.set([r, g, b, a], (y * width + x) * 4);
    }
  }
  return pixels;
}

/** Writes the fixture game files under `dir` and returns the plan and manifest. */
export async function createVisualFixture(dir: string): Promise<VisualFixture> {
  const region = { x: 0.25, y: 0.25, width: 0.5, height: 0.5 };
  const crop = cropRegionToPixels(region, SAMPLE_WIDTH, SAMPLE_HEIGHT);
  if (!crop) throw new Error("fixture crop region is outside the fixture sample");
  const pixels = samplePixels(SAMPLE_WIDTH, SAMPLE_HEIGHT);
  const sampleBytes = await sharp(pixels, {
    raw: { width: SAMPLE_WIDTH, height: SAMPLE_HEIGHT, channels: 4 },
  })
    .png()
    .toBuffer();
  const assetBytes = await sharp(sampleBytes)
    .extract({ left: crop.x, top: crop.y, width: crop.width, height: crop.height })
    .png()
    .toBuffer();

  const plan: VisualPlan = {
    schemaVersion: 1,
    sample: {
      id: "main-level",
      path: VISUAL_FIXTURE_SAMPLE_PATH,
      width: SAMPLE_WIDTH,
      height: SAMPLE_HEIGHT,
      prompt: "Flat 2D puzzle level: pipes on the left, a sprout on the right.",
    },
    assets: [
      {
        id: VISUAL_FIXTURE_ASSET_ID,
        role: "pipe source the player rotates",
        appearsIn: "main level, left third of the board",
        required: true,
        referenceRegion: region,
      },
    ],
  };
  const manifest: VisualManifest = {
    schemaVersion: 1,
    planDigest: computeVisualPlanDigest(plan),
    sample: {
      id: plan.sample.id,
      path: VISUAL_FIXTURE_SAMPLE_PATH,
      width: SAMPLE_WIDTH,
      height: SAMPLE_HEIGHT,
      sha256: sha256(sampleBytes),
    },
    assets: [
      {
        id: VISUAL_FIXTURE_ASSET_ID,
        path: VISUAL_FIXTURE_ASSET_PATH,
        width: crop.width,
        height: crop.height,
        sha256: sha256(assetBytes),
        source: {
          sampleId: plan.sample.id,
          sampleSha256: sha256(sampleBytes),
          referenceRegion: region,
        },
      },
    ],
  };

  const files: [string, Buffer | string][] = [
    [VISUAL_FIXTURE_SAMPLE_PATH, sampleBytes],
    [VISUAL_FIXTURE_ASSET_PATH, assetBytes],
    [VISUAL_PLAN_RELATIVE_PATH, `${JSON.stringify(plan, null, 2)}\n`],
    [VISUAL_MANIFEST_RELATIVE_PATH, `${JSON.stringify(manifest, null, 2)}\n`],
  ];
  for (const [relative, contents] of files) {
    mkdirSync(path.join(dir, path.dirname(relative)), { recursive: true });
    writeFileSync(path.join(dir, relative), contents);
  }
  return { dir, plan, manifest };
}

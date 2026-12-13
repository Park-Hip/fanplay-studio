import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { unzipSync } from "fflate";

export const VIEWPORTS = ["phone-portrait", "desktop-landscape", "square"] as const;
export const MAX_SCREENSHOTS = 12;

export interface ExtractedScreenshot {
  entryPath: string;
  filePath: string;
}

function scorePath(entryPath: string): number {
  const lower = entryPath.toLowerCase();
  let score = 0;
  if (lower.includes("test-results")) score += 30;
  if (lower.includes("playwright-report")) score -= 10;
  if (lower.includes("playthrough")) score += 40;
  else if (lower.includes("gameplay")) score += 35;
  else if (lower.includes("play")) score += 15;
  if (lower.includes("monkey")) score -= 20;
  if (lower.includes("contract")) score -= 5;
  return score;
}

function viewportOf(entryPath: string): string {
  const lower = entryPath.toLowerCase();
  for (const viewport of VIEWPORTS) {
    if (lower.includes(viewport)) return viewport;
  }
  return "";
}

// Picks at most LIMIT screenshots, preferring playthrough/gameplay shots and
// round-robining across the three viewports so every viewport is represented.
export function selectScreenshotPaths(entryPaths: string[], limit = MAX_SCREENSHOTS): string[] {
  const unique = [...new Set(entryPaths)];
  const buckets = new Map<string, string[]>();
  for (const viewport of [...VIEWPORTS, ""]) buckets.set(viewport, []);
  for (const entryPath of unique) {
    const bucket = buckets.get(viewportOf(entryPath)) ?? [];
    bucket.push(entryPath);
    buckets.set(viewportOf(entryPath), bucket);
  }
  for (const bucket of buckets.values()) {
    bucket.sort((a, b) => scorePath(b) - scorePath(a) || a.localeCompare(b));
  }
  const selected: string[] = [];
  const order = [...VIEWPORTS, ""];
  for (let round = 0; selected.length < limit; round += 1) {
    let progressed = false;
    for (const viewport of order) {
      if (selected.length >= limit) break;
      const candidate = buckets.get(viewport)?.[round];
      if (candidate !== undefined) {
        selected.push(candidate);
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  return selected;
}

// Unzips the CI artifact into DEST_DIR and writes only the selected PNGs there.
// Returns the selected shots in model-attachment order; empty when the zip has no PNGs.
export async function extractScreenshots(
  zipBytes: Uint8Array,
  slug: string,
  destDir: string,
): Promise<ExtractedScreenshot[]> {
  const files = unzipSync(zipBytes);
  const pngEntries = Object.keys(files).filter((entry) => entry.toLowerCase().endsWith(".png"));
  const scoped = pngEntries.filter((entry) => entry.includes(`games/${slug}/`));
  const candidates = scoped.length > 0 ? scoped : pngEntries;
  const selected = selectScreenshotPaths(candidates);
  if (selected.length === 0) return [];
  await mkdir(destDir, { recursive: true });
  const extracted: ExtractedScreenshot[] = [];
  for (const [index, entryPath] of selected.entries()) {
    const data = files[entryPath];
    if (data === undefined) continue;
    const baseName = path.basename(entryPath.replaceAll("\\", "/")) || "shot.png";
    const filePath = path.join(destDir, `${index}-${baseName}`);
    await writeFile(filePath, data);
    extracted.push({ entryPath, filePath });
  }
  return extracted;
}

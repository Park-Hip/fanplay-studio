import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { extractScreenshots, selectScreenshotPaths } from "./reviewer-evidence.ts";
import { defaultScreenshotEntries, TEST_SLUG } from "./reviewer-test-fakes.ts";

describe("selectScreenshotPaths", () => {
  it("limits to 12 and covers all three viewports", () => {
    const selected = selectScreenshotPaths(defaultScreenshotEntries());
    expect(selected).toHaveLength(12);
    const joined = selected.join(" ");
    for (const viewport of ["phone-portrait", "desktop-landscape", "square"]) {
      expect(joined).toContain(viewport);
    }
  });

  it("prefers playthrough shots over monkey shots", () => {
    const selected = selectScreenshotPaths(defaultScreenshotEntries(), 3);
    expect(selected).toHaveLength(3);
    expect(selected.every((entry) => entry.includes("playthrough"))).toBe(true);
  });
});

describe("extractScreenshots", () => {
  it("writes only the selected pngs for the game slug", async () => {
    const entries = [
      ...defaultScreenshotEntries(),
      "games/other-game/test-results/playthrough-square/foreign.png",
      "games/test-game/playwright-report/index.html",
    ];
    const files: Record<string, Uint8Array> = {};
    for (const entry of entries) files[entry] = strToU8("png-bytes");
    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-reviewer-test-"));
    try {
      const shots = await extractScreenshots(zipSync(files), TEST_SLUG, dir);
      expect(shots.length).toBeGreaterThan(0);
      expect(shots.length).toBeLessThanOrEqual(12);
      expect(shots.every((shot) => shot.entryPath.startsWith(`games/${TEST_SLUG}/`))).toBe(true);
      const first = shots[0];
      expect(first).toBeDefined();
      if (first) expect(await readFile(first.filePath, "utf8")).toBe("png-bytes");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("returns empty when the zip has no pngs", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-reviewer-test-"));
    try {
      const shots = await extractScreenshots(
        zipSync({ "games/test-game/readme.txt": strToU8("hi") }),
        TEST_SLUG,
        dir,
      );
      expect(shots).toEqual([]);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

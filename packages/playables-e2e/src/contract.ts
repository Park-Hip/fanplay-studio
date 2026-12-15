import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "./fixtures.ts";
import { defineMonkeyTest, type MonkeyTestOptions } from "./monkey.ts";

interface PlayablesContractOptions {
  /** Additional locales to verify alongside mandatory `"en"` and `"vi"`. */
  extraLocales?: readonly { readonly input: string; readonly expected: string }[] | undefined;
  /** Seeded monkey test options, or `false` to omit monkey registration. */
  monkey?: MonkeyTestOptions | false | undefined;
}

const callTypes = async (calls: Promise<{ type: string }[]>) => (await calls).map((c) => c.type);

/** One PNG the game's own manifest declares, read in the test process (never from game state). */
export interface ManifestAssetExpectation {
  readonly id: string;
  readonly sha256: string | undefined;
}

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

/**
 * Expectations straight from `public/generated/manifest.json` under the game root.
 * Undefined means the game has no manifest at all (legacy) and keeps the old behaviour.
 * A present but unreadable manifest is a hard error instead of a silent pass.
 */
export function manifestAssetExpectations(
  gameRoot: string,
): ManifestAssetExpectation[] | undefined {
  const manifestFile = path.join(gameRoot, "public", "generated", "manifest.json");
  if (!existsSync(manifestFile)) return undefined;
  const raw = JSON.parse(readFileSync(manifestFile, "utf8")) as { assets?: unknown };
  if (!Array.isArray(raw.assets)) {
    throw new Error(`${manifestFile} is present but its assets are not an array`);
  }
  return raw.assets.map((entry: unknown, index: number) => {
    const record =
      typeof entry === "object" && entry !== null && !Array.isArray(entry)
        ? (entry as Record<string, unknown>)
        : undefined;
    const id = record?.id;
    if (typeof id !== "string" || id.length === 0) {
      throw new Error(`${manifestFile} assets[${String(index)}].id must be a non-empty string`);
    }
    const sha256 = record?.sha256;
    return {
      id,
      sha256: typeof sha256 === "string" && SHA256_PATTERN.test(sha256) ? sha256 : undefined,
    };
  });
}

/**
 * Shared YouTube Playables platform contract suite.
 *
 * Every game runs this suite via a thin locked wrapper (`e2e/contract.spec.ts`) across all
 * three Playables viewports (`phone-portrait`, `desktop-landscape`, `square`). It checks only
 * platform-level requirements and never assumes game-specific fields like `bestScore` or
 * `roundSeconds`.
 */
export function definePlayablesContract(options: PlayablesContractOptions = {}): void {
  test("boots with the Playables lifecycle in order and fills the screen", async ({
    game,
    page,
  }) => {
    await game.open();
    const types = await callTypes(game.calls());
    expect(types.indexOf("firstFrameReady")).toBeGreaterThanOrEqual(0);
    expect(types.indexOf("firstFrameReady")).toBeLessThan(types.indexOf("gameReady"));
    expect(types.indexOf("loadData")).toBeLessThan(types.indexOf("gameReady"));
    expect(types.filter((t) => t === "gameReady")).toHaveLength(1);
    expect(types).not.toContain("logError");

    const viewport = page.viewportSize();
    const canvas = await page.locator("canvas").boundingBox();
    expect(canvas).toEqual({ x: 0, y: 0, width: viewport?.width, height: viewport?.height });
    expect(game.consoleErrors()).toEqual([]);
    expect(game.pageErrors()).toEqual([]);
    await game.evidence("first-screen");
  });

  test("loads every manifest PNG asset in the browser and displays it", async ({
    game,
    page,
  }, testInfo) => {
    const configFile = testInfo.config.configFile;
    const gameRoot =
      typeof configFile === "string" && configFile.length > 0
        ? path.dirname(configFile)
        : testInfo.config.rootDir;
    const expected = manifestAssetExpectations(gameRoot);
    // Legacy games have no manifest and keep exactly the old contract behaviour.
    if (!expected) return;
    expect(expected.length, "a present manifest declares at least one asset").toBeGreaterThan(0);

    // Expectations come from the manifest on disk, never from what the game publishes
    // about itself, so an empty or missing gameState.visualAssets cannot pass here.
    const seen = new Map<string, { status: number; sha256: string }[]>();
    const pending: Promise<void>[] = [];
    page.on("response", (response) => {
      let pathname: string;
      try {
        pathname = new URL(response.url()).pathname;
      } catch {
        return;
      }
      const match = /\/generated\/([a-z0-9]+(?:-[a-z0-9]+)*)\.png$/.exec(pathname);
      const id = match?.[1];
      if (!id) return;
      pending.push(
        (async () => {
          let sha256: string;
          try {
            sha256 = createHash("sha256")
              .update(await response.body())
              .digest("hex");
          } catch {
            sha256 = "";
          }
          const hits = seen.get(id) ?? [];
          hits.push({ status: response.status(), sha256 });
          seen.set(id, hits);
        })(),
      );
    });

    await game.open();
    await game.advance(50);
    await Promise.all(pending);

    const probe = await game.sceneTextures();
    for (const asset of expected) {
      const hits = seen.get(asset.id) ?? [];
      expect(
        hits.length,
        `${asset.id}: browser requested generated/${asset.id}.png over HTTP`,
      ).toBeGreaterThan(0);
      const good = hits.find(
        (hit) =>
          hit.status >= 200 &&
          hit.status < 300 &&
          (asset.sha256 === undefined || hit.sha256 === asset.sha256),
      );
      expect(
        good,
        `${asset.id}: response status succeeded and bytes match the manifest sha256`,
      ).toBeDefined();
      expect(probe.loadedTextureKeys, `${asset.id}: texture is loaded`).toContain(asset.id);
      expect(
        probe.visibleImages.some(
          (image) => image.key === asset.id && image.width > 0 && image.height > 0,
        ),
        `${asset.id}: image is displayed with bounds intersecting the camera view`,
      ).toBe(true);
    }
    await game.evidence("manifest-assets");
  });

  test("does not save before the player makes progress", async ({ game }) => {
    await game.open();
    expect(await callTypes(game.calls())).not.toContain("saveData");
  });

  test("persists and restores versioned save data via the game hook", async ({ game }) => {
    await game.open();
    const initialSave = await game.readSave();
    const expectedSave = await game.writeSampleSave();
    expect(expectedSave).not.toEqual(initialSave);
    expect(await callTypes(game.calls())).toContain("saveData");

    const rawSaved = await game.savedData();
    const envelope = JSON.parse(rawSaved) as { v?: unknown; d?: unknown };
    expect(typeof envelope.v === "number" && Number.isInteger(envelope.v) && envelope.v >= 1).toBe(
      true,
    );
    expect(envelope.d).toEqual(expectedSave);

    await game.open({ sdk: { savedData: rawSaved } });
    expect(await game.readSave()).toEqual(expectedSave);
    expect(await callTypes(game.calls())).not.toContain("saveData");

    const unknownFutureEnvelope = JSON.stringify({ v: 999_999, d: { unsupported: true } });
    await game.open({ sdk: { savedData: unknownFutureEnvelope } });
    expect(await game.readSave()).toEqual(initialSave);
    expect(await callTypes(game.calls())).not.toContain("logError");
  });

  test("stops all execution while YouTube pauses the game", async ({ game }) => {
    await game.open();
    await game.sdk("pause");
    const frozen = (await game.state()).frame;
    await game.advance(500);
    expect((await game.state()).paused).toBe(true);
    expect((await game.state()).frame).toBe(frozen);

    await game.sdk("resume");
    await game.advance(100);
    expect((await game.state()).frame).toBeGreaterThan(frozen);
    expect((await game.state()).paused).toBe(false);
  });

  test("ignores the Page Visibility API", async ({ game, page }) => {
    await game.open();
    await page.evaluate(() => {
      Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
      Object.defineProperty(document, "visibilityState", {
        configurable: true,
        get: () => "hidden",
      });
      document.dispatchEvent(new Event("visibilitychange"));
    });
    const before = (await game.state()).frame;
    await game.advance(100);
    expect((await game.state()).frame).toBeGreaterThan(before);
    expect((await game.state()).paused).toBe(false);
  });

  test("follows YouTube's mute state", async ({ game }) => {
    await game.open({ sdk: { audioEnabled: false } });
    await game.tapCenter();
    await expect.poll(async () => (await game.state()).muted).toBe(true);
    await game.setAudioEnabled(true);
    await expect.poll(async () => (await game.state()).muted).toBe(false);
    await game.setAudioEnabled(false);
    await expect.poll(async () => (await game.state()).muted).toBe(true);
  });

  test("switches cleanly between English and Vietnamese and falls back to English", async ({
    game,
    page,
  }) => {
    await game.open({ sdk: { language: "en-US" } });
    expect((await game.state()).language).toBe("en");

    await game.open({ sdk: { language: "vi-VN" } });
    expect((await game.state()).language).toBe("vi");
    await game.evidence("first-screen-vi");

    for (const locale of options.extraLocales ?? []) {
      await game.open({ sdk: { language: locale.input } });
      expect((await game.state()).language).toBe(locale.expected);
    }

    await game.open({ sdk: { language: "ja-JP" } });
    expect((await game.state()).language).toBe("en");

    await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      if (!canvas) throw new Error("Missing canvas");
      const events: string[] = [];
      const record = (kind: string, x: number, y: number) => {
        events.push(`${kind}:${Math.round(x)},${Math.round(y)}`);
        canvas.dataset.dragEvents = events.join("|");
      };
      canvas.addEventListener("mousedown", (e) => {
        record("down", e.clientX, e.clientY);
      });
      canvas.addEventListener("mousemove", (e) => {
        if (e.buttons > 0) record("move", e.clientX, e.clientY);
      });
      canvas.addEventListener("mouseup", (e) => {
        record("up", e.clientX, e.clientY);
      });
      canvas.addEventListener("touchstart", (e) => {
        const t = e.changedTouches[0];
        if (t) record("down", t.clientX, t.clientY);
      });
      canvas.addEventListener("touchmove", (e) => {
        const t = e.changedTouches[0];
        if (t) record("move", t.clientX, t.clientY);
      });
      canvas.addEventListener("touchend", (e) => {
        const t = e.changedTouches[0];
        if (t) record("up", t.clientX, t.clientY);
      });
    });
    await game.drag({ rx: 0.25, ry: 0.5 }, { rx: 0.75, ry: 0.5 }, { steps: 4 });
    const dragEvents = await page.evaluate(
      () => document.querySelector("canvas")?.dataset.dragEvents ?? "",
    );
    expect(dragEvents).toMatch(/^down:\d+,\d+(?:\|move:\d+,\d+){4}\|up:\d+,\d+$/);
  });

  if (options.monkey !== false) {
    defineMonkeyTest(options.monkey);
  }
}

export const registerContractTests = definePlayablesContract;

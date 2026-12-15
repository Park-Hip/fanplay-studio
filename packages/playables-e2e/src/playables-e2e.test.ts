import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PlayablesHost } from "@fanplay/playables-kit";
import { createPlayablesConfig, PLAYABLES_VIEWPORT_PROJECTS } from "./config.ts";
import {
  definePlayablesContract,
  manifestAssetExpectations,
  registerContractTests,
} from "./contract.ts";
import { fakeSdkScript, installFakeYtgame, type FakeSdkControls } from "./fake-sdk.ts";
import {
  collectSceneTextureProbe,
  evidenceFilename,
  resolvePoint,
  type PhaserProbeGame,
  type PhaserProbeRect,
} from "./fixtures.ts";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("createPlayablesConfig", () => {
  it("runs vite preview without rebuilding and configures all three Playables viewports", () => {
    vi.stubEnv("FANPLAY_E2E_PORT", "4999");
    const config = createPlayablesConfig();
    const webServer = Array.isArray(config.webServer) ? config.webServer[0] : config.webServer;

    expect(config.testDir).toBe("e2e");
    expect(config.use?.baseURL).toBe("http://127.0.0.1:4999");
    expect(webServer?.command).toBe(
      "pnpm exec vite preview --host 127.0.0.1 --port 4999 --strictPort",
    );
    expect(webServer?.command).not.toMatch(/build/);
    expect(webServer?.reuseExistingServer).toBe(false);
    expect(config.projects?.map((p) => p.name)).toEqual([
      "phone-portrait",
      "desktop-landscape",
      "square",
    ]);
    expect(PLAYABLES_VIEWPORT_PROJECTS).toHaveLength(3);
  });

  it("respects explicit port and testDir options", () => {
    const config = createPlayablesConfig({ port: 5123, testDir: "specs" });
    const webServer = Array.isArray(config.webServer) ? config.webServer[0] : config.webServer;
    expect(config.testDir).toBe("specs");
    expect(config.use?.baseURL).toBe("http://127.0.0.1:5123");
    expect(webServer?.url).toBe("http://127.0.0.1:5123");
  });
});

describe("installFakeYtgame and fakeSdkScript", () => {
  it("simulates Playables lifecycle, save ordering, pause/resume, audio, and language", async () => {
    const scope: { ytgame?: PlayablesHost; __ytgameFake?: FakeSdkControls } = {};
    installFakeYtgame(
      { language: "vi-VN", audioEnabled: false, savedData: '{"v":1,"d":{}}' },
      scope,
    );

    const sdk = scope.ytgame;
    const controls = scope.__ytgameFake;
    expect(sdk?.IN_PLAYABLES_ENV).toBe(true);
    expect(controls).toBeDefined();
    if (!sdk || !controls) throw new Error("Fake SDK did not install");

    await expect(sdk.game.saveData('{"v":1,"d":{"ok":true}}')).rejects.toThrow(
      /saveData before loadData/,
    );
    expect(await sdk.game.loadData()).toBe('{"v":1,"d":{}}');
    await sdk.game.saveData('{"v":1,"d":{"ok":true}}');
    expect(controls.savedData).toBe('{"v":1,"d":{"ok":true}}');

    sdk.game.firstFrameReady();
    sdk.game.gameReady();
    expect(await sdk.system.getLanguage()).toBe("vi-VN");

    const events: string[] = [];
    const offPause = sdk.system.onPause(() => events.push("pause"));
    const offResume = sdk.system.onResume(() => events.push("resume"));
    const offAudio = sdk.system.onAudioEnabledChange((enabled) => events.push(`audio:${enabled}`));

    expect(sdk.system.isAudioEnabled()).toBe(false);
    controls.pause();
    controls.resume();
    controls.setAudioEnabled(true);
    expect(sdk.system.isAudioEnabled()).toBe(true);

    offPause();
    offResume();
    offAudio();
    controls.pause();
    controls.resume();
    controls.setAudioEnabled(false);

    expect(events).toEqual(["pause", "resume", "audio:true"]);
    expect(controls.calls.map((c) => c.type)).toEqual([
      "saveData",
      "loadData",
      "saveData",
      "firstFrameReady",
      "gameReady",
      "getLanguage",
    ]);

    const script = fakeSdkScript({ language: "en-US" });
    expect(script).toContain('"language":"en-US"');
    expect(script).toContain("window);");
  });
});

describe("fixture helpers and generic contract decouple game fields", () => {
  it("sanitizes and deduplicates evidence PNG filenames", () => {
    const seen = new Map<string, number>();
    expect(evidenceFilename("first-screen", seen)).toBe("first-screen.png");
    expect(evidenceFilename("first-screen.png", seen)).toBe("first-screen-2.png");
    expect(evidenceFilename("  ../weird name!! ", seen)).toBe("weird-name.png");
    expect(evidenceFilename("...", seen)).toBe("evidence.png");
  });

  it("resolves pixel and normalized drag points and rejects non-finite coordinates", () => {
    const bounds = { x: 10, y: 20, width: 200, height: 400 };
    expect(resolvePoint({ x: 30, y: 50 }, bounds, false)).toEqual({ x: 40, y: 70 });
    expect(resolvePoint({ x: 0.5, y: 0.25 }, bounds, true)).toEqual({ x: 110, y: 120 });
    expect(resolvePoint({ rx: 0.25, ry: 0.75 }, bounds, false)).toEqual({ x: 60, y: 320 });
    expect(() => resolvePoint({ x: Number.NaN, y: 0 }, bounds, false)).toThrow(RangeError);
    expect(() => resolvePoint({ rx: Number.POSITIVE_INFINITY, ry: 0 }, bounds, false)).toThrow(
      RangeError,
    );
  });

  it("collects only images whose bounds intersect the camera view, honouring hidden and transparent parents", () => {
    const image = (key: string, bounds: PhaserProbeRect): unknown => ({
      type: "Image",
      texture: { key },
      visible: true,
      alpha: 1,
      getBounds: () => bounds,
    });
    const game: PhaserProbeGame = {
      textures: { getTextureKeys: () => ["inside", "__DEFAULT", "edge"] },
      scene: {
        getScenes: () => [
          {
            scene: { isVisible: () => true },
            cameras: {
              main: { visible: true, worldView: { x: 0, y: 0, width: 800, height: 600 } },
            },
            children: {
              list: [
                image("inside", { x: 10, y: 10, width: 100, height: 50 }),
                image("edge", { x: 750, y: 0, width: 100, height: 50 }),
                image("offscreen", { x: 900, y: 0, width: 100, height: 50 }),
                image("flat", { x: 10, y: 10, width: 0, height: 50 }),
                {
                  type: "Container",
                  visible: false,
                  list: [image("nested-hidden", { x: 10, y: 10, width: 20, height: 20 })],
                },
                {
                  type: "Container",
                  alpha: 0,
                  list: [image("nested-transparent", { x: 10, y: 10, width: 20, height: 20 })],
                },
                {
                  type: "Container",
                  visible: true,
                  alpha: 1,
                  list: [image("nested-visible", { x: 10, y: 10, width: 20, height: 20 })],
                },
                {
                  type: "Text",
                  texture: { key: "text-texture" },
                  visible: true,
                  alpha: 1,
                  getBounds: () => ({ x: 0, y: 0, width: 50, height: 20 }),
                },
              ],
            },
          },
        ],
      },
    };
    const probe = collectSceneTextureProbe(game);
    expect(probe.loadedTextureKeys).toEqual(["edge", "inside"]);
    expect(probe.visibleImages.map((entry) => entry.key)).toEqual([
      "edge",
      "inside",
      "nested-visible",
    ]);
    expect(collectSceneTextureProbe(undefined)).toEqual({
      loadedTextureKeys: [],
      visibleImages: [],
    });
  });

  it("reads manifest expectations from disk and leaves legacy games without a manifest unchecked", () => {
    const root = mkdtempSync(path.join(tmpdir(), "fanplay-manifest-"));
    try {
      expect(manifestAssetExpectations(root)).toBeUndefined();
      const manifestDir = path.join(root, "public", "generated");
      mkdirSync(manifestDir, { recursive: true });
      const sha256 = "a".repeat(64);
      writeFileSync(
        path.join(manifestDir, "manifest.json"),
        `${JSON.stringify({
          assets: [{ id: "pipe-source", sha256 }, { id: "sprout" }],
        })}\n`,
      );
      expect(manifestAssetExpectations(root)).toEqual([
        { id: "pipe-source", sha256 },
        { id: "sprout", sha256: undefined },
      ]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("exports registerContractTests alias and keeps contract.ts free of bestScore/roundSeconds", async () => {
    expect(registerContractTests).toBe(definePlayablesContract);
    const contractFile = path.join(path.dirname(fileURLToPath(import.meta.url)), "contract.ts");
    const source = await readFile(contractFile, "utf8");
    const codeLines = source
      .split("\n")
      .filter((line) => !line.trimStart().startsWith("*") && !line.trimStart().startsWith("//"))
      .join("\n");
    expect(codeLines).not.toContain("bestScore");
    expect(codeLines).not.toContain("roundSeconds");
    expect(codeLines).not.toContain("timeLeftMs");
  });
});

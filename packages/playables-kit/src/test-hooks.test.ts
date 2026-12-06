import { afterEach, describe, expect, it, vi } from "vitest";
import { createLocalHost } from "./local-host.ts";
import { createSaveStore } from "./save.ts";
import {
  e2eBoolean,
  e2eNumber,
  e2eString,
  publishDebugState,
  registerSaveRoundTrip,
  type DebugState,
  type StepControllableGame,
} from "./test-hooks.ts";

function clearE2EGlobals(): void {
  globalThis.__FANPLAY_E2E__ = undefined;
  globalThis.__fanplay = undefined;
  globalThis.__fanplayRunner = undefined;
  globalThis.__fanplaySave = undefined;
}

afterEach(() => {
  clearE2EGlobals();
});

describe("test-hooks", () => {
  it("stays completely inert when __FANPLAY_E2E__ is absent", () => {
    const state: DebugState = {
      frame: 10,
      paused: false,
      muted: false,
      language: "en",
      game: { level: 1 },
    };
    publishDebugState(state);
    registerSaveRoundTrip({
      read: () => ({ level: 1 }),
      writeSample: () => Promise.resolve({ level: 2 }),
    });

    expect(e2eNumber("speed", 5)).toBe(5);
    expect(e2eBoolean("skipIntro", false)).toBe(false);
    expect(e2eString("mode", "classic")).toBe("classic");
    expect(globalThis.__fanplay).toBeUndefined();
    expect(globalThis.__fanplayRunner).toBeUndefined();
    expect(globalThis.__fanplaySave).toBeUndefined();
  });

  it("reads typed E2E overrides and falls back on missing or mistyped values", async () => {
    globalThis.__FANPLAY_E2E__ = {
      roundSeconds: 12,
      game: {
        speed: 42,
        badNum: Number.NaN,
        infNum: Number.POSITIVE_INFINITY,
        skipIntro: true,
        mode: "zen",
      },
    };

    expect(e2eNumber("speed", 5)).toBe(42);
    expect(e2eNumber("badNum", 5)).toBe(5);
    expect(e2eNumber("infNum", 5)).toBe(5);
    expect(e2eNumber("mode", 5)).toBe(5);
    expect(e2eNumber("unset", 5)).toBe(5);

    expect(e2eBoolean("skipIntro", false)).toBe(true);
    expect(e2eBoolean("speed", false)).toBe(false);
    expect(e2eBoolean("unset", true)).toBe(true);

    expect(e2eString("mode", "classic")).toBe("zen");
    expect(e2eString("speed", "classic")).toBe("classic");
    expect(e2eString("unset", "classic")).toBe("classic");

    vi.resetModules();
    const freshModule = await import("./test-hooks.ts");
    expect(freshModule.e2eConfig?.roundSeconds).toBe(12);
  });

  it("publishes live debug state and switches loop callbacks for headless fast-forwarding", () => {
    globalThis.__FANPLAY_E2E__ = {};
    let frame = 1;
    const steps: string[] = [];
    const controllable: StepControllableGame = {
      loop: {
        callback: () => {
          steps.push("initial");
        },
      },
      step(time, delta) {
        steps.push(`render:${time}:${delta}`);
      },
      headlessStep(time, delta) {
        steps.push(`headless:${time}:${delta}`);
      },
    };

    publishDebugState(
      {
        get frame() {
          return frame;
        },
        paused: false,
        muted: true,
        language: "vi",
        game: { stage: "ready" },
      },
      controllable,
    );

    frame = 9;
    expect(globalThis.__fanplay?.frame).toBe(9);
    expect(globalThis.__fanplay?.language).toBe("vi");

    globalThis.__fanplayRunner?.setHeadless(true);
    controllable.loop.callback(100, 16);
    globalThis.__fanplayRunner?.setHeadless(false);
    controllable.loop.callback(116, 16);

    expect(steps).toEqual(["headless:100:16", "render:116:16"]);
  });

  it("wires generic save round-trip hooks without assuming game field names", async () => {
    interface PuzzleSave {
      unlockedChapters: string[];
      starsByChapter: Record<string, number>;
    }

    globalThis.__FANPLAY_E2E__ = {};
    const host = createLocalHost();
    const store = createSaveStore<PuzzleSave>(host, {
      version: 3,
      initial: () => ({ unlockedChapters: ["intro"], starsByChapter: {} }),
    });
    let sceneSave = await store.load();

    publishDebugState(
      {
        frame: 1,
        paused: false,
        muted: false,
        language: "en",
        game: {},
      },
      {
        save: {
          read: () => structuredClone(sceneSave),
          writeSample: async () => {
            const next: PuzzleSave = {
              unlockedChapters: [...sceneSave.unlockedChapters, "forest"],
              starsByChapter: { ...sceneSave.starsByChapter, intro: 3 },
            };
            sceneSave = next;
            await store.save(next);
            return structuredClone(next);
          },
        },
      },
    );

    expect(globalThis.__fanplaySave?.readSave()).toEqual({
      unlockedChapters: ["intro"],
      starsByChapter: {},
    });

    const written = await globalThis.__fanplaySave?.writeSampleSave();
    expect(written).toEqual({
      unlockedChapters: ["intro", "forest"],
      starsByChapter: { intro: 3 },
    });
    expect(JSON.parse(host.savedData)).toEqual({
      v: 3,
      d: {
        unlockedChapters: ["intro", "forest"],
        starsByChapter: { intro: 3 },
      },
    });
  });
});

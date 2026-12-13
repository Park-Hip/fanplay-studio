import { afterEach, describe, expect, it, vi } from "vitest";
import { createLocalHost } from "./local-host.ts";
import { createSaveStore } from "./save.ts";
import {
  e2eBoolean,
  e2eNumber,
  e2eString,
  publishDebugState,
  registerInvariants,
  registerLevelPlaythrough,
  registerSaveRoundTrip,
  type DebugState,
  type StepControllableGame,
} from "./test-hooks.ts";

function clearE2EGlobals(): void {
  globalThis.__FANPLAY_E2E__ = undefined;
  globalThis.__fanplay = undefined;
  globalThis.__fanplayRunner = undefined;
  globalThis.__fanplaySave = undefined;
  globalThis.__fanplayInvariants = undefined;
  globalThis.__fanplayPlaythrough = undefined;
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
    registerInvariants(() => "soft-lock");

    expect(e2eNumber("speed", 5)).toBe(5);
    expect(e2eBoolean("skipIntro", false)).toBe(false);
    expect(e2eString("mode", "classic")).toBe("classic");
    expect(globalThis.__fanplay).toBeUndefined();
    expect(globalThis.__fanplayRunner).toBeUndefined();
    expect(globalThis.__fanplaySave).toBeUndefined();
    expect(globalThis.__fanplayInvariants).toBeUndefined();
    expect(globalThis.__fanplayPlaythrough).toBeUndefined();
  });

  it("stays inert for the playthrough hook when __FANPLAY_E2E__ is absent", () => {
    registerLevelPlaythrough<{ cell: number }>({
      levelCount: () => 3,
      currentLevel: () => 1,
      status: () => "playing",
      solution: () => [{ cell: 1 }],
      pointFor: () => ({ x: 10, y: 20 }),
      nextLevelPoint: () => null,
    });
    expect(globalThis.__fanplayPlaythrough).toBeUndefined();
  });

  it("probes a registered playthrough hook and clears it on publishDebugState", () => {
    globalThis.__FANPLAY_E2E__ = {};
    let level = 1;
    let status: "playing" | "won" | "lost" = "playing";
    registerLevelPlaythrough<{ cell: number }>({
      levelCount: () => 3,
      currentLevel: () => level,
      status: () => status,
      solution: (requested) => (requested === 2 ? [{ cell: 2 }, { cell: 5 }] : [{ cell: 1 }]),
      pointFor: (step) => ({ x: step.cell * 10, y: 20 }),
      nextLevelPoint: () => (status === "won" ? { x: 300, y: 400 } : null),
    });

    expect(globalThis.__fanplayPlaythrough?.levelCount()).toBe(3);
    expect(globalThis.__fanplayPlaythrough?.currentLevel()).toBe(1);
    expect(globalThis.__fanplayPlaythrough?.status()).toBe("playing");
    expect(globalThis.__fanplayPlaythrough?.solution(2)).toEqual([{ cell: 2 }, { cell: 5 }]);
    expect(globalThis.__fanplayPlaythrough?.pointFor({ cell: 4 })).toEqual({ x: 40, y: 20 });
    expect(globalThis.__fanplayPlaythrough?.nextLevelPoint()).toBeNull();

    // Republishing debug state (scene restart) drops the stale hook until it re-registers.
    publishDebugState({ frame: 1, paused: false, muted: false, language: "en", game: {} });
    expect(globalThis.__fanplayPlaythrough).toBeUndefined();

    level = 2;
    status = "won";
    registerLevelPlaythrough({
      levelCount: () => 3,
      currentLevel: () => level,
      status: () => status,
      solution: () => [],
      pointFor: () => ({ x: 0, y: 0 }),
      nextLevelPoint: () => ({ x: 300, y: 400 }),
    });
    expect(globalThis.__fanplayPlaythrough?.currentLevel()).toBe(2);
    expect(globalThis.__fanplayPlaythrough?.status()).toBe("won");
    expect(globalThis.__fanplayPlaythrough?.nextLevelPoint()).toEqual({ x: 300, y: 400 });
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

  it("evaluates game-declared invariants from DebugState, PublishDebugOptions, and registerInvariants", () => {
    globalThis.__FANPLAY_E2E__ = {};
    let legalMoves = 2;
    let stuckSeconds = 0;

    publishDebugState(
      {
        frame: 5,
        paused: false,
        muted: false,
        language: "en",
        game: {},
        get invariants() {
          return stuckSeconds > 10 ? ["state stalled for over 10s"] : [];
        },
      },
      {
        checkInvariants: () => (legalMoves <= 0 ? "soft-lock: no legal moves remaining" : null),
        invariants: [
          {
            name: "non-negative-moves",
            check: () => (legalMoves >= 0 ? true : `negative (${legalMoves})`),
          },
        ],
      },
    );

    expect(globalThis.__fanplayInvariants?.checkInvariants()).toEqual([]);

    legalMoves = 0;
    expect(globalThis.__fanplayInvariants?.checkInvariants()).toEqual([
      "soft-lock: no legal moves remaining",
    ]);

    legalMoves = -1;
    stuckSeconds = 12;
    expect(globalThis.__fanplayInvariants?.checkInvariants()).toEqual([
      "state stalled for over 10s",
      "soft-lock: no legal moves remaining",
      "non-negative-moves: negative (-1)",
    ]);

    stuckSeconds = 0;
    registerInvariants(() => {
      throw new Error("corrupt board");
    });
    expect(globalThis.__fanplayInvariants?.checkInvariants()).toEqual([
      "Invariant check threw: corrupt board",
    ]);
  });
});

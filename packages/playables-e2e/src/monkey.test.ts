import { chromium } from "@playwright/test";
import { afterEach, describe, expect, it } from "vitest";
import { publishDebugState } from "@fanplay/playables-kit/test-hooks";
import { fakeSdkScript } from "./fake-sdk.ts";
import { resolvePoint } from "./fixtures.ts";
import {
  createMonkeyPrng,
  DEFAULT_MONKEY_SEED,
  MONKEY_SEED_ENV,
  MonkeyFailureError,
  parseMonkeySeedFromLog,
  resolveMonkeySeed,
  runMonkeySession,
  type MonkeyTarget,
  type MonkeyViewport,
} from "./monkey.ts";

function clearE2EGlobals(): void {
  globalThis.__FANPLAY_E2E__ = undefined;
  globalThis.__fanplay = undefined;
  globalThis.__fanplayRunner = undefined;
  globalThis.__fanplaySave = undefined;
  globalThis.__fanplayInvariants = undefined;
}

afterEach(() => {
  clearE2EGlobals();
});

interface FixtureGameOptions {
  softLockAfterInteractions?: number;
  consoleErrorAtStep?: number;
  pageErrorAtStep?: number;
  ignorePause?: boolean;
}

/**
 * Deterministic stateful puzzle fixture wired to the real `@fanplay/playables-kit/test-hooks`
 * `publishDebugState` API so tests verify end-to-end invariant detection and seed replay.
 */
function createStatefulFixture(config: FixtureGameOptions = {}): {
  target: MonkeyTarget;
  viewport: () => MonkeyViewport;
} {
  let viewport: MonkeyViewport = { width: 412, height: 915 };
  let frame = 0;
  let paused = false;
  let interactions = 0;
  let legalMoves = 4;
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  const recordInteraction = (nx: number, ny: number): void => {
    if (paused) return;
    interactions += 1;
    if (config.consoleErrorAtStep !== undefined && interactions === config.consoleErrorAtStep) {
      consoleErrors.push(`Console error triggered on interaction #${interactions}`);
    }
    if (config.pageErrorAtStep !== undefined && interactions === config.pageErrorAtStep) {
      pageErrors.push(`Uncaught TypeError on interaction #${interactions}`);
    }
    // Intentional soft-lock: once enough moves push the token into the upper-left dead-end or
    // exceed the configured trap threshold, legal moves drop to 0 while still in "playing" phase.
    if (
      config.softLockAfterInteractions !== undefined &&
      interactions >= config.softLockAfterInteractions &&
      nx + ny < 1.35
    ) {
      legalMoves = 0;
    }
  };

  const target: MonkeyTarget = {
    page: {
      viewportSize: () => ({ ...viewport }),
      setViewportSize(size) {
        viewport = { ...size };
        return Promise.resolve();
      },
    },
    open() {
      globalThis.__FANPLAY_E2E__ = {};
      frame = 10;
      paused = false;
      interactions = 0;
      legalMoves = 4;
      publishDebugState(
        {
          get frame() {
            return frame;
          },
          get paused() {
            return paused;
          },
          muted: false,
          language: "en",
          get game() {
            return { phase: "playing", interactions, legalMoves };
          },
        },
        {
          checkInvariants: () =>
            legalMoves === 0
              ? `soft-lock: board entered dead-end with 0 legal moves after ${interactions} inputs`
              : null,
        },
      );
      return Promise.resolve();
    },
    advance(ms) {
      if (!paused || config.ignorePause === true) {
        frame += Math.max(1, Math.ceil(ms / 16));
      }
      return Promise.resolve();
    },
    state: () => Promise.resolve({ frame, paused }),
    checkInvariants: () => Promise.resolve(globalThis.__fanplayInvariants?.checkInvariants() ?? []),
    consoleErrors: () => [...consoleErrors],
    pageErrors: () => [...pageErrors],
    tap(x, y) {
      recordInteraction(x / viewport.width, y / viewport.height);
      frame += 1;
      return Promise.resolve();
    },
    drag(from, to) {
      const bounds = { x: 0, y: 0, width: viewport.width, height: viewport.height };
      const start = resolvePoint(from, bounds, false);
      const end = resolvePoint(to, bounds, false);
      recordInteraction(
        (start.x + end.x) / (2 * viewport.width),
        (start.y + end.y) / (2 * viewport.height),
      );
      frame += 1;
      return Promise.resolve();
    },
    sdk(action) {
      paused = action === "pause";
      return Promise.resolve();
    },
  };

  return { target, viewport: () => ({ ...viewport }) };
}

describe("seeded monkey PRNG and seed parsing", () => {
  it("resolves default, numeric, hex, and string seeds deterministically", () => {
    expect(resolveMonkeySeed(undefined, {})).toBe(DEFAULT_MONKEY_SEED);
    expect(resolveMonkeySeed("   ", {})).toBe(DEFAULT_MONKEY_SEED);
    expect(resolveMonkeySeed(undefined, { [MONKEY_SEED_ENV]: "424242" })).toBe(424242);
    expect(resolveMonkeySeed(undefined, { [MONKEY_SEED_ENV]: "0x00c0ffee" })).toBe(0x00c0_ffee);
    expect(resolveMonkeySeed("repro-case-67", {})).toBe(resolveMonkeySeed("repro-case-67", {}));
    expect(() => resolveMonkeySeed(Number.NaN, {})).toThrow(RangeError);

    const a = createMonkeyPrng(123456);
    const b = createMonkeyPrng(123456);
    const c = createMonkeyPrng(123457);
    const seqA = Array.from({ length: 8 }, () => a.next());
    const seqB = Array.from({ length: 8 }, () => b.next());
    const seqC = Array.from({ length: 8 }, () => c.next());
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);
  });

  it("exercises taps, drags, pause/resume, and viewport resizes and restores initial viewport", async () => {
    const logs: string[] = [];
    const fixture = createStatefulFixture();
    const summary = await runMonkeySession(fixture.target, {
      steps: 32,
      logger: (line) => logs.push(line),
      env: {},
    });

    expect(summary.seed).toBe(DEFAULT_MONKEY_SEED);
    expect(parseMonkeySeedFromLog(logs.join("\n"))).toBe(DEFAULT_MONKEY_SEED);
    expect(summary.actionCounts.tap).toBeGreaterThan(0);
    expect(summary.actionCounts.drag).toBeGreaterThan(0);
    expect(summary.actionCounts["pause-resume"]).toBeGreaterThan(0);
    expect(summary.actionCounts.resize).toBeGreaterThan(0);
    expect(fixture.viewport()).toEqual({ width: 412, height: 915 });
  });

  it("fails immediately on console errors, uncaught page errors, and broken pause freeze", async () => {
    const consoleFixture = createStatefulFixture({ consoleErrorAtStep: 2 });
    await expect(
      runMonkeySession(consoleFixture.target, { seed: 77, steps: 12, logger: () => undefined }),
    ).rejects.toMatchObject({
      name: "MonkeyFailureError",
      kind: "console-error",
      seed: 77,
    });

    const pageErrorFixture = createStatefulFixture({ pageErrorAtStep: 1 });
    await expect(
      runMonkeySession(pageErrorFixture.target, { seed: 88, steps: 12, logger: () => undefined }),
    ).rejects.toMatchObject({
      name: "MonkeyFailureError",
      kind: "page-error",
      seed: 88,
    });

    const brokenPauseFixture = createStatefulFixture({ ignorePause: true });
    await expect(
      runMonkeySession(brokenPauseFixture.target, {
        seed: DEFAULT_MONKEY_SEED,
        steps: 24,
        logger: () => undefined,
      }),
    ).rejects.toMatchObject({
      name: "MonkeyFailureError",
      kind: "invariant",
    });
  });

  it("fails on an intentional soft-lock fixture and reproduces the exact failure from the printed seed (ADR-003 #3)", async () => {
    const firstLogs: string[] = [];
    const firstFixture = createStatefulFixture({ softLockAfterInteractions: 3 });

    let firstFailure: MonkeyFailureError | undefined;
    try {
      await runMonkeySession(firstFixture.target, {
        seed: 2026_0067,
        steps: 24,
        logger: (line) => firstLogs.push(line),
      });
    } catch (error: unknown) {
      if (error instanceof MonkeyFailureError) firstFailure = error;
      else throw error;
    }

    expect(firstFailure).toBeDefined();
    if (!firstFailure) throw new Error("Expected MonkeyFailureError on soft-lock fixture");
    expect(firstFailure.kind).toBe("invariant");
    expect(firstFailure.step).toBeGreaterThan(1);
    expect(firstFailure.violations[0]).toContain("soft-lock:");
    expect(firstFailure.message).toContain(`${MONKEY_SEED_ENV}=20260067`);

    const printedSeed = parseMonkeySeedFromLog(firstLogs.join("\n"));
    expect(printedSeed).toBe(2026_0067);

    // Re-run on a brand-new fixture using ONLY the printed seed via FANPLAY_MONKEY_SEED.
    const replayLogs: string[] = [];
    const replayFixture = createStatefulFixture({ softLockAfterInteractions: 3 });
    let replayFailure: MonkeyFailureError | undefined;
    try {
      await runMonkeySession(replayFixture.target, {
        steps: 24,
        env: { [MONKEY_SEED_ENV]: String(printedSeed) },
        logger: (line) => replayLogs.push(line),
      });
    } catch (error: unknown) {
      if (error instanceof MonkeyFailureError) replayFailure = error;
      else throw error;
    }

    expect(replayFailure).toBeDefined();
    if (!replayFailure) throw new Error("Expected deterministic replay MonkeyFailureError");
    expect(replayFailure.seed).toBe(firstFailure.seed);
    expect(replayFailure.step).toBe(firstFailure.step);
    expect(replayFailure.action).toBe(firstFailure.action);
    expect(replayFailure.violations).toEqual(firstFailure.violations);
    expect(replayFailure.history).toEqual(firstFailure.history);
  });

  it("reproduces a browser canvas soft-lock deterministically in headless Chromium", async () => {
    const html = `<!doctype html>
<html>
  <body style="margin:0;overflow:hidden">
    <canvas id="c" style="display:block;width:100vw;height:100vh"></canvas>
    <script src="https://www.youtube.com/game_api/v1"></script>
    <script>
      const canvas = document.getElementById("c");
      let frame = 1;
      let paused = false;
      let moves = 0;
      let softLocked = false;
      const syncSize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      };
      window.addEventListener("resize", syncSize);
      syncSize();
      ytgame.game.firstFrameReady();
      ytgame.game.loadData().then(() => ytgame.game.gameReady());
      ytgame.system.onPause(() => { paused = true; });
      ytgame.system.onResume(() => { paused = false; });
      const onInput = (clientX, clientY) => {
        if (paused) return;
        moves += 1;
        if (moves >= 3 && clientX < window.innerWidth * 0.75) {
          softLocked = true;
        }
      };
      canvas.addEventListener("mousedown", (e) => onInput(e.clientX, e.clientY));
      canvas.addEventListener("mouseup", (e) => onInput(e.clientX, e.clientY));
      window.__stepSim = (ms) => {
        if (!paused) frame += Math.max(1, Math.ceil(ms / 16));
      };
      window.__fanplay = {
        get frame() { return frame; },
        get paused() { return paused; },
        muted: false,
        language: "en",
        get game() { return { moves, softLocked }; },
        get invariants() {
          return softLocked ? ["soft-lock: no valid moves on canvas board"] : [];
        },
      };
    </script>
  </body>
</html>`;

    const browser = await chromium.launch();
    try {
      const runOnce = async (env: NodeJS.ProcessEnv) => {
        const context = await browser.newContext({ viewport: { width: 600, height: 600 } });
        const page = await context.newPage();
        const consoleErrors: string[] = [];
        const pageErrors: string[] = [];
        const logs: string[] = [];
        page.on("console", (msg) => {
          if (msg.type() === "error") consoleErrors.push(msg.text());
        });
        page.on("pageerror", (err) => pageErrors.push(err.message));

        await page.route("https://www.youtube.com/game_api/v1", (route) =>
          route.fulfill({ contentType: "text/javascript", body: fakeSdkScript({}) }),
        );
        await page.route("http://127.0.0.1:4173/", (route) =>
          route.fulfill({ contentType: "text/html", body: html }),
        );

        const target: MonkeyTarget = {
          page,
          async open() {
            await page.goto("http://127.0.0.1:4173/");
          },
          async advance(ms) {
            await page.evaluate((delta) => {
              (window as unknown as { __stepSim: (n: number) => void }).__stepSim(delta);
            }, ms);
          },
          state: () =>
            page.evaluate(() => ({
              frame: window.__fanplay?.frame ?? 0,
              paused: window.__fanplay?.paused ?? false,
            })),
          checkInvariants: () => page.evaluate(() => [...(window.__fanplay?.invariants ?? [])]),
          consoleErrors: () => [...consoleErrors],
          pageErrors: () => [...pageErrors],
          async tap(x, y) {
            await page.mouse.click(x, y);
          },
          async drag(from, to) {
            const vp = page.viewportSize() ?? { width: 600, height: 600 };
            const bounds = { x: 0, y: 0, width: vp.width, height: vp.height };
            const s = resolvePoint(from, bounds, false);
            const e = resolvePoint(to, bounds, false);
            await page.mouse.move(s.x, s.y);
            await page.mouse.down();
            await page.mouse.move(e.x, e.y);
            await page.mouse.up();
          },
          sdk: (action) => page.evaluate((a) => window.__ytgameFake?.[a](), action),
        };

        try {
          await runMonkeySession(target, {
            steps: 20,
            env,
            logger: (line) => logs.push(line),
          });
          throw new Error("Expected monkey test to fail on soft-lock");
        } catch (error: unknown) {
          if (!(error instanceof MonkeyFailureError)) throw error;
          return { failure: error, logs };
        } finally {
          await context.close();
        }
      };

      const first = await runOnce({ [MONKEY_SEED_ENV]: "9001" });
      expect(first.failure.kind).toBe("invariant");
      expect(first.failure.violations).toEqual(["soft-lock: no valid moves on canvas board"]);
      const seedFromLog = parseMonkeySeedFromLog(first.logs.join("\n"));
      expect(seedFromLog).toBe(9001);

      const second = await runOnce({ [MONKEY_SEED_ENV]: String(seedFromLog) });
      expect(second.failure.step).toBe(first.failure.step);
      expect(second.failure.action).toBe(first.failure.action);
      expect(second.failure.history).toEqual(first.failure.history);
    } finally {
      await browser.close();
    }
  }, 20_000);
});

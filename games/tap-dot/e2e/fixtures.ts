/**
 * CONTRACT FILE: shared by every factory game. Do not edit in a game; change the template.
 */
import { test as base, expect, type Page } from "@playwright/test";
import type { DebugState, E2EConfig, E2EGameConfig, E2EGameShape } from "../src/test-hooks.ts";
import { fakeSdkScript, type FakeSdkCall, type FakeSdkConfig } from "./fake-sdk.ts";

/** Playwright's fake `requestAnimationFrame` fires on 16ms tick boundaries. */
const CLOCK_STEP_MS = 16;
/** Far enough ahead of boot `Date.now()` that real-time asset/WebGL init can never overtake `pauseAt`. */
const CLOCK_PAUSE_BUFFER_MS = 100_000;
/** Ten 16ms frames fill Phaser's `TimeStep.deltaHistory` (length 10) before gameplay starts. */
const CLOCK_SETTLE_MS = CLOCK_STEP_MS * 10;
const INITIAL_CLOCK_EPOCH = 1_000_000;

export interface GameOptions<TGame extends object & E2EGameShape<TGame> = E2EGameConfig> {
  sdk?: FakeSdkConfig | undefined;
  hooks?: E2EConfig<TGame> | undefined;
}

export interface GameDriver {
  page: Page;
  open<TGame extends object & E2EGameShape<TGame> = E2EGameConfig>(
    options?: GameOptions<TGame>,
  ): Promise<void>;
  /**
   * Advances simulated browser + Phaser time deterministically by `ms` milliseconds
   * (rounded up to the 16ms RAF frame boundary), skipping intermediate WebGL draws and
   * rendering the final frame onto the canvas.
   */
  advance(ms: number): Promise<void>;
  /** Contract state: frame, paused, muted, language, plus the game-specific `game` record. */
  state(): Promise<DebugState>;
  /** The game-specific part of the debug state, typed by the gameplay test. */
  gameState<T>(): Promise<T>;
  calls(): Promise<FakeSdkCall[]>;
  savedData(): Promise<string>;
  tap(x: number, y: number): Promise<void>;
  tapCenter(): Promise<void>;
  sdk(action: "pause" | "resume"): Promise<void>;
  setAudioEnabled(enabled: boolean): Promise<void>;
  /** Saves a screenshot as test evidence. */
  evidence(name: string): Promise<void>;
}

/**
 * Every test gets a `game` driver. Requests outside the local server are blocked and fail the
 * test: Playables forbids network calls, and assets must be bundled.
 */
export const test = base.extend<{ game: GameDriver }>({
  game: async ({ page }, use, testInfo) => {
    const external: string[] = [];
    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, async (route) => {
      external.push(route.request().url());
      await route.abort();
    });

    let clockInstalled = false;
    const hasTouch = testInfo.project.use.hasTouch === true;
    const driver: GameDriver = {
      page,
      async open(options: GameOptions = {}) {
        const { sdk = {}, hooks = {} } = options;
        await page.unroute("https://www.youtube.com/game_api/v1");
        await page.route("https://www.youtube.com/game_api/v1", (route) =>
          route.fulfill({ contentType: "text/javascript", body: fakeSdkScript(sdk) }),
        );
        await page.addInitScript((config) => {
          window.__FANPLAY_E2E__ = config;
        }, hooks);

        if (!clockInstalled) {
          await page.clock.install({ time: INITIAL_CLOCK_EPOCH });
          clockInstalled = true;
        } else {
          await page.clock.resume();
        }

        await page.goto("/");
        await expect
          .poll(() => driver.calls().then((c) => c.map((call) => call.type)))
          .toContain("gameReady");

        const nowInPage = await page.evaluate(() => Date.now());
        const pauseTarget =
          Math.ceil((nowInPage + CLOCK_PAUSE_BUFFER_MS) / CLOCK_STEP_MS) * CLOCK_STEP_MS;
        await page.clock.pauseAt(pauseTarget);
        await driver.advance(CLOCK_SETTLE_MS);
      },
      async advance(ms) {
        if (!Number.isFinite(ms)) {
          throw new RangeError(`game.advance(ms) requires a finite duration, got ${ms}`);
        }
        if (ms <= 0) return;
        const alignedMs = Math.ceil(ms / CLOCK_STEP_MS) * CLOCK_STEP_MS;
        if (alignedMs > CLOCK_STEP_MS) {
          await page.evaluate(() => window.__fanplayRunner?.setHeadless(true));
          try {
            await page.clock.runFor(alignedMs - CLOCK_STEP_MS);
          } finally {
            await page.evaluate(() => window.__fanplayRunner?.setHeadless(false));
          }
        }
        await page.clock.runFor(CLOCK_STEP_MS);
      },
      state: () =>
        page.evaluate(() => {
          if (!window.__fanplay) throw new Error("Test hooks are not published");
          // JSON round-trip evaluates the live getters into plain values.
          return JSON.parse(JSON.stringify(window.__fanplay)) as DebugState;
        }),
      gameState: async <T>() => (await driver.state()).game as T,
      calls: () => page.evaluate(() => window.__ytgameFake?.calls ?? []),
      savedData: () => page.evaluate(() => window.__ytgameFake?.savedData ?? ""),
      async tap(x, y) {
        if (hasTouch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
        await page.clock.runFor(CLOCK_STEP_MS);
      },
      async tapCenter() {
        const viewport = page.viewportSize();
        if (!viewport) throw new Error("No viewport");
        await driver.tap(viewport.width / 2, viewport.height / 2);
      },
      sdk: (action) => page.evaluate((a) => window.__ytgameFake?.[a](), action),
      setAudioEnabled: (enabled) =>
        page.evaluate((e) => window.__ytgameFake?.setAudioEnabled(e), enabled),
      async evidence(name) {
        await testInfo.attach(name, { body: await page.screenshot(), contentType: "image/png" });
      },
    };

    await use(driver);
    // The SDK route is registered last, so Playwright serves it before the catch-all sees it.
    expect(external, "the game made network requests outside its bundle").toEqual([]);
  },
});

export { expect };

/**
 * CONTRACT FILE: shared by every factory game. Do not edit in a game; change the template.
 */
import { test as base, expect, type Page } from "@playwright/test";
import type { DebugState, E2EConfig } from "../src/test-hooks.ts";
import { fakeSdkScript, type FakeSdkCall, type FakeSdkConfig } from "./fake-sdk.ts";

export interface GameOptions {
  sdk?: FakeSdkConfig;
  hooks?: E2EConfig;
}

export interface GameDriver {
  page: Page;
  open(options?: GameOptions): Promise<void>;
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

    const hasTouch = testInfo.project.use.hasTouch === true;
    const driver: GameDriver = {
      page,
      async open({ sdk = {}, hooks = {} } = {}) {
        await page.route("https://www.youtube.com/game_api/v1", (route) =>
          route.fulfill({ contentType: "text/javascript", body: fakeSdkScript(sdk) }),
        );
        await page.addInitScript((config) => {
          window.__FANPLAY_E2E__ = config;
        }, hooks);
        await page.goto("/");
        await expect
          .poll(() => driver.calls().then((c) => c.map((call) => call.type)))
          .toContain("gameReady");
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

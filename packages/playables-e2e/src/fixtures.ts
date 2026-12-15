import { test as base, expect, type Page } from "@playwright/test";
import type {
  DebugState,
  E2EConfig,
  E2EGameConfig,
  E2EGameShape,
} from "@fanplay/playables-kit/test-hooks";
import { fakeSdkScript, type FakeSdkCall, type FakeSdkConfig } from "./fake-sdk.ts";

/** Playwright's fake `requestAnimationFrame` fires on 16ms tick boundaries. */
const CLOCK_STEP_MS = 16;
/** Far enough ahead of boot `Date.now()` that real-time asset/WebGL init never overtakes `pauseAt`. */
const CLOCK_PAUSE_BUFFER_MS = 100_000;
/** Ten 16ms frames fill Phaser's `TimeStep.deltaHistory` (length 10) before gameplay starts. */
const CLOCK_SETTLE_MS = CLOCK_STEP_MS * 10;
const INITIAL_CLOCK_EPOCH = 1_000_000;

export interface GameOptions<TGame extends object & E2EGameShape<TGame> = E2EGameConfig> {
  sdk?: FakeSdkConfig | undefined;
  hooks?: E2EConfig<TGame> | undefined;
}

/** Canvas/viewport CSS-pixel coordinates (`{ x, y }`) or `[0..1]` normalized ratios (`{ rx, ry }`). */
export type DragPoint =
  { readonly x: number; readonly y: number } | { readonly rx: number; readonly ry: number };

export interface DragOptions {
  /** Number of intermediate pointer-move steps from `from` to `to` (default: `8`). */
  steps?: number | undefined;
  /** Interpret `{ x, y }` coordinates as `[0..1]` ratios of the target bounds. */
  normalized?: boolean | undefined;
  /** Coordinate frame for `{ x, y }` or normalized ratios (default: `"canvas"`). */
  space?: "canvas" | "viewport" | undefined;
  /** Simulated game time in ms to advance across the drag before releasing (default: `0`). */
  durationMs?: number | undefined;
}

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One visible Phaser `Image` in the running game, keyed by its texture key. */
export interface VisibleSceneImage {
  readonly key: string;
  readonly width: number;
  readonly height: number;
}

/**
 * What the running Phaser game actually holds: texture keys loaded into the texture
 * manager (Phaser internals such as `__DEFAULT` excluded) and image objects that are
 * visible in an active scene, inherit visible/alpha from their parents, and whose
 * bounds intersect the scene camera view. Loaded alone does not prove display, and
 * intersecting the view does not prove nothing occludes the image; tests assert both
 * together and screenshots remain the layout evidence.
 */
export interface SceneTextureProbe {
  readonly loadedTextureKeys: readonly string[];
  readonly visibleImages: readonly VisibleSceneImage[];
}

export interface PhaserProbeRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface PhaserProbeObject {
  readonly type?: unknown;
  readonly texture?: { readonly key?: unknown } | undefined;
  readonly visible?: unknown;
  readonly alpha?: unknown;
  readonly getBounds?: (() => PhaserProbeRect | undefined) | undefined;
  readonly x?: unknown;
  readonly y?: unknown;
  readonly originX?: unknown;
  readonly originY?: unknown;
  readonly displayWidth?: unknown;
  readonly displayHeight?: unknown;
  readonly list?: unknown;
}

interface PhaserProbeScene {
  readonly scene?: { readonly isVisible?: (() => boolean) | undefined } | undefined;
  readonly cameras?:
    | {
        readonly main?:
          | {
              readonly visible?: unknown;
              readonly worldView?: PhaserProbeRect | undefined;
            }
          | undefined;
      }
    | undefined;
  readonly scale?: { readonly width?: unknown; readonly height?: unknown } | undefined;
  readonly children?: { readonly list?: unknown } | undefined;
}

export interface PhaserProbeGame {
  readonly textures?:
    | {
        readonly getTextureKeys?: (() => string[]) | undefined;
        readonly list?: Readonly<Record<string, unknown>> | undefined;
      }
    | undefined;
  readonly scene?:
    | {
        readonly getScenes?: ((active?: boolean) => PhaserProbeScene[]) | undefined;
      }
    | undefined;
}

/**
 * Self-contained on purpose: Playwright serializes exactly this function into the page,
 * so it may not close over module helpers. Unit tests call it with a fake game instead.
 * Without an argument it reads `window.__phaserGame`, which games publish only under E2E.
 */
export function collectSceneTextureProbe(gameLike?: PhaserProbeGame): SceneTextureProbe {
  const game =
    gameLike ??
    (typeof window !== "undefined"
      ? (window as unknown as { __phaserGame?: PhaserProbeGame }).__phaserGame
      : undefined);
  if (!game) return { loadedTextureKeys: [], visibleImages: [] };
  const rawLoaded =
    typeof game.textures?.getTextureKeys === "function"
      ? game.textures.getTextureKeys()
      : Object.keys(game.textures?.list ?? {});
  const loadedTextureKeys = rawLoaded
    .filter((key) => typeof key === "string" && key.length > 0 && !key.startsWith("__"))
    .sort((a, b) => a.localeCompare(b));
  const visibleImages: VisibleSceneImage[] = [];
  const intersects = (a: PhaserProbeRect, b: PhaserProbeRect): boolean =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  const boundsOf = (object: PhaserProbeObject): PhaserProbeRect | undefined => {
    if (typeof object.getBounds === "function") {
      try {
        const rect = object.getBounds();
        return rect &&
          typeof rect.x === "number" &&
          typeof rect.y === "number" &&
          typeof rect.width === "number" &&
          typeof rect.height === "number"
          ? rect
          : undefined;
      } catch {
        return undefined;
      }
    }
    const { displayWidth, displayHeight, x, y } = object;
    if (
      typeof displayWidth !== "number" ||
      typeof displayHeight !== "number" ||
      typeof x !== "number" ||
      typeof y !== "number"
    ) {
      return undefined;
    }
    const originX = typeof object.originX === "number" ? object.originX : 0.5;
    const originY = typeof object.originY === "number" ? object.originY : 0.5;
    return {
      x: x - displayWidth * originX,
      y: y - displayHeight * originY,
      width: displayWidth,
      height: displayHeight,
    };
  };
  const visit = (
    objects: unknown,
    parentVisible: boolean,
    parentAlpha: number,
    view: PhaserProbeRect | undefined,
  ): void => {
    if (!Array.isArray(objects)) return;
    for (const raw of objects) {
      if (typeof raw !== "object" || raw === null) continue;
      const object = raw as PhaserProbeObject;
      const ownAlpha = typeof object.alpha === "number" ? object.alpha : 1;
      const alpha = parentAlpha * ownAlpha;
      const visible = parentVisible && object.visible !== false && alpha > 0;
      const key = object.texture?.key;
      if (visible && object.type === "Image" && typeof key === "string" && key.length > 0) {
        const bounds = boundsOf(object);
        if (
          bounds &&
          bounds.width > 0 &&
          bounds.height > 0 &&
          (!view || intersects(bounds, view))
        ) {
          visibleImages.push({ key, width: bounds.width, height: bounds.height });
        }
      }
      if (Array.isArray(object.list)) visit(object.list, visible, alpha, view);
    }
  };
  const scenes = typeof game.scene?.getScenes === "function" ? game.scene.getScenes(true) : [];
  for (const scene of scenes) {
    const camera = scene.cameras?.main;
    if (camera?.visible === false) continue;
    const sceneVisible =
      typeof scene.scene?.isVisible === "function" ? scene.scene.isVisible() : true;
    let view = camera?.worldView;
    if (!view) {
      const scaleWidth = scene.scale?.width;
      const scaleHeight = scene.scale?.height;
      if (
        typeof scaleWidth === "number" &&
        typeof scaleHeight === "number" &&
        scaleWidth > 0 &&
        scaleHeight > 0
      ) {
        view = { x: 0, y: 0, width: scaleWidth, height: scaleHeight };
      }
    }
    visit(scene.children?.list, sceneVisible, 1, view);
  }
  visibleImages.sort((a, b) => a.key.localeCompare(b.key));
  return { loadedTextureKeys, visibleImages };
}

export interface GameDriver {
  page: Page;
  open<TGame extends object & E2EGameShape<TGame> = E2EGameConfig>(
    options?: GameOptions<TGame>,
  ): Promise<void>;
  /** Advances simulated browser + Phaser time deterministically by `ms` milliseconds. */
  advance(ms: number): Promise<void>;
  /** Contract state: frame, paused, muted, language, plus the game-specific `game` record. */
  state(): Promise<DebugState>;
  /** The game-specific part of the debug state, typed by the gameplay test. */
  gameState<T>(): Promise<T>;
  /** Reads the game's live loaded save state via its registered `SaveRoundTripHook`. */
  readSave<TSave = unknown>(): Promise<TSave>;
  /** Triggers a sample save via the game's registered `SaveRoundTripHook` and returns it. */
  writeSampleSave<TSave = unknown>(): Promise<TSave>;
  /** Evaluates optional game-declared invariants (e.g. soft-lock detection) and returns violation messages. */
  checkInvariants(): Promise<string[]>;
  /** Walks the running Phaser scene (via `window.__phaserGame`) for loaded textures and visible images. */
  sceneTextures(): Promise<SceneTextureProbe>;
  calls(): Promise<FakeSdkCall[]>;
  savedData(): Promise<string>;
  consoleErrors(): readonly string[];
  pageErrors(): readonly string[];
  tap(x: number, y: number): Promise<void>;
  tapCenter(): Promise<void>;
  /** Smoothly drags from `from` to `to` using touch or mouse events and settles one Phaser frame. */
  drag(from: DragPoint, to: DragPoint, options?: DragOptions): Promise<void>;
  sdk(action: "pause" | "resume"): Promise<void>;
  setAudioEnabled(enabled: boolean): Promise<void>;
  /** Writes a PNG screenshot to `testInfo.outputPath()` and attaches `{ path }` to the report. */
  evidence(name: string): Promise<string>;
}

export function evidenceFilename(name: string, seen: Map<string, number>): string {
  const stem =
    name
      .trim()
      .replace(/\.png$/i, "")
      .replace(/[^a-zA-Z0-9._-]+/g, "-")
      .replace(/^[.-]+|[.-]+$/g, "") || "evidence";
  const count = (seen.get(stem) ?? 0) + 1;
  seen.set(stem, count);
  return count === 1 ? `${stem}.png` : `${stem}-${count}.png`;
}

export function resolvePoint(
  point: DragPoint,
  bounds: Bounds,
  normalized: boolean,
): { x: number; y: number } {
  if ("rx" in point) {
    if (!Number.isFinite(point.rx) || !Number.isFinite(point.ry)) {
      throw new RangeError("game.drag() requires finite normalized coordinates");
    }
    return { x: bounds.x + point.rx * bounds.width, y: bounds.y + point.ry * bounds.height };
  }
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("game.drag() requires finite coordinates");
  }
  if (normalized) {
    return { x: bounds.x + point.x * bounds.width, y: bounds.y + point.y * bounds.height };
  }
  return { x: bounds.x + point.x, y: bounds.y + point.y };
}

async function resolveDragBounds(page: Page, space: "canvas" | "viewport"): Promise<Bounds> {
  if (space === "canvas") {
    const rect = await page.evaluate(() => {
      const canvas = document.querySelector("canvas");
      if (!canvas) return null;
      const box = canvas.getBoundingClientRect();
      return box.width > 0 && box.height > 0
        ? { x: box.x, y: box.y, width: box.width, height: box.height }
        : null;
    });
    if (rect) return rect;
  }
  const viewport = page.viewportSize();
  if (!viewport) throw new Error("No canvas or viewport available for game.drag()");
  return { x: 0, y: 0, width: viewport.width, height: viewport.height };
}

async function performTouchDrag(
  page: Page,
  advance: (ms: number) => Promise<void>,
  start: { x: number; y: number },
  end: { x: number; y: number },
  steps: number,
  perStepMs: number,
): Promise<void> {
  const cdp = await page.context().newCDPSession(page);
  const touchPoints = (x: number, y: number) => [
    {
      x: Math.round(x * 100) / 100,
      y: Math.round(y * 100) / 100,
      radiusX: 2,
      radiusY: 2,
      force: 1,
    },
  ];
  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: touchPoints(start.x, start.y),
    });
    for (let step = 1; step <= steps; step += 1) {
      if (perStepMs > 0) await advance(perStepMs);
      const ratio = step / steps;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: touchPoints(
          start.x + (end.x - start.x) * ratio,
          start.y + (end.y - start.y) * ratio,
        ),
      });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  } finally {
    await cdp.detach().catch(() => undefined);
  }
}

export const test = base.extend<{ game: GameDriver }>({
  game: async ({ page }, use, testInfo) => {
    const external: string[] = [];
    const recordedConsoleErrors: string[] = [];
    const recordedPageErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        recordedConsoleErrors.push(msg.text());
      }
    });
    page.on("pageerror", (error) => {
      recordedPageErrors.push(error.message);
    });

    await page.route(/^https?:\/\/(?!127\.0\.0\.1[:/])/, async (route) => {
      external.push(route.request().url());
      await route.abort();
    });
    await page.route(/^http:\/\/127\.0\.0\.1:\d+\/favicon\.ico(?:\?.*)?$/, (route) =>
      route.fulfill({ status: 204, body: "" }),
    );

    let clockInstalled = false;
    const hasTouch = testInfo.project.use.hasTouch === true;
    const evidenceCounts = new Map<string, number>();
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

        // Relative to baseURL (not "/"): a game served under a subpath, as on Pages,
        // must load from that subpath so its relative bundle and generated assets resolve.
        await page.goto("./");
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
          return JSON.parse(JSON.stringify(window.__fanplay)) as DebugState;
        }),
      gameState: async <T>() => (await driver.state()).game as T,
      readSave: <TSave = unknown>() =>
        page.evaluate(() => {
          if (!window.__fanplaySave) {
            throw new Error(
              "Save round-trip hook is not registered: call registerSaveRoundTrip() or pass `save` to publishDebugState().",
            );
          }
          return JSON.parse(JSON.stringify(window.__fanplaySave.readSave())) as TSave;
        }),
      writeSampleSave: <TSave = unknown>() =>
        page.evaluate(async () => {
          if (!window.__fanplaySave) {
            throw new Error(
              "Save round-trip hook is not registered: call registerSaveRoundTrip() or pass `save` to publishDebugState().",
            );
          }
          const written = await window.__fanplaySave.writeSampleSave();
          return JSON.parse(JSON.stringify(written)) as TSave;
        }),
      checkInvariants: () =>
        page.evaluate(() => {
          if (window.__fanplayInvariants) {
            return window.__fanplayInvariants.checkInvariants();
          }
          const raw = window.__fanplay?.invariants;
          if (!Array.isArray(raw)) return [];
          return raw
            .filter((item): item is string => typeof item === "string")
            .map((item) => item.trim())
            .filter((item) => item.length > 0);
        }),
      async sceneTextures() {
        return page.evaluate(collectSceneTextureProbe, undefined);
      },
      calls: () => page.evaluate(() => window.__ytgameFake?.calls ?? []),
      savedData: () => page.evaluate(() => window.__ytgameFake?.savedData ?? ""),
      consoleErrors: () => [...recordedConsoleErrors],
      pageErrors: () => [...recordedPageErrors],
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
      async drag(from, to, options = {}) {
        const rawSteps = options.steps ?? 8;
        if (!Number.isFinite(rawSteps) || rawSteps < 1) {
          throw new RangeError(`game.drag() requires steps >= 1, got ${rawSteps}`);
        }
        const steps = Math.trunc(rawSteps);
        const durationMs = options.durationMs ?? 0;
        if (!Number.isFinite(durationMs) || durationMs < 0) {
          throw new RangeError(`game.drag() requires durationMs >= 0, got ${durationMs}`);
        }
        const bounds = await resolveDragBounds(page, options.space ?? "canvas");
        const normalized = options.normalized === true;
        const start = resolvePoint(from, bounds, normalized);
        const end = resolvePoint(to, bounds, normalized);
        const perStepMs = durationMs > 0 ? durationMs / steps : 0;

        if (hasTouch) {
          await performTouchDrag(page, (ms) => driver.advance(ms), start, end, steps, perStepMs);
        } else {
          await page.mouse.move(start.x, start.y);
          await page.mouse.down();
          for (let step = 1; step <= steps; step += 1) {
            if (perStepMs > 0) await driver.advance(perStepMs);
            const ratio = step / steps;
            await page.mouse.move(
              start.x + (end.x - start.x) * ratio,
              start.y + (end.y - start.y) * ratio,
            );
          }
          await page.mouse.up();
        }
        await page.clock.runFor(CLOCK_STEP_MS);
      },
      sdk: (action) => page.evaluate((a) => window.__ytgameFake?.[a](), action),
      setAudioEnabled: (enabled) =>
        page.evaluate((e) => window.__ytgameFake?.setAudioEnabled(e), enabled),
      async evidence(name) {
        const path = testInfo.outputPath(evidenceFilename(name, evidenceCounts));
        await page.screenshot({ path });
        await testInfo.attach(name, { path, contentType: "image/png" });
        return path;
      },
    };

    await use(driver);
    expect(external, "the game made network requests outside its bundle").toEqual([]);
    expect(recordedPageErrors, "the game threw uncaught page errors").toEqual([]);
    expect(recordedConsoleErrors, "the game logged console errors").toEqual([]);
  },
});

export { expect };

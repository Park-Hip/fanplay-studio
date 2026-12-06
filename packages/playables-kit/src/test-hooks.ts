/**
 * Read-only debug state, typed E2E overrides, deterministic loop stepping, and generic save
 * round-trip hooks shared by every Fanplay game (`@fanplay/playables-kit/test-hooks`).
 *
 * Every hook is inert unless the page defines `globalThis.__FANPLAY_E2E__` before the game loads,
 * which only the Playwright harness (`@fanplay/playables-e2e`) does.
 */
export type E2EValue = number | string | boolean;

export type E2EGameConfig = Readonly<Record<string, E2EValue | undefined>>;

export type E2EGameShape<TGame> = {
  readonly [K in keyof TGame]: E2EValue | undefined;
};

export interface E2EConfig<TGame extends object & E2EGameShape<TGame> = E2EGameConfig> {
  /** Optional round duration override for games with timed rounds. */
  roundSeconds?: number | undefined;
  /** Game-specific E2E overrides, read via runtime-checked helpers (`e2eNumber`, `e2eBoolean`, `e2eString`). */
  game?: Readonly<TGame> | undefined;
}

export interface DebugState {
  /** Frames the game loop has run. Stops increasing while the game is paused. */
  readonly frame: number;
  readonly paused: boolean;
  readonly muted: boolean;
  /** The language the game resolved from ytgame.system.getLanguage(). */
  readonly language: string;
  /** Game-specific values read by that game's own gameplay tests. */
  readonly game: Readonly<Record<string, unknown>>;
}

/** Structural subset of `Phaser.Game` needed to skip WebGL rendering on intermediate fast-forward frames. */
export interface StepControllableGame {
  readonly loop: {
    callback: (time: number, delta: number) => void;
  };
  step(time: number, delta: number): void;
  headlessStep(time: number, delta: number): void;
}

export interface TestRunnerHooks {
  setHeadless(headless: boolean): void;
}

/**
 * Genre-agnostic hook registered by a game scene so the shared Playables contract can verify
 * versioned save persistence and restoration without assuming game-specific field names.
 */
export interface SaveRoundTripHook<TSave = unknown> {
  /** Returns a snapshot of the save data currently loaded into the active game scene. */
  read(): TSave;
  /** Writes a non-initial sample save through `kit.save.save(...)` and returns the written value. */
  writeSample(): Promise<TSave>;
}

export interface SaveProbeHooks {
  readSave(): unknown;
  writeSampleSave(): Promise<unknown>;
}

export interface PublishDebugOptions<TSave = unknown> {
  game?: StepControllableGame | undefined;
  save?: SaveRoundTripHook<TSave> | undefined;
}

declare global {
  var __FANPLAY_E2E__: E2EConfig | undefined;
  var __fanplay: DebugState | undefined;
  var __fanplayRunner: TestRunnerHooks | undefined;
  var __fanplaySave: SaveProbeHooks | undefined;
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __fanplay?: DebugState;
    __fanplayRunner?: TestRunnerHooks;
    __fanplaySave?: SaveProbeHooks;
  }
}

function activeConfig(): E2EConfig | undefined {
  return globalThis.__FANPLAY_E2E__;
}

export const e2eConfig: E2EConfig | undefined = activeConfig();

/** Reads a finite numeric game-specific E2E override, or returns `fallback` when unset. */
export function e2eNumber(key: string, fallback: number): number {
  const value = activeConfig()?.game?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Reads a boolean game-specific E2E override, or returns `fallback` when unset. */
export function e2eBoolean(key: string, fallback: boolean): boolean {
  const value = activeConfig()?.game?.[key];
  return typeof value === "boolean" ? value : fallback;
}

/** Reads a string game-specific E2E override, or returns `fallback` when unset. */
export function e2eString(key: string, fallback: string): string {
  const value = activeConfig()?.game?.[key];
  return typeof value === "string" ? value : fallback;
}

/** Registers a generic save read/write probe for the shared Playables contract suite. */
export function registerSaveRoundTrip<TSave>(hook: SaveRoundTripHook<TSave>): void {
  if (!activeConfig()) return;
  globalThis.__fanplaySave = {
    readSave: () => hook.read(),
    writeSampleSave: () => hook.writeSample(),
  };
}

function isStepControllableGame<TSave>(
  value: StepControllableGame | PublishDebugOptions<TSave>,
): value is StepControllableGame {
  return "step" in value && "headlessStep" in value;
}

/** Publishes live getters, optional fast-step loop control, and optional save round-trip hooks. */
export function publishDebugState<TSave = unknown>(
  state: DebugState,
  gameOrOptions?: StepControllableGame | PublishDebugOptions<TSave>,
  save?: SaveRoundTripHook<TSave>,
): void {
  if (!activeConfig()) return;
  globalThis.__fanplay = state;

  const game =
    gameOrOptions === undefined
      ? undefined
      : isStepControllableGame(gameOrOptions)
        ? gameOrOptions
        : gameOrOptions.game;
  const saveHook =
    save ??
    (gameOrOptions !== undefined && !isStepControllableGame(gameOrOptions)
      ? gameOrOptions.save
      : undefined);

  if (game) {
    const renderStep = game.step.bind(game);
    const fastStep = game.headlessStep.bind(game);
    globalThis.__fanplayRunner = {
      setHeadless(headless: boolean) {
        game.loop.callback = headless ? fastStep : renderStep;
      },
    };
  }
  if (saveHook) {
    registerSaveRoundTrip(saveHook);
  }
}

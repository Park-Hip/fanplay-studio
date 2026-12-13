/**
 * Read-only debug state, typed E2E overrides, deterministic loop stepping, generic save
 * round-trip hooks, and game-declared invariant checks shared by every Fanplay game
 * (`@fanplay/playables-kit/test-hooks`).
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

/**
 * Result of a game-declared invariant check:
 * - `null`, `undefined`, `""`, or `[]` means all invariants hold.
 * - A non-empty string or array of strings reports invariant violation message(s) (e.g. soft-lock).
 */
export type InvariantCheckResult = string | readonly string[] | null | undefined;

export type InvariantCheckHook = () => InvariantCheckResult;

export interface NamedInvariant {
  readonly name: string;
  check(): boolean | string | null | undefined;
}

export type GameInvariant = InvariantCheckHook | NamedInvariant;

export interface DebugState {
  /** Frames the game loop has run. Stops increasing while the game is paused. */
  readonly frame: number;
  readonly paused: boolean;
  readonly muted: boolean;
  /** The language the game resolved from ytgame.system.getLanguage(). */
  readonly language: string;
  /** Game-specific values read by that game's own gameplay tests. */
  readonly game: Readonly<Record<string, unknown>>;
  /** Optional callback returning an invariant violation message (`null`/`undefined` when valid). */
  readonly checkInvariants?: InvariantCheckHook | undefined;
  /** Optional active invariant violation messages (empty when all invariants hold). */
  readonly invariants?: readonly string[] | undefined;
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

/** A point in CSS pixels relative to the page viewport, where a player would tap. */
export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

/**
 * Turn-based playthrough hook registered by a game scene so the shared playthrough contract can
 * clear the first levels by tapping the real UI. `solution` reads the level data file; it must
 * never be computed by a solver at runtime. `pointFor` and `nextLevelPoint` are layout lookups
 * only (screen position of a cell or button), not rule checks.
 */
export interface LevelPlaythroughHook<TStep = unknown> {
  /** Total number of levels in the game (>= 3 for v0.4 games). */
  levelCount(): number;
  /** Current level, 1-based, from the observed game state. */
  currentLevel(): number;
  /** Observed state of the current level. */
  status(): "playing" | "won" | "lost";
  /** The stored solution steps for `level`, read from the level data file. */
  solution(level: number): readonly TStep[];
  /** Where a player taps for this step, from the current layout (CSS pixels in the viewport). */
  pointFor(step: TStep): ScreenPoint;
  /** The visible "next level" button when `status() === "won"`, otherwise `null`. */
  nextLevelPoint(): ScreenPoint | null;
}

export interface LevelPlaythroughProbeHooks {
  levelCount(): number;
  currentLevel(): number;
  status(): string;
  solution(level: number): unknown;
  pointFor(step: unknown): ScreenPoint;
  nextLevelPoint(): ScreenPoint | null;
}

export interface InvariantProbeHooks {
  checkInvariants(): string[];
}

export interface PublishDebugOptions<TSave = unknown> {
  game?: StepControllableGame | undefined;
  save?: SaveRoundTripHook<TSave> | undefined;
  /** Optional callback returning failure message(s) when a gameplay invariant (e.g. soft-lock) fails. */
  checkInvariants?: InvariantCheckHook | undefined;
  /** Optional list of callback or named invariants evaluated during monkey testing. */
  invariants?: readonly GameInvariant[] | undefined;
}

declare global {
  var __FANPLAY_E2E__: E2EConfig | undefined;
  var __fanplay: DebugState | undefined;
  var __fanplayRunner: TestRunnerHooks | undefined;
  var __fanplaySave: SaveProbeHooks | undefined;
  var __fanplayInvariants: InvariantProbeHooks | undefined;
  var __fanplayPlaythrough: LevelPlaythroughProbeHooks | undefined;
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __fanplay?: DebugState;
    __fanplayRunner?: TestRunnerHooks;
    __fanplaySave?: SaveProbeHooks;
    __fanplayInvariants?: InvariantProbeHooks;
    __fanplayPlaythrough?: LevelPlaythroughProbeHooks;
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

function pushResult(violations: string[], value: InvariantCheckResult): void {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length > 0) violations.push(trimmed);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") {
        const trimmed = item.trim();
        if (trimmed.length > 0) violations.push(trimmed);
      }
    }
  }
}

function formatThrownError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function runInvariantEntry(violations: string[], entry: GameInvariant): void {
  if (typeof entry === "function") {
    try {
      pushResult(violations, entry());
    } catch (error: unknown) {
      violations.push(`Invariant check threw: ${formatThrownError(error)}`);
    }
    return;
  }
  try {
    const outcome = entry.check();
    if (outcome === false) {
      violations.push(entry.name);
    } else if (typeof outcome === "string" && outcome.trim().length > 0) {
      violations.push(`${entry.name}: ${outcome.trim()}`);
    }
  } catch (error: unknown) {
    violations.push(`${entry.name}: ${formatThrownError(error)}`);
  }
}

function createInvariantProbe(entries: readonly GameInvariant[]): InvariantProbeHooks {
  return {
    checkInvariants(): string[] {
      const violations: string[] = [];
      const liveState = globalThis.__fanplay;
      if (liveState) {
        try {
          pushResult(violations, liveState.invariants);
        } catch (error: unknown) {
          violations.push(`DebugState.invariants threw: ${formatThrownError(error)}`);
        }
        if (typeof liveState.checkInvariants === "function") {
          runInvariantEntry(violations, () => liveState.checkInvariants?.());
        }
      }
      for (const entry of entries) {
        runInvariantEntry(violations, entry);
      }
      return violations;
    },
  };
}

/** Registers a generic save read/write probe for the shared Playables contract suite. */
export function registerSaveRoundTrip<TSave>(hook: SaveRoundTripHook<TSave>): void {
  if (!activeConfig()) return;
  globalThis.__fanplaySave = {
    readSave: () => hook.read(),
    writeSampleSave: () => hook.writeSample(),
  };
}

/**
 * Registers the turn-based playthrough hook the shared playthrough contract taps through.
 * Call this after `publishDebugState(...)`, which clears any previous playthrough hook.
 */
export function registerLevelPlaythrough<TStep>(hook: LevelPlaythroughHook<TStep>): void {
  if (!activeConfig()) return;
  globalThis.__fanplayPlaythrough = {
    levelCount: () => hook.levelCount(),
    currentLevel: () => hook.currentLevel(),
    status: () => hook.status(),
    solution: (level: number) => hook.solution(level),
    pointFor: (step: unknown) => hook.pointFor(step as TStep),
    nextLevelPoint: () => hook.nextLevelPoint(),
  };
}

/** Registers game-specific invariant checks evaluated after every deterministic monkey step. */
export function registerInvariants(hook: InvariantCheckHook | readonly GameInvariant[]): void {
  if (!activeConfig()) return;
  const entries = typeof hook === "function" ? [hook] : [...hook];
  globalThis.__fanplayInvariants = createInvariantProbe(entries);
}

function isStepControllableGame<TSave>(
  value: StepControllableGame | PublishDebugOptions<TSave>,
): value is StepControllableGame {
  return "step" in value && "headlessStep" in value;
}

/** Publishes live getters, optional fast-step loop control, save round-trip, and invariant hooks. */
export function publishDebugState<TSave = unknown>(
  state: DebugState,
  gameOrOptions?: StepControllableGame | PublishDebugOptions<TSave>,
  save?: SaveRoundTripHook<TSave>,
): void {
  if (!activeConfig()) return;
  globalThis.__fanplay = state;
  globalThis.__fanplayRunner = undefined;
  globalThis.__fanplaySave = undefined;
  globalThis.__fanplayPlaythrough = undefined;

  const options =
    gameOrOptions !== undefined && !isStepControllableGame(gameOrOptions)
      ? gameOrOptions
      : undefined;
  const game =
    gameOrOptions === undefined
      ? undefined
      : isStepControllableGame(gameOrOptions)
        ? gameOrOptions
        : gameOrOptions.game;
  const saveHook = save ?? options?.save;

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
  const invariantEntries: GameInvariant[] = [
    ...(options?.checkInvariants ? [options.checkInvariants] : []),
    ...(options?.invariants ?? []),
  ];
  globalThis.__fanplayInvariants = createInvariantProbe(invariantEntries);
}

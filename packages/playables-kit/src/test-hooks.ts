export type E2EValue = number | string | boolean;

export type E2EGameConfig = Readonly<Record<string, E2EValue | undefined>>;

export type E2EGameShape<TGame> = {
  readonly [K in keyof TGame]: E2EValue | undefined;
};

export interface E2EConfig<TGame extends object & E2EGameShape<TGame> = E2EGameConfig> {
  roundSeconds?: number | undefined;

  game?: Readonly<TGame> | undefined;
}

export type InvariantCheckResult = string | readonly string[] | null | undefined;

export type InvariantCheckHook = () => InvariantCheckResult;

export interface NamedInvariant {
  readonly name: string;
  check(): boolean | string | null | undefined;
}

export type GameInvariant = InvariantCheckHook | NamedInvariant;

export interface DebugState {
  readonly frame: number;
  readonly paused: boolean;
  readonly muted: boolean;

  readonly language: string;

  readonly game: Readonly<Record<string, unknown>>;

  readonly checkInvariants?: InvariantCheckHook | undefined;

  readonly invariants?: readonly string[] | undefined;
}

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

export interface SaveRoundTripHook<TSave = unknown> {
  read(): TSave;

  writeSample(): Promise<TSave>;
}

export interface SaveProbeHooks {
  readSave(): unknown;
  writeSampleSave(): Promise<unknown>;
}

export interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

export interface LevelPlaythroughHook<TStep = unknown> {
  levelCount(): number;

  currentLevel(): number;

  status(): "playing" | "won" | "lost";

  pointFor(step: TStep): ScreenPoint;

  nextLevelPoint(): ScreenPoint | null;
}

export interface LevelPlaythroughProbeHooks {
  levelCount(): number;
  currentLevel(): number;
  status(): string;
  pointFor(step: unknown): ScreenPoint;
  nextLevelPoint(): ScreenPoint | null;
}

export interface InvariantProbeHooks {
  checkInvariants(): string[];
}

export interface PublishDebugOptions<TSave = unknown> {
  game?: StepControllableGame | undefined;
  save?: SaveRoundTripHook<TSave> | undefined;

  checkInvariants?: InvariantCheckHook | undefined;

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

export function e2eNumber(key: string, fallback: number): number {
  const value = activeConfig()?.game?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

export function e2eBoolean(key: string, fallback: boolean): boolean {
  const value = activeConfig()?.game?.[key];
  return typeof value === "boolean" ? value : fallback;
}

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

export function registerSaveRoundTrip<TSave>(hook: SaveRoundTripHook<TSave>): void {
  if (!activeConfig()) return;
  globalThis.__fanplaySave = {
    readSave: () => hook.read(),
    writeSampleSave: () => hook.writeSample(),
  };
}

export function registerLevelPlaythrough<TStep>(hook: LevelPlaythroughHook<TStep>): void {
  if (!activeConfig()) return;
  globalThis.__fanplayPlaythrough = {
    levelCount: () => hook.levelCount(),
    currentLevel: () => hook.currentLevel(),
    status: () => hook.status(),
    pointFor: (step: unknown) => hook.pointFor(step as TStep),
    nextLevelPoint: () => hook.nextLevelPoint(),
  };
}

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

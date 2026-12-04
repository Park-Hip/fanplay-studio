/**
 * Read-only hooks for automated verification (Playwright, QA bots). CONTRACT FILE: games must
 * not change it; `pnpm factory verify` fails if it differs from the template.
 *
 * The hooks are inert unless the page defines `window.__FANPLAY_E2E__` before the game loads,
 * which only the e2e harness does.
 */
export type E2EValue = number | string | boolean;

export type E2EGameConfig = Readonly<Record<string, E2EValue | undefined>>;

export type E2EGameShape<TGame> = {
  readonly [K in keyof TGame]: E2EValue | undefined;
};

export interface E2EConfig<TGame extends object & E2EGameShape<TGame> = E2EGameConfig> {
  /** Shortens a round so a test can customize duration. Games may ignore it if they have no rounds. */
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
  /**
   * Game-specific values that tests read. Contract tests inspect standardized fields when
   * present: `bestScore: number` (after save load/migration) and optional `timeLeftMs?: number`
   * (countdown timer that freezes while paused), alongside `phase`, `score`, `targets`, etc.
   */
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

declare global {
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __fanplay?: DebugState;
    __fanplayRunner?: TestRunnerHooks;
  }
}

export const e2eConfig: E2EConfig | undefined = window.__FANPLAY_E2E__;

/** Reads a finite numeric game-specific E2E override, or returns `fallback` when unset. */
export function e2eNumber(key: string, fallback: number): number {
  const value = e2eConfig?.game?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

/** Reads a boolean game-specific E2E override, or returns `fallback` when unset. */
export function e2eBoolean(key: string, fallback: boolean): boolean {
  const value = e2eConfig?.game?.[key];
  return typeof value === "boolean" ? value : fallback;
}

/** Reads a string game-specific E2E override, or returns `fallback` when unset. */
export function e2eString(key: string, fallback: string): string {
  const value = e2eConfig?.game?.[key];
  return typeof value === "string" ? value : fallback;
}

/** Publishes live getters and optional fast-step loop control. Call once from the main scene's create(). */
export function publishDebugState(state: DebugState, game?: StepControllableGame): void {
  if (!e2eConfig) return;
  window.__fanplay = state;
  if (game) {
    const renderStep = game.step.bind(game);
    const fastStep = game.headlessStep.bind(game);
    window.__fanplayRunner = {
      setHeadless(headless: boolean) {
        game.loop.callback = headless ? fastStep : renderStep;
      },
    };
  }
}

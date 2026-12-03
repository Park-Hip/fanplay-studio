/**
 * Read-only hooks for automated verification (Playwright, QA bots). CONTRACT FILE: games must
 * not change it; `pnpm factory verify` fails if it differs from the template.
 *
 * The hooks are inert unless the page defines `window.__FANPLAY_E2E__` before the game loads,
 * which only the e2e harness does.
 */
export interface E2EConfig {
  /** Shortens a round so a test can finish one. Games may ignore it if they have no rounds. */
  roundSeconds?: number;
}

export interface DebugState {
  /** Frames the game loop has run. Stops increasing while the game is paused. */
  readonly frame: number;
  readonly paused: boolean;
  readonly muted: boolean;
  /** The language the game resolved from ytgame.system.getLanguage(). */
  readonly language: string;
  /** Game-specific values that gameplay tests read, e.g. phase, score, target positions. */
  readonly game: Readonly<Record<string, unknown>>;
}

declare global {
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __fanplay?: DebugState;
  }
}

export const e2eConfig: E2EConfig | undefined = window.__FANPLAY_E2E__;

/** Publishes live getters. Call once from the main scene's create(). */
export function publishDebugState(state: DebugState): void {
  if (e2eConfig) window.__fanplay = state;
}

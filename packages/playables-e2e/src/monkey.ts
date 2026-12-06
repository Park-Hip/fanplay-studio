import { test, type DragOptions, type DragPoint, type GameOptions } from "./fixtures.ts";

export const MONKEY_SEED_ENV = "FANPLAY_MONKEY_SEED";
export const DEFAULT_MONKEY_SEED = 0x5eed_0067;
export const DEFAULT_MONKEY_STEPS = 24;
export const MONKEY_TEST_TITLE =
  "survives deterministic seeded monkey input without errors or invariant violations (@monkey)";

export type MonkeyActionKind = "tap" | "drag" | "pause-resume" | "resize";
export type MonkeyFailureKind = "page-error" | "console-error" | "invariant";

export interface MonkeyViewport {
  width: number;
  height: number;
}

export interface MonkeyPageSurface {
  viewportSize(): MonkeyViewport | null;
  setViewportSize(size: MonkeyViewport): Promise<void>;
}

/** Structural subset of `GameDriver` required by the deterministic monkey runner. */
export interface MonkeyTarget {
  readonly page: MonkeyPageSurface;
  open(options?: GameOptions): Promise<void>;
  advance(ms: number): Promise<void>;
  state(): Promise<{ readonly frame: number; readonly paused: boolean }>;
  checkInvariants(): Promise<readonly string[]>;
  consoleErrors(): readonly string[];
  pageErrors(): readonly string[];
  tap(x: number, y: number): Promise<void>;
  drag(from: DragPoint, to: DragPoint, options?: DragOptions): Promise<void>;
  sdk(action: "pause" | "resume"): Promise<void>;
}

export interface MonkeyPrng {
  readonly seed: number;
  /** Uniform float in `[0, 1)`. */
  next(): number;
  /** Inclusive integer in `[min, max]`. */
  int(min: number, max: number): number;
  /** Uniform float in `[min, max)`. */
  range(min: number, max: number): number;
}

export interface MonkeySessionOptions {
  /** Deterministic seed override; defaults to `FANPLAY_MONKEY_SEED` or `DEFAULT_MONKEY_SEED`. */
  seed?: number | string | undefined;
  /** Number of pseudo-random actions to execute (default: `24`). */
  steps?: number | undefined;
  /** Options forwarded to `game.open(...)` unless `skipOpen` is set. */
  openOptions?: GameOptions | undefined;
  /** Skip calling `game.open()` when the caller has already booted the page. */
  skipOpen?: boolean | undefined;
  /** Custom log sink; defaults to `console.log` so Playwright always prints the seed. */
  logger?: ((line: string) => void) | undefined;
  /** Optional environment map used when `seed` is omitted. */
  env?: NodeJS.ProcessEnv | undefined;
}

export interface MonkeyTestOptions extends MonkeySessionOptions {
  title?: string | undefined;
}

export interface MonkeyRunSummary {
  readonly seed: number;
  readonly steps: number;
  readonly actions: readonly string[];
  readonly actionCounts: Readonly<Record<MonkeyActionKind, number>>;
}

export class MonkeyFailureError extends Error {
  readonly seed: number;
  readonly step: number;
  readonly kind: MonkeyFailureKind;
  readonly action: string;
  readonly violations: readonly string[];
  readonly history: readonly string[];

  constructor(details: {
    seed: number;
    step: number;
    kind: MonkeyFailureKind;
    action: string;
    violations: readonly string[];
    history: readonly string[];
  }) {
    const tail = details.history.slice(-6).join(" -> ");
    super(
      [
        `Monkey test failed (${details.kind}) at step ${details.step} [${details.action}]`,
        `Seed: ${details.seed} (reproduce with ${MONKEY_SEED_ENV}=${details.seed})`,
        `Details: ${details.violations.join("; ")}`,
        ...(tail ? [`Recent actions: ${tail}`] : []),
      ].join("\n"),
    );
    this.name = "MonkeyFailureError";
    this.seed = details.seed;
    this.step = details.step;
    this.kind = details.kind;
    this.action = details.action;
    this.violations = details.violations;
    this.history = details.history;
  }
}

function hashSeedString(input: string): number {
  let hash = 0x811c_9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x0100_0193);
  }
  return hash >>> 0;
}

/** Resolves an explicit or `FANPLAY_MONKEY_SEED` value to an unsigned 32-bit integer seed. */
export function resolveMonkeySeed(
  explicit?: number | string,
  env: NodeJS.ProcessEnv = process.env,
): number {
  const raw = explicit ?? env[MONKEY_SEED_ENV];
  if (raw === undefined) return DEFAULT_MONKEY_SEED;
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) {
      throw new RangeError(`Monkey seed must be a finite number, got ${raw}`);
    }
    return Math.trunc(raw) >>> 0;
  }
  const trimmed = raw.trim();
  if (trimmed.length === 0) return DEFAULT_MONKEY_SEED;
  if (/^(?:0x[0-9a-fA-F]{1,8}|\d{1,10})$/.test(trimmed)) {
    const numeric = Number(trimmed);
    if (Number.isSafeInteger(numeric) && numeric >= 0 && numeric <= 0xffff_ffff) {
      return numeric >>> 0;
    }
  }
  return hashSeedString(trimmed);
}

/** Extracts the numeric seed printed by `runMonkeySession` (`[monkey] seed=<n> ...`). */
export function parseMonkeySeedFromLog(output: string): number | null {
  const match = /\[monkey\]\s+seed=(\d+)\b/.exec(output);
  if (!match?.[1]) return null;
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) ? parsed >>> 0 : null;
}

/** Mulberry32 deterministic 32-bit PRNG. */
export function createMonkeyPrng(rawSeed: number): MonkeyPrng {
  const seed = Math.trunc(rawSeed) >>> 0;
  let state = seed;
  const next = (): number => {
    state = (state + 0x6d2b_79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
  return {
    seed,
    next,
    int(min: number, max: number): number {
      const lo = Math.ceil(Math.min(min, max));
      const hi = Math.floor(Math.max(min, max));
      return lo + Math.floor(next() * (hi - lo + 1));
    },
    range(min: number, max: number): number {
      return min + next() * (max - min);
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function chooseActionKind(prng: MonkeyPrng): MonkeyActionKind {
  const roll = prng.next();
  if (roll < 0.45) return "tap";
  if (roll < 0.75) return "drag";
  if (roll < 0.9) return "pause-resume";
  return "resize";
}

function chooseResizeTarget(prng: MonkeyPrng, base: MonkeyViewport): MonkeyViewport {
  const variant = prng.int(0, 2);
  if (variant === 0) {
    return {
      width: clamp(Math.round(base.width * prng.range(0.8, 1.2)), 320, 1440),
      height: clamp(Math.round(base.height * prng.range(0.8, 1.2)), 320, 1440),
    };
  }
  if (variant === 1) {
    return {
      width: clamp(base.height, 320, 1440),
      height: clamp(base.width, 320, 1440),
    };
  }
  const side = prng.int(420, 840);
  return { width: side, height: side };
}

/**
 * Runs a deterministic seeded monkey session on an opened or bootable `MonkeyTarget` (`GameDriver`).
 * Always logs the seed up front and fails immediately on any page error, console error, or
 * game-declared invariant violation.
 */
export async function runMonkeySession(
  game: MonkeyTarget,
  options: MonkeySessionOptions = {},
): Promise<MonkeyRunSummary> {
  const seed = resolveMonkeySeed(options.seed, options.env);
  const steps = options.steps ?? DEFAULT_MONKEY_STEPS;
  if (!Number.isInteger(steps) || steps < 1) {
    throw new RangeError(`runMonkeySession requires integer steps >= 1, got ${steps}`);
  }

  const initialViewport = game.page.viewportSize() ?? { width: 800, height: 600 };
  const log =
    options.logger ??
    ((line: string) => {
      console.log(line);
    });
  log(
    `[monkey] seed=${seed} (reproduce with ${MONKEY_SEED_ENV}=${seed}) viewport=${initialViewport.width}x${initialViewport.height} steps=${steps}`,
  );

  const prng = createMonkeyPrng(seed);
  const history: string[] = [];
  const actionCounts: Record<MonkeyActionKind, number> = {
    tap: 0,
    drag: 0,
    "pause-resume": 0,
    resize: 0,
  };

  const assertHealthy = async (step: number, action: string): Promise<void> => {
    const pageErrors = game.pageErrors();
    if (pageErrors.length > 0) {
      throw new MonkeyFailureError({
        seed,
        step,
        kind: "page-error",
        action,
        violations: pageErrors,
        history: [...history],
      });
    }
    const consoleErrors = game.consoleErrors();
    if (consoleErrors.length > 0) {
      throw new MonkeyFailureError({
        seed,
        step,
        kind: "console-error",
        action,
        violations: consoleErrors,
        history: [...history],
      });
    }
    const invariantViolations = await game.checkInvariants();
    if (invariantViolations.length > 0) {
      throw new MonkeyFailureError({
        seed,
        step,
        kind: "invariant",
        action,
        violations: invariantViolations,
        history: [...history],
      });
    }
  };

  if (options.skipOpen !== true) {
    await game.open(options.openOptions);
  }
  await assertHealthy(0, "open()");

  let resized = false;
  for (let step = 1; step <= steps; step += 1) {
    const kind = chooseActionKind(prng);
    actionCounts[kind] += 1;
    const viewport = game.page.viewportSize() ?? initialViewport;
    let actionLabel: string;

    if (kind === "tap") {
      const centerBias = prng.next() < 0.2;
      const rx = centerBias ? prng.range(0.42, 0.58) : prng.range(0.08, 0.92);
      const ry = centerBias ? prng.range(0.42, 0.58) : prng.range(0.08, 0.92);
      const x = clamp(Math.round(rx * viewport.width), 1, Math.max(1, viewport.width - 1));
      const y = clamp(Math.round(ry * viewport.height), 1, Math.max(1, viewport.height - 1));
      actionLabel = `tap(${x},${y})`;
      history.push(actionLabel);
      await game.tap(x, y);
    } else if (kind === "drag") {
      const fromRx = prng.range(0.14, 0.86);
      const fromRy = prng.range(0.14, 0.86);
      const angle = prng.range(0, Math.PI * 2);
      const distance = prng.range(0.22, 0.48);
      const toRx = clamp(fromRx + Math.cos(angle) * distance, 0.08, 0.92);
      const toRy = clamp(fromRy + Math.sin(angle) * distance, 0.08, 0.92);
      const dragSteps = prng.int(3, 6);
      const durationMs = prng.int(0, 3) * 16;
      actionLabel = `drag(${fromRx.toFixed(2)},${fromRy.toFixed(2)}->${toRx.toFixed(2)},${toRy.toFixed(2)},steps=${dragSteps},ms=${durationMs})`;
      history.push(actionLabel);
      await game.drag(
        { rx: fromRx, ry: fromRy },
        { rx: toRx, ry: toRy },
        { steps: dragSteps, durationMs },
      );
    } else if (kind === "pause-resume") {
      const pausedMs = prng.int(2, 6) * 16;
      actionLabel = `pause-resume(${pausedMs}ms)`;
      history.push(actionLabel);
      await game.sdk("pause");
      const beforePause = await game.state();
      await game.advance(pausedMs);
      await assertHealthy(step, `${actionLabel} [paused]`);
      const duringPause = await game.state();
      if (!duringPause.paused || duringPause.frame !== beforePause.frame) {
        throw new MonkeyFailureError({
          seed,
          step,
          kind: "invariant",
          action: actionLabel,
          violations: [
            `execution continued while paused (paused=${String(duringPause.paused)}, frame ${beforePause.frame} -> ${duringPause.frame})`,
          ],
          history: [...history],
        });
      }
      await game.sdk("resume");
      await game.advance(16);
    } else {
      const nextSize = chooseResizeTarget(prng, initialViewport);
      actionLabel = `resize(${nextSize.width}x${nextSize.height})`;
      history.push(actionLabel);
      await game.page.setViewportSize(nextSize);
      resized = true;
      await game.advance(32);
    }

    await assertHealthy(step, actionLabel);
    const advanceMs = prng.int(1, 10) * 16;
    await game.advance(advanceMs);
    await assertHealthy(step, `${actionLabel}+advance(${advanceMs}ms)`);
  }

  if (resized) {
    await game.page.setViewportSize(initialViewport);
    await game.advance(16);
    await assertHealthy(
      steps,
      `restore-viewport(${initialViewport.width}x${initialViewport.height})`,
    );
  }

  return {
    seed,
    steps,
    actions: history,
    actionCounts,
  };
}

/** Registers the shared deterministic seeded monkey test in Playwright. */
export function defineMonkeyTest(options: MonkeyTestOptions = {}): void {
  test(options.title ?? MONKEY_TEST_TITLE, { tag: "@monkey" }, async ({ game }, testInfo) => {
    const seed = resolveMonkeySeed(options.seed);
    testInfo.annotations.push({ type: "monkey-seed", description: String(seed) });
    await runMonkeySession(game, { ...options, seed });
  });
}

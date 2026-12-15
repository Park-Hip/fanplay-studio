import { readFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import type { ScreenPoint } from "@fanplay/playables-kit/test-hooks";
import { expect, test, type GameDriver } from "./fixtures.ts";

interface PlaythroughContractOptions {
  /** Number of initial levels the contract must clear (default: `3`). */
  levels?: number | undefined;
  /** The design-owned spec holding each level's stored solution (default: `design/spec.json`). */
  specPath?: string | undefined;
}

const DEFAULT_SPEC_PATH = "design/spec.json";

export const DEFAULT_PLAYTHROUGH_LEVELS = 3;

type HookMethod = "levelCount" | "currentLevel" | "status" | "pointFor" | "nextLevelPoint";

/** Resolves the number of levels to clear, rejecting non-positive or non-integer values. */
export function resolvePlaythroughLevels(options: PlaythroughContractOptions = {}): number {
  const levels = options.levels ?? DEFAULT_PLAYTHROUGH_LEVELS;
  if (!Number.isInteger(levels) || levels < 1) {
    throw new RangeError(`Playthrough levels must be a positive integer, got ${String(levels)}`);
  }
  return levels;
}

/** True when `point` is a finite screen point inside a `width` x `height` CSS-pixel viewport. */
export function isScreenPointInside(point: unknown, width: number, height: number): boolean {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0)
    return false;
  if (typeof point !== "object" || point === null) return false;
  if (!("x" in point) || !("y" in point)) return false;
  const { x, y } = point;
  return (
    typeof x === "number" &&
    typeof y === "number" &&
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    x >= 0 &&
    x < width &&
    y >= 0 &&
    y < height
  );
}

function describeValue(value: unknown): string {
  if (typeof value === "string") return JSON.stringify(value);
  if (value === undefined || typeof value === "function" || typeof value === "symbol") {
    return String(value);
  }
  if (typeof value === "bigint" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  try {
    return JSON.stringify(value);
  } catch {
    return `unserializable ${typeof value} value`;
  }
}

async function callHook(
  page: Page,
  method: HookMethod,
  context: string,
  arg?: unknown,
): Promise<unknown> {
  try {
    return await page.evaluate(
      ({ method: name, arg: value }) => {
        const hook = window.__fanplayPlaythrough;
        if (!hook) {
          throw new Error(
            "Playthrough hook is not registered: call registerLevelPlaythrough(...) from the game scene.",
          );
        }
        switch (name) {
          case "levelCount":
            return hook.levelCount();
          case "currentLevel":
            return hook.currentLevel();
          case "status":
            return hook.status();
          case "pointFor":
            return hook.pointFor(value);
          case "nextLevelPoint":
            return hook.nextLevelPoint();
        }
      },
      { method, arg },
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : describeValue(error);
    throw new Error(`${context}: ${message}`, { cause: error });
  }
}

async function hookInteger(
  page: Page,
  method: "levelCount" | "currentLevel",
  context: string,
): Promise<number> {
  const raw = await callHook(page, method, context);
  if (typeof raw !== "number" || !Number.isInteger(raw)) {
    throw new Error(`${context}: ${method}() must return an integer, got ${describeValue(raw)}`);
  }
  return raw;
}

async function hookStatus(page: Page, context: string): Promise<string> {
  const raw = await callHook(page, "status", context);
  if (raw !== "playing" && raw !== "won" && raw !== "lost") {
    throw new Error(
      `${context}: status() must return "playing", "won" or "lost", got ${describeValue(raw)}`,
    );
  }
  return raw;
}

/**
 * Reads the stored solution of every level from the design-owned spec. The game never supplies
 * its own solution, so a game cannot pass the playthrough by agreeing with itself.
 */
export function readSpecSolutions(file: string): readonly (readonly unknown[])[] {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, "utf8"));
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`Playthrough cannot read the design spec ${file}: ${message}`, {
      cause: error,
    });
  }
  const levels = typeof raw === "object" && raw !== null && "levels" in raw ? raw.levels : null;
  if (!Array.isArray(levels)) {
    throw new Error(`Playthrough: ${file} has no "levels" array`);
  }
  return levels.map((level: unknown, index) => {
    const solution =
      typeof level === "object" && level !== null && "solution" in level ? level.solution : null;
    if (!Array.isArray(solution) || solution.length === 0) {
      throw new Error(
        `Playthrough: level ${String(index + 1)} in ${file} needs a non-empty "solution" array`,
      );
    }
    return solution as unknown[];
  });
}

async function hookPoint(
  page: Page,
  step: unknown,
  context: string,
  viewport: { width: number; height: number },
): Promise<ScreenPoint> {
  const raw = await callHook(page, "pointFor", context, step);
  if (!isScreenPointInside(raw, viewport.width, viewport.height)) {
    throw new Error(
      `${context}: pointFor(step) must return a point inside the ${String(viewport.width)}x${String(viewport.height)} viewport, got ${describeValue(raw)} for step ${describeValue(step)}`,
    );
  }
  const point = raw as ScreenPoint;
  return { x: point.x, y: point.y };
}

async function hookNextPoint(
  page: Page,
  context: string,
  viewport: { width: number; height: number },
): Promise<ScreenPoint | null> {
  const raw = await callHook(page, "nextLevelPoint", context);
  if (raw === null) return null;
  if (!isScreenPointInside(raw, viewport.width, viewport.height)) {
    throw new Error(
      `${context}: nextLevelPoint() must return null or a point inside the ${String(viewport.width)}x${String(viewport.height)} viewport, got ${describeValue(raw)}`,
    );
  }
  const point = raw as ScreenPoint;
  return { x: point.x, y: point.y };
}

async function assertHealthy(game: GameDriver, context: string): Promise<void> {
  expect(game.consoleErrors(), `${context}: the game logged console errors`).toEqual([]);
  expect(game.pageErrors(), `${context}: the game threw uncaught page errors`).toEqual([]);
  expect(await game.checkInvariants(), `${context}: invariant violations`).toEqual([]);
}

/** Lets the game run one more frame, then waits until the frame counter moved. */
async function expectSettled(
  game: GameDriver,
  frameBefore: number,
  context: string,
): Promise<void> {
  await expect
    .poll(
      async () => {
        await game.advance(16);
        return (await game.state()).frame > frameBefore;
      },
      { message: `${context}: the game did not settle after the tap` },
    )
    .toBe(true);
}

async function expectLevelWon(game: GameDriver, level: number): Promise<void> {
  const context = `Playthrough level ${String(level)}`;
  await expect
    .poll(
      async () => {
        await game.advance(16);
        return (await hookStatus(game.page, `${context} status()`)) === "won";
      },
      {
        message: `${context}: status() should be "won" after playing the stored solution of level ${String(level)} through the real UI`,
      },
    )
    .toBe(true);
}

async function expectCurrentLevel(
  game: GameDriver,
  level: number,
  context: string,
  message: string,
): Promise<void> {
  await expect
    .poll(
      async () => {
        await game.advance(16);
        return (await hookInteger(game.page, "currentLevel", context)) === level;
      },
      { message },
    )
    .toBe(true);
}

/**
 * Shared turn-based playthrough contract (`@fanplay/playables-e2e`).
 *
 * Runs in every viewport project via the locked `e2e/playthrough.spec.ts` wrapper. For each of
 * the first `levels` levels it reads the stored solution from the design-owned spec, taps the
 * real UI at `pointFor(step)` (touch on touch projects, mouse otherwise), and checks the observed
 * state. It never calls the game's rule functions to decide success.
 */
export function definePlaythroughContract(options: PlaythroughContractOptions = {}): void {
  const levels = resolvePlaythroughLevels(options);
  const specFile = path.resolve(options.specPath ?? DEFAULT_SPEC_PATH);
  test(
    `clears levels 1-${String(levels)} by tapping the real UI (@playthrough)`,
    { tag: "@playthrough" },
    async ({ game }, testInfo) => {
      testInfo.annotations.push({ type: "playthrough-levels", description: String(levels) });
      const viewport = game.page.viewportSize();
      if (!viewport) throw new Error("Playthrough contract needs a viewport size");

      const solutions = readSpecSolutions(specFile);
      expect(
        solutions.length,
        `${specFile} must store at least ${String(levels)} levels, got ${String(solutions.length)}`,
      ).toBeGreaterThanOrEqual(levels);

      await game.open();
      await assertHealthy(game, "Playthrough open");

      const levelCount = await hookInteger(game.page, "levelCount", "Playthrough levelCount()");
      expect(
        levelCount,
        `Playthrough hook must expose at least ${String(levels)} levels via levelCount(), got ${String(levelCount)}`,
      ).toBeGreaterThanOrEqual(levels);
      const startLevel = await hookInteger(game.page, "currentLevel", "Playthrough currentLevel()");
      expect(
        startLevel,
        `Playthrough needs the game to start at level 1, got level ${String(startLevel)}`,
      ).toBe(1);

      for (let level = 1; level <= levels; level += 1) {
        const levelContext = `Playthrough level ${String(level)}`;
        expect(
          await hookInteger(game.page, "currentLevel", `${levelContext} currentLevel()`),
          `${levelContext}: expected to start this level before playing it`,
        ).toBe(level);

        const steps = solutions[level - 1] ?? [];

        for (let index = 0; index < steps.length; index += 1) {
          const stepContext = `${levelContext} step ${String(index + 1)}/${String(steps.length)}`;
          const point = await hookPoint(
            game.page,
            steps[index],
            `${stepContext} pointFor(step)`,
            viewport,
          );
          const frameBefore = (await game.state()).frame;
          await game.tap(point.x, point.y);
          await expectSettled(game, frameBefore, stepContext);
          await assertHealthy(game, stepContext);
        }

        await expectLevelWon(game, level);
        await assertHealthy(game, `${levelContext} won`);
        await game.evidence(`playthrough-level-${String(level)}-won`);

        const nextPoint = await hookNextPoint(
          game.page,
          `${levelContext} nextLevelPoint()`,
          viewport,
        );
        if (level < levels) {
          if (nextPoint === null) {
            throw new Error(
              `${levelContext}: status() is "won" but nextLevelPoint() returned null; the contract cannot advance to level ${String(level + 1)}`,
            );
          }
          await game.tap(nextPoint.x, nextPoint.y);
          await expectCurrentLevel(
            game,
            level + 1,
            `${levelContext} next level`,
            `${levelContext}: tapping the next-level button should advance to level ${String(level + 1)}`,
          );
          await assertHealthy(game, `${levelContext} next level`);
        } else if (nextPoint !== null) {
          // Final required level: a campaign may end here, so a next button is optional.
          await game.tap(nextPoint.x, nextPoint.y);
          await expect
            .poll(
              async () => {
                await game.advance(16);
                return (
                  (await hookInteger(game.page, "currentLevel", `${levelContext} next level`)) !==
                  level
                );
              },
              {
                message: `${levelContext}: tapping the next-level button should leave level ${String(level)}`,
              },
            )
            .toBe(true);
          await assertHealthy(game, `${levelContext} next level`);
        }
      }

      await assertHealthy(game, "Playthrough finish");
    },
  );
}

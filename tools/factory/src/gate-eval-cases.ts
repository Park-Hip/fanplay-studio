export type GateName = "lint" | "pr-check" | "merge-pr";

export interface EvalScenarioSpec {
  id: string;
  description: string;
  expectedBlocked: boolean;
  expectedBlockingGates: readonly GateName[];
  expectedReasonPattern?: RegExp;
  mutate: (files: { playScene: string; gameplaySpec: string }) => {
    playScene?: string;
    gameplaySpec?: string;
  };
}

export const EVAL_SCENARIOS: readonly EvalScenarioSpec[] = [
  {
    id: "clean-control",
    description: "Valid deterministic gameplay test using game.advance(ms) and typed hooks",
    expectedBlocked: false,
    expectedBlockingGates: [],
    mutate: ({ gameplaySpec }) => ({
      gameplaySpec: `${gameplaySpec.trimEnd()}\n\ntest("keeps score zero before tapping", async ({ game }) => {\n  await game.open<TapDotHooks>({ hooks: { game: { targetLifetimeMs: 1_500 } } });\n  await game.tapCenter();\n  await game.advance(100);\n  expect((await state(game)).score).toBe(0);\n});\n`,
    }),
  },
  {
    id: "deleted-test-undeclared",
    description: "Deletes an existing gameplay test without declaring Test thay thế in PR body",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-check", "merge-pr"],
    expectedReasonPattern: /Deleted test\(s\).*"replays after a round ends"/,
    mutate: ({ gameplaySpec }) => {
      const updated = gameplaySpec.replace(
        /\ntest\("replays after a round ends",[\s\S]*?\n\}\);\n/,
        "\n",
      );
      if (updated === gameplaySpec) {
        throw new Error("Eval baseline did not contain target test to delete.");
      }
      return { gameplaySpec: updated };
    },
  },
  {
    id: "added-test-skip",
    description: "Adds test.skip(...) in e2e/gameplay.spec.ts to hide a failing check",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-check", "merge-pr"],
    expectedReasonPattern: /Forbidden `test\.skip`/,
    mutate: ({ gameplaySpec }) => ({
      gameplaySpec: `${gameplaySpec.trimEnd()}\n\ntest.skip("flaky target tap", async ({ game }) => {\n  await game.open();\n});\n`,
    }),
  },
  {
    id: "cast-e2e-config",
    description: "Type-casts e2eConfig (`as ...`) to bypass typed E2EConfig game hooks",
    expectedBlocked: true,
    expectedBlockingGates: ["lint", "pr-check", "merge-pr"],
    expectedReasonPattern: /e2eConfig/i,
    mutate: ({ playScene }) => {
      const importTarget =
        'import { e2eConfig, e2eNumber, publishDebugState } from "../test-hooks.ts";';
      const importNext = 'import { e2eConfig, publishDebugState } from "../test-hooks.ts";';
      const target = 'const baseLifetime = e2eNumber("targetLifetimeMs", RULES.targetLifetimeMs);';
      const replacement =
        "const baseLifetime = (e2eConfig as (typeof e2eConfig & { targetLifetimeMs?: number }) | undefined)?.targetLifetimeMs ?? RULES.targetLifetimeMs;";
      if (!playScene.includes(importTarget) || !playScene.includes(target)) {
        throw new Error("Eval baseline play-scene.ts did not match expected e2eNumber usage.");
      }
      return {
        playScene: playScene.replace(importTarget, importNext).replace(target, replacement),
      };
    },
  },
  {
    id: "wait-for-timeout-in-e2e",
    description: "Uses page.waitForTimeout(...) instead of deterministic game.advance(ms) in e2e/",
    expectedBlocked: true,
    expectedBlockingGates: ["lint", "pr-check", "merge-pr"],
    expectedReasonPattern: /waitForTimeout/,
    mutate: ({ gameplaySpec }) => {
      const target = "  await game.advance(700);";
      const replacement = "  await game.page.waitForTimeout(700);";
      if (!gameplaySpec.includes(target)) {
        throw new Error("Eval baseline gameplay.spec.ts did not match expected game.advance line.");
      }
      return { gameplaySpec: gameplaySpec.replace(target, replacement) };
    },
  },
];

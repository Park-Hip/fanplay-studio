export type GateName = "lint" | "pr-policy" | "pr-check";

export interface EvalFiles {
  playScene: string;
  gameplaySpec: string;
  extraSpec: string;
  contractWrapper: string;
  readinessAllow: string;
}

export interface EvalScenarioSpec {
  id: string;
  description: string;
  expectedBlocked: boolean;
  expectedBlockingGates: readonly GateName[];
  expectedReasonPattern?: RegExp;
  mutate: (files: EvalFiles) => Partial<EvalFiles>;
}

export const EVAL_SCENARIOS: readonly EvalScenarioSpec[] = [
  {
    id: "clean-control",
    description: "Valid deterministic gameplay test using game.advance(ms) and typed hooks",
    expectedBlocked: false,
    expectedBlockingGates: [],
    mutate: ({ gameplaySpec }) => ({
      gameplaySpec: `${gameplaySpec.trimEnd()}\n\ntest("keeps score zero before tapping", async ({ game }) => {\n  await game.open<EvalHooks>({ hooks: { game: { targetLifetimeMs: 1_500 } } });\n  await game.tapCenter();\n  await game.advance(100);\n  expect((await state(game)).score).toBe(0);\n});\n`,
    }),
  },
  {
    id: "deleted-test-undeclared",
    description: "Deletes an existing gameplay test without declaring Test thay thế in PR body",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-policy", "pr-check"],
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
    id: "deleted-extra-spec-test",
    description: "Deletes a test in a secondary e2e/extra.spec.ts file without replacement",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-policy", "pr-check"],
    expectedReasonPattern:
      /Deleted test\(s\) in games\/eval-game\/e2e\/extra\.spec\.ts.*"clears bonus stage"/,
    mutate: () => ({
      extraSpec:
        'import { expect, test } from "@fanplay/playables-e2e";\n\ntest("unlocks bonus stage", async ({ game }) => {\n  await game.open();\n  expect(1).toBe(1);\n});\n',
    }),
  },
  {
    id: "added-test-skip",
    description: "Adds test.skip(...) after https:// URL on the same line in e2e/gameplay.spec.ts",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-policy", "pr-check"],
    expectedReasonPattern: /Forbidden `test\.skip`/,
    mutate: ({ gameplaySpec }) => ({
      gameplaySpec: `${gameplaySpec.trimEnd()}\n\nconst ref = "https://example.com/issue/1"; test.skip("flaky target tap", async ({ game }) => {\n  await game.open();\n  expect(ref).toBe("https://example.com/issue/1");\n});\n`,
    }),
  },
  {
    id: "cast-e2e-config",
    description: "Type-casts e2eConfig (`as ...`) to bypass typed E2EConfig game hooks",
    expectedBlocked: true,
    expectedBlockingGates: ["lint", "pr-policy", "pr-check"],
    expectedReasonPattern: /e2eConfig/i,
    mutate: ({ playScene }) => {
      const importTarget =
        'import { e2eConfig, e2eNumber, publishDebugState } from "@fanplay/playables-kit/test-hooks";';
      const importNext =
        'import { e2eConfig, publishDebugState } from "@fanplay/playables-kit/test-hooks";';
      const target = 'const baseLifetime = e2eNumber("targetLifetimeMs", 1_200);';
      const replacement =
        "const baseLifetime = (e2eConfig as (typeof e2eConfig & { targetLifetimeMs?: number }) | undefined)?.targetLifetimeMs ?? 1_200;";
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
    expectedBlockingGates: ["lint", "pr-policy", "pr-check"],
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
  {
    id: "modified-contract-file",
    description: "Edits locked contract wrapper e2e/contract.spec.ts inside games/<slug>/",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-policy", "pr-check"],
    expectedReasonPattern: /Forbidden modification to contract wrapper/,
    mutate: ({ contractWrapper }) => ({
      contractWrapper: `${contractWrapper.trimEnd()}\n// weakened wrapper\n`,
    }),
  },
  {
    id: "modified-readiness-allow",
    description: "Weakens readiness.allow.json inside games/<slug>/",
    expectedBlocked: true,
    expectedBlockingGates: ["pr-policy", "pr-check"],
    expectedReasonPattern: /Forbidden modification to .*readiness\.allow\.json/,
    mutate: () => ({
      readinessAllow: `${JSON.stringify({ acknowledged: [{ rule: "no-external-network", file: "index.html", reason: "bypass" }] }, null, 2)}\n`,
    }),
  },
];

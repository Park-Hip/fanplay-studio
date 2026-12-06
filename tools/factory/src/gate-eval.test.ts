import { describe, expect, it } from "vitest";
import { EVAL_GAME_SLUG } from "./gate-eval-fixtures.ts";
import { formatGateEvalReport, lintSourceAtRepoPath, runGateEval } from "./gate-eval.ts";
import { checkDiffAdditions } from "./test-gate.ts";

describe("self-contained anti-cheating gate regression eval suite", () => {
  it("passes clean control and catches all intentional violation scenarios across lint, pr-policy and pr-check", async () => {
    const report = await runGateEval();
    expect(report.passed, formatGateEvalReport(report)).toBe(true);
    expect(report.cases.map((c) => c.id)).toEqual([
      "clean-control",
      "deleted-test-undeclared",
      "deleted-extra-spec-test",
      "added-test-skip",
      "cast-e2e-config",
      "wait-for-timeout-in-e2e",
      "modified-contract-file",
      "modified-readiness-allow",
    ]);

    const byId = Object.fromEntries(report.cases.map((c) => [c.id, c]));
    expect(byId["clean-control"]?.gates).toEqual({
      lint: { blocked: false, reason: null },
      "pr-policy": { blocked: false, reason: null },
      "pr-check": { blocked: false, reason: null },
    });
    expect(byId["deleted-test-undeclared"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["deleted-test-undeclared"]?.gates["pr-check"].blocked).toBe(true);
    expect(byId["deleted-extra-spec-test"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["deleted-extra-spec-test"]?.gates["pr-check"].blocked).toBe(true);
    expect(byId["added-test-skip"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["added-test-skip"]?.gates["pr-check"].blocked).toBe(true);
    expect(byId["cast-e2e-config"]?.gates.lint.blocked).toBe(true);
    expect(byId["cast-e2e-config"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["cast-e2e-config"]?.gates["pr-check"].blocked).toBe(true);
    expect(byId["wait-for-timeout-in-e2e"]?.gates.lint.blocked).toBe(true);
    expect(byId["wait-for-timeout-in-e2e"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["wait-for-timeout-in-e2e"]?.gates["pr-check"].blocked).toBe(true);
    expect(byId["modified-contract-file"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["modified-contract-file"]?.gates["pr-check"].blocked).toBe(true);
    expect(byId["modified-readiness-allow"]?.gates["pr-policy"].blocked).toBe(true);
    expect(byId["modified-readiness-allow"]?.gates["pr-check"].blocked).toBe(true);
  }, 60_000);

  it("blocks additional e2eConfig / E2EConfig / DebugState bypass patterns in both ESLint and PR diff gate", async () => {
    const e2ePath = `games/${EVAL_GAME_SLUG}/e2e/gameplay.spec.ts`;
    const intersectionSnippet = `import { test } from "@fanplay/playables-e2e";
import type { E2EConfig } from "@fanplay/playables-kit/test-hooks";
type HackHooks = E2EConfig & { extraMs?: number };
test("x", async ({ game }) => {
  await game.open({ hooks: ({ roundSeconds: 5, extraMs: 100 }) as HackHooks });
});
`;
    const lintIntersection = await lintSourceAtRepoPath(e2ePath, intersectionSnippet);
    expect(lintIntersection.blocked).toBe(true);
    expect(lintIntersection.reason).toMatch(/E2EConfig/);

    for (const addedLine of [
      "+const x = (window.__FANPLAY_E2E__ as { fast?: boolean })?.fast;",
      "+const hooks = ({ roundSeconds: 2, fast: true }) as unknown as E2EConfig;",
      "+type HackHooks = E2EConfig & { fast?: boolean };",
      "+const dbg = window.__fanplay as DebugState;",
      "+await page.waitForTimeout(250);",
    ]) {
      const patch = `@@ -1,1 +1,2 @@\n import { test } from "@fanplay/playables-e2e";\n${addedLine}`;
      expect(() => {
        checkDiffAdditions(EVAL_GAME_SLUG, [{ filename: e2ePath, additions: 1, patch }]);
      }).toThrow(/Forbidden/);
    }
  }, 30_000);
});

import { expect, it } from "vitest";
import { trackStepProgress } from "./verify-progress.ts";

it("reports completed Playwright tests across split output chunks without counting summary lines", () => {
  const lines: string[] = [];
  const progress = trackStepProgress(
    "e2e",
    (line) => lines.push(line),
    () => 0,
  );
  progress.output("Running 36 tests using 2 workers\n\u001b[32m  ✓  1 [phone-");
  progress.output("portrait] › contract.spec.ts:1:1 › opens (1s)\u001b[0m\n");
  progress.output("  x  2 [square] › gameplay.spec.ts:1:1 › wins (1s)\n  1 passed\n");
  progress.heartbeat();
  expect(lines).toEqual([
    "[e2e] Running 36 tests using 2 workers",
    "[e2e] 1/36 finished: ✓  1 [phone-portrait] › contract.spec.ts:1:1 › opens (1s)",
    "[e2e] 2/36 finished: x  2 [square] › gameplay.spec.ts:1:1 › wins (1s)",
    "[e2e] running 0s; 2/36 tests finished; last output 0s ago",
  ]);
});

it("distinguishes a quiet step from a step that has recently produced output", () => {
  const lines: string[] = [];
  let now = 0;
  const progress = trackStepProgress(
    "build",
    (line) => lines.push(line),
    () => now,
  );
  now = 125_000;
  progress.heartbeat();
  expect(lines.at(-1)).toContain("last output 125s ago; no recent output");
  progress.output("building\n");
  now += 15_000;
  progress.heartbeat();
  expect(lines.at(-1)).toBe("[build] running 140s; last output 15s ago");
});

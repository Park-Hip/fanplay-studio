import { describe, expect, it } from "vitest";
import { withTitle } from "./new-game.ts";
import { formatVerifyReport, formatVerifySummary, type VerifyReport } from "./verify.ts";

function failedReport(): VerifyReport {
  return {
    verdict: "FAIL",
    reason: "e2e failed with exit code 1.",
    game: "cho-dem",
    verifiedAt: "2026-12-02T00:00:00.000Z",
    commit: "abcdef1234567",
    dirty: true,
    sourceHash: "0123456789abcdef",
    distHash: null,
    steps: [
      { name: "build", command: "pnpm run build", exitCode: 0, durationMs: 1200, outputTail: "ok" },
      {
        name: "e2e",
        command: "pnpm run test:e2e",
        exitCode: 1,
        durationMs: 9000,
        outputTail: "1 failed",
      },
    ],
    evidence: ["test-results/a/test-finished-1.png", "test-results/b/test-finished-1.png"],
  };
}

describe("formatVerifyReport", () => {
  it("links the full log of the recorded run from the report directory", () => {
    const text = formatVerifyReport({
      ...failedReport(),
      runId: "run-1",
      log: ".factory/verify-runs/run-1.log",
    });
    expect(text).toContain("- Run: run-1");
    expect(text).toContain("[.factory/verify-runs/run-1.log](verify-runs/run-1.log)");
  });
  it("shows the verdict, the failing step's output and the evidence", () => {
    const text = formatVerifyReport(failedReport());
    expect(text).toContain("## Verify: cho-dem → FAIL");
    expect(text).toContain("abcdef1234567 (with uncommitted changes)");
    expect(text).toContain("| e2e | `pnpm run test:e2e` | 1 | 9.0s |");
    expect(text).toContain("### Output of e2e\n\n```\n1 failed\n```");
    expect(text).toContain("- test-results/a/test-finished-1.png");
  });
});

describe("formatVerifySummary", () => {
  it("keeps only what is needed to act on a failure", () => {
    expect(formatVerifySummary(failedReport())).toBe(
      [
        "Verify cho-dem: FAIL",
        "Reason: e2e failed with exit code 1.",
        "Commit: abcdef123456 (with uncommitted changes)",
        "Output of e2e (last lines):",
        "1 failed",
        "Evidence: 2 screenshots in test-results/",
      ].join("\n"),
    );
  });

  it("is three lines for a clean pass", () => {
    const report: VerifyReport = {
      ...failedReport(),
      verdict: "PASS",
      reason: null,
      dirty: false,
      steps: [],
    };
    expect(formatVerifySummary(report)).toBe(
      "Verify cho-dem: PASS\nCommit: abcdef123456\nEvidence: 2 screenshots in test-results/",
    );
  });
});

describe("withTitle", () => {
  it("sets the title of every language and escapes it", () => {
    const strings = 'en: {\n  title: "Star Catcher",\n},\nvi: {\n  title: "Hái Sao",\n},';
    expect(withTitle(strings, 'Say "hi"')).toBe(
      'en: {\n  title: "Say \\"hi\\"",\n},\nvi: {\n  title: "Say \\"hi\\"",\n},',
    );
  });

  it("fails when the template has no title string", () => {
    expect(() => withTitle("const STRINGS = {};", "X")).toThrow(/no `title/);
  });
});

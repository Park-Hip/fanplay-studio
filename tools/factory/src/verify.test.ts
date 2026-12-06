import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { withTitle } from "./new-game.ts";
import {
  collectEvidencePaths,
  formatVerifyReport,
  formatVerifySummary,
  stepsFor,
  type VerifyReport,
} from "./verify.ts";
import { gameDir, listGames, ROOT, TEMPLATE_DIR } from "./workspace.ts";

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

describe("build-once contract (ADR-003)", () => {
  it("runs `build` exactly once before `readiness` and `e2e` in verify steps", () => {
    const steps = stepsFor(path.join(ROOT, "games", "tap-dot"));
    const buildSteps = steps.filter((step) => /\bbuild\b/.test(step.command));
    expect(buildSteps).toHaveLength(1);
    expect(buildSteps[0]?.name).toBe("build");
    const names = steps.map((step) => step.name);
    expect(names.indexOf("build")).toBeGreaterThanOrEqual(0);
    expect(names.indexOf("build")).toBeLessThan(names.indexOf("readiness"));
    expect(names.indexOf("readiness")).toBeLessThan(names.indexOf("e2e"));
  });

  it("serves prebuilt dist/ via `vite preview` in Playwright webServer without rebuilding", async () => {
    const sharedConfig = await readFile(
      path.join(ROOT, "packages", "playables-e2e", "src", "config.ts"),
      "utf8",
    );
    expect(sharedConfig).toContain("vite preview");
    expect(sharedConfig).not.toMatch(/pnpm\s+(?:run\s+)?build|vite\s+build/);

    const dirs = [TEMPLATE_DIR, ...(await listGames()).map((slug) => gameDir(slug))];
    for (const dir of dirs) {
      const config = await readFile(path.join(dir, "playwright.config.ts"), "utf8");
      expect(config).toContain("createPlayablesConfig");
      expect(config).not.toMatch(/pnpm\s+(?:run\s+)?build|vite\s+build/);
    }
  });

  it("builds once in `pnpm check` and CI workflow before readiness and E2E", async () => {
    const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8")) as {
      scripts: Record<string, string>;
    };
    const checkParts = (pkg.scripts.check ?? "").split("&&").map((part) => part.trim());
    expect(checkParts.filter((part) => part === "pnpm build")).toHaveLength(1);
    expect(checkParts.indexOf("pnpm build")).toBeLessThan(checkParts.indexOf("pnpm readiness"));
    expect(checkParts.indexOf("pnpm readiness")).toBeLessThan(checkParts.indexOf("pnpm test:e2e"));

    const ciYaml = await readFile(path.join(ROOT, ".github", "workflows", "ci.yml"), "utf8");
    const buildMatches = ciYaml.match(/^\s*-\s*run:\s*pnpm build\s*$/gm) ?? [];
    expect(buildMatches).toHaveLength(1);
    expect(ciYaml.indexOf("run: pnpm build")).toBeLessThan(ciYaml.indexOf("run: pnpm readiness"));
    expect(ciYaml.indexOf("run: pnpm readiness")).toBeLessThan(
      ciYaml.indexOf("pnpm factory ci-scope"),
    );
  });

  it("collects canonical PNG evidence in test-results/ without duplicating Playwright attachments/", () => {
    expect(
      collectEvidencePaths([
        "gameplay-menu-square/first-screen.png",
        "gameplay-menu-square/attachments/first-screen-abc123.png",
        "gameplay-menu-square/test-finished-1.png",
        "gameplay-menu-square/trace.zip",
      ]),
    ).toEqual([
      "test-results/gameplay-menu-square/first-screen.png",
      "test-results/gameplay-menu-square/test-finished-1.png",
    ]);
  });
});

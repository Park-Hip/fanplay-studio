import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { checkContract } from "./contract.ts";
import { hashDirectory, hashSources, listFiles } from "./hash.ts";
import { capture, freePort, runStep, type StepResult } from "./run.ts";
import { ROOT, TEMPLATE_DIR } from "./workspace.ts";

export type Verdict = "PASS" | "FAIL" | "BLOCKED";

export interface VerifyReport {
  verdict: Verdict;
  /** Why the verdict is not PASS, in one line. */
  reason: string | null;
  game: string;
  verifiedAt: string;
  commit: string | null;
  /** Uncommitted changes in the game folder at verification time. */
  dirty: boolean;
  sourceHash: string;
  /** Hash of dist/ that passed. `factory package` only ships this exact build. */
  distHash: string | null;
  steps: StepResult[];
  /** Screenshots and other files a reviewer can open. */
  evidence: string[];
}

const STEPS: readonly [name: string, command: string][] = [
  ["typecheck", "pnpm run typecheck"],
  ["build", "pnpm run build"],
  ["readiness", "pnpm run readiness"],
  ["e2e", "pnpm run test:e2e"],
];

/** Output that means the environment, not the game, is broken. */
const BLOCKED_PATTERNS: readonly [RegExp, string][] = [
  [
    /Executable doesn't exist|playwright install/i,
    "Playwright browsers are missing: run `pnpm exec playwright install chromium`.",
  ],
  [
    /command not found|is not recognized as an internal or external command/i,
    "A required tool is not installed.",
  ],
  [
    /ERR_PNPM_NO_SCRIPT|Missing script/i,
    "The game is missing a factory script: compare its package.json with the template.",
  ],
];

export function reportPath(dir: string, extension: "json" | "md"): string {
  return path.join(dir, ".factory", `verify-report.${extension}`);
}

export async function verifyGame(dir: string, label: string): Promise<VerifyReport> {
  const isTemplate = path.resolve(dir) === path.resolve(TEMPLATE_DIR);
  const base = {
    game: label,
    verifiedAt: new Date().toISOString(),
    commit: (await capture("git rev-parse HEAD", ROOT)) ?? null,
    dirty: ((await capture(`git status --porcelain -- "${dir}"`, ROOT)) ?? "") !== "",
    sourceHash: await hashSources(dir),
  };

  const steps: StepResult[] = [];
  let verdict: Verdict = "PASS";
  let reason: string | null = null;

  const drift = isTemplate ? [] : await checkContract(dir, TEMPLATE_DIR);
  if (drift.length > 0) {
    verdict = "FAIL";
    reason = `Contract files differ from the template: ${drift.map((d) => `${d.file} (${d.problem})`).join(", ")}. Run \`pnpm factory sync-contract ${label}\`.`;
  } else if (!existsSync(path.join(dir, "node_modules"))) {
    verdict = "BLOCKED";
    reason = "Dependencies are not installed: run `pnpm install` at the repository root.";
  } else {
    for (const [name, command] of STEPS) {
      console.log(`\n▶ ${name}: ${command}`);
      const env = name === "e2e" ? { FANPLAY_E2E_PORT: String(await freePort()) } : undefined;
      const step = await runStep(name, command, dir, env ? { env } : {});
      steps.push(step);
      if (step.exitCode !== 0) {
        const blocked = BLOCKED_PATTERNS.find(([pattern]) => pattern.test(step.outputTail));
        verdict = blocked ? "BLOCKED" : "FAIL";
        reason = blocked ? blocked[1] : `${name} failed with exit code ${step.exitCode}.`;
        break;
      }
    }
  }

  // Playwright clears test-results/ on each run, so its screenshots belong to this run only.
  const ranE2e = steps.some((step) => step.name === "e2e");
  const evidence = ranE2e
    ? (await listFiles(path.join(dir, "test-results")))
        .filter((file) => file.endsWith(".png"))
        .map((file) => `test-results/${file}`)
    : [];

  const report: VerifyReport = {
    verdict,
    reason,
    ...base,
    distHash: verdict === "PASS" ? await hashDirectory(path.join(dir, "dist")) : null,
    steps,
    evidence,
  };
  await mkdir(path.join(dir, ".factory"), { recursive: true });
  await writeFile(reportPath(dir, "json"), `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(reportPath(dir, "md"), formatVerifyReport(report));
  return report;
}

export async function readVerifyReport(dir: string): Promise<VerifyReport | undefined> {
  const file = reportPath(dir, "json");
  return existsSync(file) ? (JSON.parse(await readFile(file, "utf8")) as VerifyReport) : undefined;
}

/** The evidence block a bot pastes into its PR or hand-off message. */
export function formatVerifyReport(report: VerifyReport): string {
  const lines = [
    `## Verify: ${report.game} → ${report.verdict}`,
    "",
    ...(report.reason ? [`Reason: ${report.reason}`, ""] : []),
    `- Commit: ${report.commit ?? "unknown"}${report.dirty ? " (with uncommitted changes)" : ""}`,
    `- Source hash: ${report.sourceHash.slice(0, 12)}`,
    `- Dist hash: ${report.distHash?.slice(0, 12) ?? "none"}`,
    `- Verified at: ${report.verifiedAt}`,
    "",
    "| Step | Command | Exit | Time |",
    "|-|-|-|-|",
    ...report.steps.map(
      (s) =>
        `| ${s.name} | \`${s.command}\` | ${s.exitCode} | ${(s.durationMs / 1000).toFixed(1)}s |`,
    ),
    "",
  ];
  const failed = report.steps.find((s) => s.exitCode !== 0);
  if (failed) lines.push(`### Output of ${failed.name}`, "", "```", failed.outputTail, "```", "");
  if (report.evidence.length > 0) {
    lines.push("### Evidence", "", ...report.evidence.map((file) => `- ${file}`), "");
  }
  return lines.join("\n");
}

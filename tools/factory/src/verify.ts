import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { checkContract } from "./contract.ts";
import { hashDirectory, hashSources, listFiles } from "./hash.ts";
import { checkQuarantineTarget, formatQuarantineReport } from "./quarantine.ts";
import { VERIFY_RUN_ID_ENV } from "./process-tree.ts";
import { capture, freePort, runStep, type StepResult } from "./run.ts";
import { ROOT, TEMPLATE_DIR } from "./workspace.ts";
import { trackStepProgress } from "./verify-progress.ts";
import { startVerifySession } from "./verify-session.ts";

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
  runId?: string;
  log?: string;
}

export interface Step {
  name: string;
  command: string;
  /** "root" runs at the repository root, with the same Prettier and ESLint config as CI. */
  cwd: "game" | "root";
}

/** Cheap checks first, so a formatting slip fails in seconds instead of after the e2e run. */
export function stepsFor(dir: string): Step[] {
  const target = JSON.stringify(path.relative(ROOT, dir).split(path.sep).join("/"));
  return [
    { name: "format", command: `pnpm exec prettier --check ${target}`, cwd: "root" },
    { name: "lint", command: `pnpm exec eslint --max-warnings 0 ${target}`, cwd: "root" },
    { name: "typecheck", command: "pnpm run typecheck", cwd: "game" },
    { name: "build", command: "pnpm run build", cwd: "game" },
    { name: "readiness", command: "pnpm run readiness", cwd: "game" },
    { name: "e2e", command: "pnpm run test:e2e -- --grep-invert @quarantine", cwd: "game" },
  ];
}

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

export function collectEvidencePaths(files: readonly string[]): string[] {
  return files
    .filter((file) => file.endsWith(".png") && !file.split("/").includes("attachments"))
    .map((file) => `test-results/${file}`);
}

export function reportPath(dir: string, extension: "json" | "md"): string {
  return path.join(dir, ".factory", `verify-report.${extension}`);
}

export async function verifyGame(
  dir: string,
  label: string,
  options: { timeoutMs?: number } = {},
): Promise<VerifyReport> {
  const session = startVerifySession(dir, label, options.timeoutMs ?? 20 * 60_000);
  let report: VerifyReport;
  try {
    report = await runVerification(dir, label, session);
  } catch (error) {
    session.finish("BLOCKED", String(error));
    throw error;
  }
  if (session.signal.aborted && report.verdict !== "BLOCKED") {
    report.verdict = "BLOCKED";
    report.distHash = null;
    report.reason = String(session.signal.reason);
    await writeReport(dir, report);
  }
  session.finish(report.verdict, report.reason);
  return report;
}

async function runVerification(
  dir: string,
  label: string,
  session: ReturnType<typeof startVerifySession>,
): Promise<VerifyReport> {
  session.progress(`Verify ${label}: run ${session.status.id}; log ${session.status.log}`);
  session.progress(
    `Follow: pnpm factory verify-status ${label}; cancel: pnpm factory verify-stop ${label}`,
  );
  const isTemplate = path.resolve(dir) === path.resolve(TEMPLATE_DIR);
  const base = {
    game: label,
    verifiedAt: new Date().toISOString(),
    commit: (await capture("git rev-parse HEAD", ROOT)) ?? null,
    dirty: ((await capture(`git status --porcelain -- "${dir}"`, ROOT)) ?? "") !== "",
    sourceHash: await hashSources(dir),
    runId: session.status.id,
    log: path.relative(dir, session.status.log).split(path.sep).join("/"),
  };

  const steps: StepResult[] = [];
  let verdict: Verdict = "PASS";
  let reason: string | null = null;

  await writeReport(dir, {
    ...base,
    verdict: "BLOCKED",
    reason: "Verify is still running; no completed result for this run.",
    steps: [],
    distHash: null,
    evidence: [],
  });

  const drift = isTemplate ? [] : await checkContract(dir, TEMPLATE_DIR);
  const quarantine = await checkQuarantineTarget(
    dir,
    isTemplate ? "templates/game-phaser" : `games/${label}`,
  );
  if (drift.length > 0) {
    verdict = "FAIL";
    reason = `Contract files differ from the template: ${drift.map((d) => `${d.file} (${d.problem})`).join(", ")}. Run \`pnpm factory sync-contract ${label}\`.`;
  } else if (quarantine.violations.length > 0) {
    verdict = "FAIL";
    reason = formatQuarantineReport(quarantine).split("\n").slice(0, 2).join(" ");
  } else if (!existsSync(path.join(dir, "node_modules"))) {
    verdict = "BLOCKED";
    reason = "Dependencies are not installed: run `pnpm install` at the repository root.";
  } else {
    for (const { name, command, cwd } of stepsFor(dir)) {
      session.step(name);
      session.progress(`▶ ${name}: ${command}`);
      const env: Record<string, string> = {
        [VERIFY_RUN_ID_ENV]: session.status.id,
        ...(name === "e2e" ? { FANPLAY_E2E_PORT: String(await freePort()) } : {}),
      };
      const progress = trackStepProgress(name, (line) => {
        session.progress(line);
      });
      const heartbeat = setInterval(() => {
        progress.heartbeat();
      }, 15_000);
      let step: StepResult;
      try {
        step = await runStep(name, command, cwd === "root" ? ROOT : dir, {
          quiet: true,
          env,
          signal: session.signal,
          onStart(pid) {
            session.worker(pid);
          },
          onOutput(text) {
            progress.output(text);
            session.output(text, progress.tests());
          },
        });
      } finally {
        clearInterval(heartbeat);
        session.worker(null);
      }
      session.progress(
        `[${name}] ` +
          `${step.exitCode === 0 ? "ok" : `exit ${step.exitCode}`} (${seconds(step.durationMs)})`,
      );
      steps.push(step);
      if (session.signal.aborted) {
        verdict = "BLOCKED";
        reason =
          session.signal.reason instanceof Error
            ? session.signal.reason.message
            : "Verify cancelled.";
        break;
      }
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
    ? collectEvidencePaths(await listFiles(path.join(dir, "test-results")))
    : [];

  const report: VerifyReport = {
    verdict,
    reason,
    ...base,
    distHash: verdict === "PASS" ? await hashDirectory(path.join(dir, "dist")) : null,
    steps,
    evidence,
  };
  if (session.signal.aborted) {
    report.verdict = "BLOCKED";
    report.distHash = null;
    report.reason =
      session.signal.reason instanceof Error ? session.signal.reason.message : "Verify cancelled.";
  }
  await writeReport(dir, report);
  return report;
}

async function writeReport(dir: string, report: VerifyReport): Promise<void> {
  await mkdir(path.join(dir, ".factory"), { recursive: true });
  await writeFile(reportPath(dir, "json"), `${JSON.stringify(report, null, 2)}\n`);
  await writeFile(reportPath(dir, "md"), formatVerifyReport(report));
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
    ...(report.runId ? [`- Run: ${report.runId}`] : []),
    ...(report.log
      ? [`- Full log: [${report.log}](${report.log.replace(/^\.factory\//, "")})`]
      : []),
    "",
    "| Step | Command | Exit | Time |",
    "|-|-|-|-|",
    ...report.steps.map(
      (s) => `| ${s.name} | \`${s.command}\` | ${s.exitCode} | ${seconds(s.durationMs)} |`,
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

/**
 * What `factory verify` prints when it finishes: the verdict and only what is needed to act on
 * it. The step list, every screenshot and the full output stay in the report file.
 */
export function formatVerifySummary(report: VerifyReport): string {
  const commit = report.commit ? report.commit.slice(0, 12) : "unknown";
  const lines = [
    `Verify ${report.game}: ${report.verdict}`,
    ...(report.reason ? [`Reason: ${report.reason}`] : []),
    `Commit: ${commit}${report.dirty ? " (with uncommitted changes)" : ""}`,
  ];
  const failed = report.steps.find((s) => s.exitCode !== 0);
  if (failed) lines.push(`Output of ${failed.name} (last lines):`, failed.outputTail);
  if (report.evidence.length > 0)
    lines.push(`Evidence: ${report.evidence.length} screenshots in test-results/`);
  return lines.join("\n");
}

function seconds(durationMs: number): string {
  return `${(durationMs / 1000).toFixed(1)}s`;
}

import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { checkContractWrappers } from "./pr-policy.ts";
import { hashDirectory, hashSources, listFiles } from "./hash.ts";
import { VERIFY_RUN_ID_ENV } from "./process-tree.ts";
import { capture, freePort, runStep, type StepResult } from "./run.ts";
import { ROOT, TEMPLATE_DIR, UsageError } from "./workspace.ts";
import { trackStepProgress } from "./verify-progress.ts";
import { startVerifySession } from "./verify-session.ts";

export type Verdict = "PASS" | "FAIL" | "BLOCKED";
export type VerifyMode = "full" | "fast";

export const FAST_VIEWPORT_PROJECT = "phone-portrait";

export interface VerifyReport {
  verdict: Verdict;
  /** `"full"` runs all 3 Playables viewports + monkey test; `"fast"` runs 1 viewport for inner-loop edits. */
  mode: VerifyMode;
  /** Human-readable scope notice when `mode === "fast"`, or `null` in full mode. */
  modeNotice?: string | null;
  /** Spec paths run in `--fast` mode (relative to the game directory). */
  fastSpecs?: string[];
  /** Why the verdict is not PASS, in one line. */
  reason: string | null;
  game: string;
  verifiedAt: string;
  commit: string | null;
  /** Uncommitted changes in the game folder at verification time. */
  dirty: boolean;
  sourceHash: string;
  /** Hash of dist/ that passed. `factory package` only ships a full-mode verified build. */
  distHash: string | null;
  steps: StepResult[];
  /** Screenshots and other files a reviewer can open. */
  evidence: string[];
  runId?: string;
  log?: string;
}

export interface VerifyOptions {
  timeoutMs?: number | undefined;
  fast?: boolean | undefined;
  specs?: readonly string[] | undefined;
}

export interface Step {
  name: string;
  command: string;
  /** "root" runs at the repository root, with the same Prettier and ESLint config as CI. */
  cwd: "game" | "root";
}

const SAFE_SPEC_REL_PATTERN = /^e2e\/[A-Za-z0-9._/-]+\.spec\.ts$/;

function isSubpath(parentDir: string, candidatePath: string): boolean {
  const rel = path.relative(path.resolve(parentDir), path.resolve(candidatePath));
  return rel.length > 0 && !rel.startsWith("..") && !path.isAbsolute(rel);
}

/**
 * Resolves the E2E spec list for `verify --fast`:
 * - When explicit `--spec` flags are given, validates that each points to an existing `e2e/*.spec.ts`
 *   inside `dir` (accepting `gameplay.spec.ts`, `e2e/gameplay.spec.ts`, or repo-relative paths).
 * - Otherwise selects all non-wrapper `e2e/*.spec.ts` files in `dir` (locked wrappers
 *   `contract.spec.ts` and `playthrough.spec.ts` excluded), falling back to
 *   `e2e/contract.spec.ts` when no gameplay spec exists yet (e.g. `templates/game-shell`).
 */
export async function resolveFastSpecs(
  dir: string,
  rawSpecs: readonly string[] = [],
): Promise<string[]> {
  const e2eRoot = path.resolve(dir, "e2e");
  const label = path.relative(ROOT, dir).split(path.sep).join("/") || dir;

  if (rawSpecs.length > 0) {
    const resolved: string[] = [];
    for (const raw of rawSpecs) {
      const trimmed = raw.trim();
      if (trimmed.length === 0 || trimmed.startsWith("-")) {
        throw new UsageError(
          `Invalid --spec ${JSON.stringify(raw)}: expected an e2e/*.spec.ts file inside ${label}.`,
        );
      }
      const normalized = trimmed.replaceAll("\\", "/");
      const candidates = [
        path.resolve(dir, normalized),
        ...(normalized.includes("/") ? [] : [path.resolve(e2eRoot, normalized)]),
        path.resolve(ROOT, normalized),
      ];
      const match = candidates.find(
        (candidate) =>
          isSubpath(e2eRoot, candidate) && candidate.endsWith(".spec.ts") && existsSync(candidate),
      );
      if (!match) {
        throw new UsageError(
          `Spec file ${JSON.stringify(raw)} was not found under ${label}/e2e/*.spec.ts.`,
        );
      }
      const rel = path.relative(path.resolve(dir), match).split(path.sep).join("/");
      if (!SAFE_SPEC_REL_PATTERN.test(rel)) {
        throw new UsageError(`Invalid spec path "${rel}".`);
      }
      if (!resolved.includes(rel)) resolved.push(rel);
    }
    return resolved;
  }

  const allE2eFiles = await listFiles(e2eRoot);
  const gameplaySpecs = allE2eFiles
    .filter(
      (file) =>
        file.endsWith(".spec.ts") && file !== "contract.spec.ts" && file !== "playthrough.spec.ts",
    )
    .sort()
    .map((file) => `e2e/${file}`);
  if (gameplaySpecs.length > 0) return gameplaySpecs;
  if (existsSync(path.join(e2eRoot, "contract.spec.ts"))) {
    return ["e2e/contract.spec.ts"];
  }
  return [];
}

export function buildFastE2eCommand(specs: readonly string[]): string {
  const specArgs = specs.map((spec) => JSON.stringify(spec)).join(" ");
  return `pnpm exec playwright test --project=${FAST_VIEWPORT_PROJECT} --grep-invert "@monkey"${specArgs ? ` ${specArgs}` : ""}`;
}

export function fastModeNotice(game: string, specs: readonly string[] = []): string {
  const targetSpecs = specs.length > 0 ? specs.join(", ") : "e2e/*.spec.ts";
  return `Fast mode (--fast): ran 1 viewport only (${FAST_VIEWPORT_PROJECT}) on ${targetSpecs}. Rejected by pr-body, preview, and package; run full \`pnpm factory verify ${game}\` on the final commit before pushing.`;
}

/** Cheap checks first, so a formatting slip fails in seconds instead of after the e2e run. */
export function stepsFor(
  dir: string,
  options: { fast?: boolean | undefined; specs?: readonly string[] | undefined } = {},
): Step[] {
  const target = JSON.stringify(path.relative(ROOT, dir).split(path.sep).join("/"));
  const isFast = options.fast === true || (options.specs?.length ?? 0) > 0;
  const e2eCommand = isFast ? buildFastE2eCommand(options.specs ?? []) : "pnpm run test:e2e";
  return [
    { name: "format", command: `pnpm exec prettier --check ${target}`, cwd: "root" },
    { name: "lint", command: `pnpm exec eslint --max-warnings 0 ${target}`, cwd: "root" },
    { name: "typecheck", command: "pnpm run typecheck", cwd: "game" },
    { name: "build", command: "pnpm run build", cwd: "game" },
    { name: "readiness", command: "pnpm run readiness", cwd: "game" },
    { name: "e2e", command: e2eCommand, cwd: "game" },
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
  options: VerifyOptions = {},
): Promise<VerifyReport> {
  const rawSpecs = options.specs ?? [];
  if (rawSpecs.length > 0 && options.fast !== true) {
    throw new UsageError(
      "--spec requires --fast (partial E2E runs cannot produce a full verify report).",
    );
  }
  const mode: VerifyMode = options.fast === true ? "fast" : "full";
  const fastSpecs = mode === "fast" ? await resolveFastSpecs(dir, rawSpecs) : undefined;

  const session = startVerifySession(dir, label, options.timeoutMs ?? 20 * 60_000, mode);
  let report: VerifyReport;
  try {
    report = await runVerification(dir, label, session, mode, fastSpecs);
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
  mode: VerifyMode,
  fastSpecs: readonly string[] | undefined,
): Promise<VerifyReport> {
  const modeSuffix = mode === "fast" ? ` (fast: ${FAST_VIEWPORT_PROJECT})` : "";
  session.progress(
    `Verify ${label}${modeSuffix}: run ${session.status.id}; log ${session.status.log}`,
  );
  session.progress(
    `Follow: pnpm factory verify-status ${label}; cancel: pnpm factory verify-stop ${label}`,
  );
  if (mode === "fast") {
    session.progress(fastModeNotice(label, fastSpecs));
  }
  const isTemplate = path.resolve(dir) === path.resolve(TEMPLATE_DIR);
  const modeNotice = mode === "fast" ? fastModeNotice(label, fastSpecs) : null;
  const base = {
    mode,
    modeNotice,
    ...(fastSpecs ? { fastSpecs: [...fastSpecs] } : {}),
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

  const drift = isTemplate ? [] : await checkContractWrappers(dir, TEMPLATE_DIR);
  if (drift.length > 0) {
    verdict = "FAIL";
    reason = `Contract wrappers differ from templates/game-shell: ${drift.map((d) => `${d.file} (${d.problem})`).join(", ")} (AGENTS.md rule 3).`;
  } else if (!existsSync(path.join(dir, "node_modules"))) {
    verdict = "BLOCKED";
    reason = "Dependencies are not installed: run `pnpm install` at the repository root.";
  } else {
    for (const { name, command, cwd } of stepsFor(dir, {
      fast: mode === "fast",
      specs: fastSpecs,
    })) {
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
  const isFast = report.mode === "fast";
  const headingSuffix = isFast ? " (fast - 1 viewport only)" : "";
  const notice = isFast
    ? (report.modeNotice ?? fastModeNotice(report.game, report.fastSpecs))
    : null;
  const modeLine = isFast
    ? `- Mode: fast (1 viewport only: ${FAST_VIEWPORT_PROJECT}${report.fastSpecs?.length ? `; specs: ${report.fastSpecs.join(", ")}` : ""})`
    : "- Mode: full (all 3 Playables viewports)";

  const lines = [
    `## Verify: ${report.game} → ${report.verdict}${headingSuffix}`,
    "",
    ...(notice ? [`> **Note:** ${notice}`, ""] : []),
    ...(report.reason ? [`Reason: ${report.reason}`, ""] : []),
    modeLine,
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
  const isFast = report.mode === "fast";
  const lines = [
    `Verify ${report.game}${isFast ? " (fast)" : ""}: ${report.verdict}`,
    ...(isFast
      ? [
          `Mode: fast (1 viewport only: ${FAST_VIEWPORT_PROJECT}; run full \`pnpm factory verify ${report.game}\` before pr-body or push)`,
        ]
      : []),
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

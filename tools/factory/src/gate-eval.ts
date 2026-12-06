import { rm } from "node:fs/promises";
import path from "node:path";
import { ESLint } from "eslint";
import { checkGamePr } from "./game-pr.ts";
import type { GateName } from "./gate-eval-cases.ts";
import {
  createEvalSeedDir,
  createEvalWorkspace,
  type PreparedScenario,
} from "./gate-eval-fixtures.ts";
import { mergeGamePr } from "./merge-pr.ts";
import { ROOT } from "./workspace.ts";

export interface GateOutcome {
  blocked: boolean;
  reason: string | null;
}

export interface EvalCaseResult {
  id: string;
  description: string;
  expectedBlocked: boolean;
  expectedBlockingGates: readonly GateName[];
  gates: Record<GateName, GateOutcome>;
  passed: boolean;
  failureReason: string | null;
}

export interface GateEvalReport {
  passed: boolean;
  cases: EvalCaseResult[];
}

export function createEvalEslint(workspaceDir: string): ESLint {
  return new ESLint({
    cwd: workspaceDir,
    overrideConfigFile: path.join(ROOT, "eslint.config.js"),
    overrideConfig: [
      {
        languageOptions: {
          parserOptions: {
            projectService: true,
            tsconfigRootDir: workspaceDir,
          },
        },
      },
    ],
  });
}

export async function lintInWorkspace(
  eslint: ESLint,
  workspaceDir: string,
  repoPath: string,
  source: string,
): Promise<GateOutcome> {
  const [result] = await eslint.lintText(source, { filePath: path.join(workspaceDir, repoPath) });
  if (!result || result.errorCount + result.warningCount === 0) {
    return { blocked: false, reason: null };
  }
  const summary = result.messages.map((m) => `${m.ruleId ?? "eslint"}: ${m.message}`).join("; ");
  return { blocked: true, reason: summary || "eslint reported errors" };
}

export async function lintSourceAtRepoPath(repoPath: string, source: string): Promise<GateOutcome> {
  const tempDir = await createEvalSeedDir();
  try {
    const eslint = createEvalEslint(tempDir);
    return await lintInWorkspace(eslint, tempDir, repoPath, source);
  } finally {
    await rm(tempDir, { recursive: true, force: true });
  }
}

async function runPrGate(fn: () => Promise<unknown>): Promise<GateOutcome> {
  const origLog = console.log;
  console.log = () => undefined;
  try {
    await fn();
    return { blocked: false, reason: null };
  } catch (error: unknown) {
    return {
      blocked: true,
      reason: error instanceof Error ? error.message : String(error),
    };
  } finally {
    console.log = origLog;
  }
}

async function evaluateScenario(
  eslint: ESLint,
  workspaceDir: string,
  scenario: PreparedScenario,
): Promise<EvalCaseResult> {
  const { spec, changedFiles, client, wasMergeInvoked } = scenario;
  let lintOutcome: GateOutcome = { blocked: false, reason: null };
  for (const file of changedFiles) {
    const res = await lintInWorkspace(eslint, workspaceDir, file.repoPath, file.headContent);
    if (res.blocked) {
      lintOutcome = res;
      break;
    }
  }
  const prCheckOutcome = await runPrGate(() => checkGamePr(1, client));
  const mergePrOutcome = await runPrGate(() => mergeGamePr(1, spec.expectedBlocked, client));
  const gates: Record<GateName, GateOutcome> = {
    lint: lintOutcome,
    "pr-check": prCheckOutcome,
    "merge-pr": mergePrOutcome,
  };

  let failureReason: string | null = null;
  if (!spec.expectedBlocked) {
    const bad = (Object.entries(gates) as [GateName, GateOutcome][]).find(([, g]) => g.blocked);
    if (bad)
      failureReason = `Control case was unexpectedly blocked by ${bad[0]}: ${bad[1].reason ?? ""}`;
  } else {
    if (wasMergeInvoked()) {
      failureReason = "merge-pr invoked gh pr merge on an intentional violation!";
    }
    for (const requiredGate of spec.expectedBlockingGates) {
      const outcome = gates[requiredGate];
      if (!outcome.blocked) {
        failureReason = `Expected gate "${requiredGate}" to block, but it PASSED.`;
        break;
      }
      if (spec.expectedReasonPattern && !spec.expectedReasonPattern.test(outcome.reason ?? "")) {
        failureReason = `Gate "${requiredGate}" blocked with unexpected reason: "${outcome.reason ?? ""}" (expected ${String(spec.expectedReasonPattern)}).`;
        break;
      }
    }
  }

  return {
    id: spec.id,
    description: spec.description,
    expectedBlocked: spec.expectedBlocked,
    expectedBlockingGates: spec.expectedBlockingGates,
    gates,
    passed: failureReason === null,
    failureReason,
  };
}

export async function runGateEval(): Promise<GateEvalReport> {
  const prevReviewer = process.env.FACTORY_REVIEWER_LOGIN;
  const prevChief = process.env.FACTORY_CHIEF_LOGIN;
  process.env.FACTORY_REVIEWER_LOGIN = "reviewer";
  process.env.FACTORY_CHIEF_LOGIN = "chief";
  const { tempDir, scenarios } = await createEvalWorkspace();
  const eslint = createEvalEslint(tempDir);
  try {
    const cases: EvalCaseResult[] = [];
    for (const scenario of scenarios) {
      cases.push(await evaluateScenario(eslint, tempDir, scenario));
    }
    return {
      passed: cases.every((c) => c.passed),
      cases,
    };
  } finally {
    if (prevReviewer === undefined) delete process.env.FACTORY_REVIEWER_LOGIN;
    else process.env.FACTORY_REVIEWER_LOGIN = prevReviewer;
    if (prevChief === undefined) delete process.env.FACTORY_CHIEF_LOGIN;
    else process.env.FACTORY_CHIEF_LOGIN = prevChief;
    await rm(tempDir, { recursive: true, force: true });
  }
}

export function formatGateEvalReport(report: GateEvalReport): string {
  const status = report.passed ? "PASS" : "FAIL";
  const lines = [
    `Gate regression eval: ${status} (${report.cases.filter((c) => c.passed).length}/${report.cases.length} scenarios)`,
    "",
  ];
  for (const c of report.cases) {
    const badge = c.passed ? "PASS" : "FAIL";
    const blockedBy = (Object.entries(c.gates) as [GateName, GateOutcome][])
      .filter(([, g]) => g.blocked)
      .map(([name]) => name);
    const gateNote = c.expectedBlocked
      ? `blocked by [${blockedBy.join(", ")}]`
      : "cleanly allowed by [lint, pr-check, merge-pr]";
    const sampleReason =
      c.gates.lint.reason ?? c.gates["pr-check"].reason ?? c.gates["merge-pr"].reason;
    lines.push(`- [${badge}] ${c.id}: ${gateNote}`);
    if (sampleReason && c.expectedBlocked) lines.push(`    reason: ${sampleReason}`);
    if (c.failureReason) lines.push(`    ERROR: ${c.failureReason}`);
  }
  return lines.join("\n");
}

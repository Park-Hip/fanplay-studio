import { spawn } from "node:child_process";
import { rm } from "node:fs/promises";
import path from "node:path";
import { checkGamePr } from "./game-pr.ts";
import type { GateName } from "./gate-eval-cases.ts";
import { createEvalWorkspace, type PreparedScenario } from "./gate-eval-fixtures.ts";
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

interface EslintJsonEntry {
  errorCount: number;
  warningCount: number;
  messages: { ruleId: string | null; message: string }[];
}

export function lintSourceAtRepoPath(repoPath: string, source: string): Promise<GateOutcome> {
  const eslintBin = path.join(ROOT, "node_modules", "eslint", "bin", "eslint.js");
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        eslintBin,
        "--max-warnings",
        "0",
        "--stdin",
        "--stdin-filename",
        repoPath,
        "--format",
        "json",
      ],
      { cwd: ROOT, env: { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1" } },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve({ blocked: false, reason: null });
        return;
      }
      try {
        const parsed = JSON.parse(stdout) as EslintJsonEntry[];
        const msgs = (parsed[0]?.messages ?? []).map(
          (m) => `${m.ruleId ?? "eslint"}: ${m.message}`,
        );
        const summary =
          msgs.length > 0
            ? msgs.join("; ")
            : stderr.trim() || `eslint exited with code ${code ?? 1}`;
        resolve({ blocked: true, reason: summary });
      } catch {
        resolve({ blocked: true, reason: stderr.trim() || `eslint exited with code ${code ?? 1}` });
      }
    });
    child.stdin.end(source, "utf8");
  });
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

async function evaluateScenario(scenario: PreparedScenario): Promise<EvalCaseResult> {
  const { spec, changedFiles, client, wasMergeInvoked } = scenario;
  let lintOutcome: GateOutcome = { blocked: false, reason: null };
  for (const file of changedFiles) {
    const res = await lintSourceAtRepoPath(file.repoPath, file.headContent);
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
  try {
    const cases: EvalCaseResult[] = [];
    for (const scenario of scenarios) {
      cases.push(await evaluateScenario(scenario));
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

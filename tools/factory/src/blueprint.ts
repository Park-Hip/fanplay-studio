import { assertSlug, UsageError } from "./workspace.ts";

/** One headless agent call and the machine-readable tail of its JSON output. */
export interface AgentCallResult {
  exitCode: number;
  subtype?: string;
  usage?: unknown;
  durationMs?: number;
  sessionId?: string;
}

export interface VerifyOutcome {
  passed: boolean;
  summary: string;
}

export interface OpenPrRequest {
  slug: string;
  issue: number;
  branch: string;
  base: string;
  sha: string;
  summary: string;
}

export interface OpenPrOutcome {
  url: string;
  number: number;
}

/** Every side effect of the blueprint machine, injectable so tests can fake all of it. */
export interface BlueprintExecutor {
  runAgent(request: {
    prompt: string;
    maxTurns: number;
    timeoutMs: number;
  }): Promise<AgentCallResult>;
  changedPaths(): Promise<string[]>;
  restorePaths(paths: string[]): Promise<void>;
  commit(paths: string[], message: string): Promise<string>;
  verify(slug: string): Promise<VerifyOutcome>;
  verifyQuick(slug: string): Promise<VerifyOutcome>;
  assertVerified(slug: string): Promise<void>;
  push(branch: string): Promise<void>;
  openPr(request: OpenPrRequest): Promise<OpenPrOutcome>;
}

export type BlueprintPhase = "full" | "build" | "verify" | "open-pr";

export interface BlueprintInput {
  slug: string;
  issue: number;
  prompt: string;
  summary: string;
  sha?: string;
  phase?: BlueprintPhase;
  maxTurns?: number;
  agentTimeoutMs?: number;
  maxAgentCalls?: number;
}

export interface BlueprintResult {
  status: "passed" | "failed";
  stage: string;
  reason?: string;
  slug: string;
  issue: number;
  branch: string;
  base: string;
  sha?: string;
  prUrl?: string;
  prNumber?: number;
  agentCalls: number;
  verifyAttempts: number;
  usages: unknown[];
  totalDurationMs: number;
  violations: string[];
  changedPaths: string[];
}

const DEFAULT_MAX_TURNS = 100;
const DEFAULT_AGENT_TIMEOUT_MS = 90 * 60 * 1000;
const DEFAULT_MAX_AGENT_CALLS = 2;

function protectedPaths(slug: string): string[] {
  return [
    `games/${slug}/e2e/contract.spec.ts`,
    `games/${slug}/e2e/playthrough.spec.ts`,
    `games/${slug}/playwright.config.ts`,
    `games/${slug}/readiness.allow.json`,
  ];
}

function normalizePaths(raw: readonly string[], slug: string): string[] {
  const paths = raw
    .map((path) => path.trim().replaceAll("\\", "/").replace(/^\.\//, ""))
    .filter((path) => path.length > 0)
    .filter((path) => !path.startsWith(`games/${slug}/.factory/`))
    .filter((path) => !path.startsWith(`games/${slug}/test-results/`));
  return [...new Set(paths)].sort();
}

const SUMMARY_KEEP = /fail|error|expect|timeout|✗|×|FAIL|ERROR/i;

/** Keep only the failure-bearing lines of a verifier summary, capped for the fix prompt. */
export function compressVerifySummary(summary: string): string {
  const lines = summary.split(/\r?\n/);
  const kept = lines.filter((line) => SUMMARY_KEEP.test(line));
  const picked = kept.length > 0 ? kept : lines.slice(0, 10);
  return picked.slice(0, 60).join("\n").slice(0, 4000);
}

function buildFixPrompt(input: BlueprintInput, verifySummary: string): string {
  return [
    `Fix the failing verification for issue #${input.issue} (${input.slug}).`,
    `Original issue:\n${input.prompt}`,
    `Verifier summary:\n${compressVerifySummary(verifySummary)}`,
    `Change only files under games/${input.slug}/. Do not modify e2e/contract.spec.ts, e2e/playthrough.spec.ts, playwright.config.ts or readiness.allow.json.`,
  ].join("\n\n");
}

function agentSucceeded(result: AgentCallResult): boolean {
  return result.exitCode === 0 && result.subtype !== "max_turns" && result.subtype !== "error";
}

/**
 * Runs the minimal blueprint for one issue: agent edits, deterministic capture/commit,
 * verify on the committed tree, one narrow fix round on failure, then push and PR.
 * Every failure returns a result instead of throwing so callers can record metrics;
 * only invalid input (bad slug/issue) throws UsageError.
 */
export async function runBlueprint(
  executor: BlueprintExecutor,
  input: BlueprintInput,
): Promise<BlueprintResult> {
  assertSlug(input.slug);
  if (!Number.isInteger(input.issue) || input.issue <= 0) {
    throw new UsageError(`issue must be a positive integer, got ${input.issue}`);
  }
  const phase: BlueprintPhase = input.phase ?? "full";
  if (phase === "full" || phase === "build") {
    if (input.prompt.trim().length === 0) throw new UsageError("prompt must not be empty");
    if (input.summary.trim().length === 0) throw new UsageError("summary must not be empty");
  }

  const slug = input.slug;
  const branch = `issue/${input.issue}-${slug}`;
  const base = `game/${slug}`;
  const maxTurns = input.maxTurns ?? DEFAULT_MAX_TURNS;
  const agentTimeoutMs = input.agentTimeoutMs ?? DEFAULT_AGENT_TIMEOUT_MS;
  const maxAgentCalls = input.maxAgentCalls ?? DEFAULT_MAX_AGENT_CALLS;
  const protectedSet = new Set(protectedPaths(slug));

  const result: BlueprintResult = {
    status: "failed",
    stage: "agent",
    slug,
    issue: input.issue,
    branch,
    base,
    agentCalls: 0,
    verifyAttempts: 0,
    usages: [],
    totalDurationMs: 0,
    violations: [],
    changedPaths: [],
  };
  const fail = (stage: string, reason: string): BlueprintResult => {
    result.stage = stage;
    result.reason = reason;
    return result;
  };

  if (phase === "verify") {
    result.verifyAttempts += 1;
    let outcome: VerifyOutcome;
    try {
      outcome = await executor.verify(slug);
    } catch (error) {
      return fail("verify", error instanceof Error ? error.message : String(error));
    }
    if (!outcome.passed) return fail("verify", "verification failed");
    try {
      await executor.assertVerified(slug);
    } catch (error) {
      return fail(
        "assert-verified",
        error instanceof Error ? error.message : "verified build gate rejected",
      );
    }
    result.status = "passed";
    result.stage = "done";
    if (input.sha) result.sha = input.sha;
    return result;
  }

  if (phase === "open-pr") {
    try {
      await executor.assertVerified(slug);
      const pr = await executor.openPr({
        slug,
        issue: input.issue,
        branch,
        base,
        sha: input.sha ?? "",
        summary: input.summary.trim(),
      });
      result.prUrl = pr.url;
      result.prNumber = pr.number;
    } catch (error) {
      return fail("open-pr", error instanceof Error ? error.message : String(error));
    }
    result.status = "passed";
    result.stage = "done";
    if (input.sha) result.sha = input.sha;
    return result;
  }

  let prompt = input.prompt;
  for (let call = 0; call < maxAgentCalls; call++) {
    let agent: AgentCallResult;
    try {
      agent = await executor.runAgent({ prompt, maxTurns, timeoutMs: agentTimeoutMs });
    } catch (error) {
      return fail("agent", error instanceof Error ? error.message : String(error));
    }
    result.agentCalls += 1;
    if (agent.usage !== undefined) result.usages.push(agent.usage);
    result.totalDurationMs += agent.durationMs ?? 0;

    let paths: string[];
    try {
      paths = normalizePaths(await executor.changedPaths(), slug);
    } catch (error) {
      return fail("capture", error instanceof Error ? error.message : String(error));
    }
    result.changedPaths = paths;

    if (!agentSucceeded(agent)) {
      return fail(
        "agent",
        `agent call failed (exit ${agent.exitCode}${agent.subtype ? `, subtype ${agent.subtype}` : ""})`,
      );
    }

    const protectedHits = paths.filter((path) => protectedSet.has(path));
    if (protectedHits.length > 0) {
      result.violations.push(...protectedHits);
      try {
        await executor.restorePaths(protectedHits);
      } catch {
        // The run is already failed; the violation record matters more than the restore.
      }
      return fail("capture", `agent modified protected paths: ${protectedHits.join(", ")}`);
    }
    const outside = paths.filter((path) => !path.startsWith(`games/${slug}/`));
    if (outside.length > 0) {
      result.violations.push(...outside);
      return fail("capture", `agent changed paths outside games/${slug}/: ${outside.join(", ")}`);
    }
    if (paths.length === 0) return fail("capture", "agent produced no changes");

    let sha: string;
    try {
      sha = await executor.commit(paths, `[${slug}] #${input.issue}: ${input.summary.trim()}`);
    } catch (error) {
      return fail("commit", error instanceof Error ? error.message : String(error));
    }
    result.sha = sha;

    if (phase === "build") {
      try {
        await executor.push(branch);
      } catch (error) {
        return fail("push", error instanceof Error ? error.message : String(error));
      }
    }

    result.verifyAttempts += 1;
    let outcome: VerifyOutcome;
    try {
      outcome = phase === "build" ? await executor.verifyQuick(slug) : await executor.verify(slug);
    } catch (error) {
      return fail("verify", error instanceof Error ? error.message : String(error));
    }
    if (!outcome.passed) {
      if (call + 1 >= maxAgentCalls)
        return fail("verify", "verification failed after last agent call");
      prompt = buildFixPrompt(input, outcome.summary);
      continue;
    }

    if (phase === "build") {
      result.status = "passed";
      result.stage = "build-done";
      return result;
    }

    try {
      await executor.assertVerified(slug);
    } catch (error) {
      return fail(
        "assert-verified",
        error instanceof Error ? error.message : "verified build gate rejected the commit",
      );
    }

    try {
      await executor.push(branch);
      const pr = await executor.openPr({
        slug,
        issue: input.issue,
        branch,
        base,
        sha,
        summary: input.summary.trim(),
      });
      result.prUrl = pr.url;
      result.prNumber = pr.number;
    } catch (error) {
      return fail("open-pr", error instanceof Error ? error.message : String(error));
    }

    result.status = "passed";
    result.stage = "done";
    return result;
  }
  return fail("agent", "agent call budget exhausted");
}

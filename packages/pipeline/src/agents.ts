import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AgentLimits, AgentName } from "./config.ts";
import { exec } from "./exec.ts";
import { enforceOwnership, takeSnapshot, type OwnershipResult, type Writer } from "./ownership.ts";
import { ROOT } from "./paths.ts";
import { agentEnv, invocation, summarize } from "./runtimes.ts";

/** Dispatch fields in GCA's `KEY: value` form; multi-line values follow their key. */
export function dispatchPrompt(fields: Readonly<Record<string, string>>): string {
  const lines = Object.entries(fields).map(([key, value]) =>
    value.includes("\n") ? `${key}:\n${value}` : `${key}: ${value}`,
  );
  return `${lines.join("\n")}\n\nFollow your agent instructions. Write your return JSON to RETURN_PATH before you stop.\n`;
}

export interface AgentCall {
  name: AgentName;
  writer: Writer;
  gameDir: string;
  fields: Record<string, string>;
  returnPath: string;
  logPath: string;
  limits: AgentLimits;
}

export interface AgentRun {
  name: AgentName;
  /** The parsed JSON the agent wrote to RETURN_PATH, if any. */
  returned: unknown;
  /** Why the call itself failed (exit code, timeout, no return file), when it did. */
  problem: string | undefined;
  durationMs: number;
  costUsd: number | undefined;
  ownership: OwnershipResult;
}

/**
 * Runs one agent headless on its configured runtime (see `runtimes.ts`), whose permissions bound
 * what it may touch, then enforces single-writer ownership on what it changed.
 */
export async function runAgent(call: AgentCall): Promise<AgentRun> {
  const snapshot = await takeSnapshot(call.gameDir);
  await rm(call.returnPath, { force: true });
  await mkdir(path.dirname(call.returnPath), { recursive: true });
  await mkdir(path.dirname(call.logPath), { recursive: true });

  const { runtime } = call.limits;
  const command = invocation(runtime, call.name, call.limits);
  const result = await exec(command.command, command.args, {
    cwd: ROOT,
    env: agentEnv(runtime),
    input: dispatchPrompt({ ...call.fields, RETURN_PATH: call.returnPath }),
    timeoutMs: call.limits.timeoutMinutes * 60_000,
    shell: command.shell,
  });
  await writeFile(call.logPath, `${result.stdout}\n--- stderr ---\n${result.stderr}`);
  const ownership = await enforceOwnership(call.writer, snapshot);

  const run = summarize(runtime, result.stdout);
  let returned: unknown;
  if (existsSync(call.returnPath)) {
    try {
      returned = JSON.parse(await readFile(call.returnPath, "utf8"));
    } catch {
      returned = undefined;
    }
  }
  let problem: string | undefined;
  if (result.timedOut)
    problem = `${call.name} timed out after ${String(call.limits.timeoutMinutes)} minutes`;
  else if (result.code !== 0 || run.errors.length > 0) {
    const detail = run.errors.at(-1) ?? result.stderr.trim().split(/\r?\n/).slice(-3).join(" ");
    problem = `${call.name} exited ${String(result.code)}: ${detail || "no error message"}`;
  }
  if (problem === undefined && returned === undefined)
    problem = `${call.name} wrote no valid JSON to RETURN_PATH after ${String(run.steps)} steps`;
  return {
    name: call.name,
    returned,
    problem,
    durationMs: result.durationMs,
    costUsd: run.costUsd,
    ownership,
  };
}

/** The return every producer agent writes: GCA's done/blocked contract plus routed issues. */
interface ProducerReturn {
  status: "done" | "blocked";
  summary: string;
  issues: { owner: "design" | "implement"; message: string }[];
}

export function parseProducerReturn(raw: unknown): ProducerReturn | string {
  if (typeof raw !== "object" || raw === null) return "return is not a JSON object";
  const value = raw as Record<string, unknown>;
  if (value.status !== "done" && value.status !== "blocked")
    return 'status must be "done" or "blocked"';
  if (typeof value.summary !== "string" || value.summary.trim() === "")
    return "summary must be a non-empty string";
  const issues: ProducerReturn["issues"] = [];
  for (const entry of Array.isArray(value.issues) ? value.issues : []) {
    const item = entry as Record<string, unknown>;
    if (
      (item.owner === "design" || item.owner === "implement") &&
      typeof item.message === "string"
    ) {
      issues.push({ owner: item.owner, message: item.message });
    }
  }
  return { status: value.status, summary: value.summary, issues };
}

import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AgentLimits, AgentName } from "./config.ts";
import { exec } from "./exec.ts";
import { enforceOwnership, takeSnapshot, type OwnershipResult, type Writer } from "./ownership.ts";
import { ROOT } from "./paths.ts";
import { agentEnv, invocation, summarize } from "./runtimes.ts";
import type { Issue, Owner } from "./issues.ts";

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

  returned: unknown;

  problem: string | undefined;
  durationMs: number;
  costUsd: number | undefined;
  ownership: OwnershipResult;
}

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

interface ProducerReturn {
  status: "done" | "blocked";
  summary: string;
  issues: Omit<Issue, "source">[];
}

export function parseProducerReturn(raw: unknown): ProducerReturn | string {
  if (typeof raw !== "object" || raw === null) return "return is not a JSON object";
  const value = raw as Record<string, unknown>;
  if (value.status !== "done" && value.status !== "blocked")
    return 'status must be "done" or "blocked"';
  if (typeof value.summary !== "string" || value.summary.trim() === "")
    return "summary must be a non-empty string";
  if (value.issues !== undefined && !Array.isArray(value.issues)) return "issues must be an array";
  const issues: ProducerReturn["issues"] = [];
  const owners: readonly Owner[] = ["design", "assets", "implement", "infra"];
  const strings = (input: unknown): string[] =>
    Array.isArray(input)
      ? input.filter(
          (entry): entry is string => typeof entry === "string" && entry.trim().length > 0,
        )
      : [];
  for (const [index, entry] of (Array.isArray(value.issues) ? value.issues : []).entries()) {
    if (typeof entry !== "object" || entry === null || Array.isArray(entry))
      return `issues[${String(index)}] must be an object`;
    const item = entry as Record<string, unknown>;
    const owner = owners.find((candidate) => candidate === item.owner);
    if (!owner) return `issues[${String(index)}].owner must be design, assets, implement or infra`;
    if (typeof item.message !== "string" || item.message.trim().length === 0)
      return `issues[${String(index)}].message must be a non-empty string`;
    const evidence = strings(item.evidence);
    const assetIds = strings(item.assetIds);
    issues.push({
      owner,
      message: item.message,
      ...(evidence.length ? { evidence } : {}),
      ...(assetIds.length ? { assetIds } : {}),
    });
  }
  return { status: value.status, summary: value.summary, issues };
}

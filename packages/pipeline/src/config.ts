import { readFileSync } from "node:fs";
import { CONFIG_PATH } from "./paths.ts";

export type AgentName = "design-agent" | "implement-agent" | "critic-agent";

export type AgentRuntime = "opencode" | "claude";

export interface AgentLimits {
  runtime: AgentRuntime;
  /** `provider/model` for OpenCode, a Claude model id for Claude Code. */
  model: string;
  timeoutMinutes: number;
  /** Claude Code only; an OpenCode agent's step cap is `steps` in its definition. */
  maxTurns: number | undefined;
}

export interface PipelineConfig {
  agents: Record<AgentName, AgentLimits>;
  pipeline: {
    /** Fix -> re-verify cycles after the first verify. */
    maxRepairRounds: number;
    /** Extra design attempts when the design gate rejects the spec. */
    designRetries: number;
    verifyTimeoutMinutes: number;
  };
  spec: { minLevels: number; minObjectives: number };
  critic: {
    /** Every score (1-5) must reach this for the critic gate to pass. */
    minScore: number;
  };
}

function positive(value: unknown, at: string): number {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0) {
    throw new Error(`fanplay.config.json: ${at} must be a non-negative integer`);
  }
  return value;
}

function record(value: unknown, at: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new Error(`fanplay.config.json: ${at} must be an object`);
  }
  return value as Record<string, unknown>;
}

export function parseConfig(raw: unknown): PipelineConfig {
  const root = record(raw, "root");
  const agents = record(root.agents, "agents");
  const limits = (name: AgentName): AgentLimits => {
    const entry = record(agents[name], `agents.${name}`);
    const at = `fanplay.config.json: agents.${name}`;
    const runtime = entry.runtime;
    if (runtime !== "opencode" && runtime !== "claude") {
      throw new Error(`${at}.runtime must be "opencode" or "claude"`);
    }
    const model = typeof entry.model === "string" ? entry.model : "";
    if (runtime === "opencode" && !/^[^/\s]+\/\S+$/.test(model)) {
      throw new Error(`${at}.model must be "provider/model" for OpenCode`);
    }
    if (runtime === "claude" && !/^claude-[\w.-]+$/.test(model)) {
      throw new Error(`${at}.model must be a Claude model id such as claude-sonnet-5-5`);
    }
    if (runtime === "opencode" && entry.maxTurns !== undefined) {
      throw new Error(`${at}.maxTurns is for Claude Code; set steps in the OpenCode agent file`);
    }
    return {
      runtime,
      model,
      timeoutMinutes: positive(entry.timeoutMinutes, `agents.${name}.timeoutMinutes`),
      maxTurns:
        runtime === "claude" ? positive(entry.maxTurns, `agents.${name}.maxTurns`) : undefined,
    };
  };
  const pipeline = record(root.pipeline, "pipeline");
  const spec = record(root.spec, "spec");
  const critic = record(root.critic, "critic");
  return {
    agents: {
      "design-agent": limits("design-agent"),
      "implement-agent": limits("implement-agent"),
      "critic-agent": limits("critic-agent"),
    },
    pipeline: {
      maxRepairRounds: positive(pipeline.maxRepairRounds, "pipeline.maxRepairRounds"),
      designRetries: positive(pipeline.designRetries, "pipeline.designRetries"),
      verifyTimeoutMinutes: positive(
        pipeline.verifyTimeoutMinutes,
        "pipeline.verifyTimeoutMinutes",
      ),
    },
    spec: {
      minLevels: positive(spec.minLevels, "spec.minLevels"),
      minObjectives: positive(spec.minObjectives, "spec.minObjectives"),
    },
    critic: { minScore: positive(critic.minScore, "critic.minScore") },
  };
}

export function loadConfig(file = CONFIG_PATH): PipelineConfig {
  return parseConfig(JSON.parse(readFileSync(file, "utf8")));
}

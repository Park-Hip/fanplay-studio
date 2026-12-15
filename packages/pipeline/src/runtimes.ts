import path from "node:path";
import type { AgentLimits, AgentName, AgentRuntime } from "./config.ts";
import { ROOT } from "./paths.ts";

/**
 * Two agent runtimes, chosen per agent in `fanplay.config.json`:
 * - `opencode`: `opencode run --agent <name>`, definition and permissions in
 *   `.opencode/agents/<name>.md`;
 * - `claude`: `claude -p --agent <name>` on the Claude subscription, definition in
 *   `.claude/agents/<name>.md`, path permissions in `CLAUDE_PERMISSIONS` below.
 */
export const DEFINITION_DIRS: Record<AgentRuntime, string> = {
  opencode: path.join(ROOT, ".opencode", "agents"),
  claude: path.join(ROOT, ".claude", "agents"),
};

/**
 * Claude Code permission rules for agents that run on the `claude` runtime, relative to the repo
 * root. Anything not allowed is refused in `-p` mode; deny rules win over allow rules.
 */
export const CLAUDE_PERMISSIONS: Partial<Record<AgentName, { allow: string[]; deny: string[] }>> = {
  "critic-agent": {
    allow: ["Read", "Glob", "Edit(./games/*/.playtest/returns/**)"],
    deny: ["Read(./games/*/src/**)", "Read(./games/*/e2e/**)"],
  },
};

const BASE_ENV_KEYS = [
  "PATH",
  "Path",
  "HOME",
  "USERPROFILE",
  "SystemRoot",
  "SYSTEMROOT",
  "TEMP",
  "TMP",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "TERM",
  "ComSpec",
  "PATHEXT",
  "APPDATA",
  "LOCALAPPDATA",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
  "XDG_CACHE_HOME",
  "XDG_STATE_HOME",
  "PNPM_HOME",
  "PLAYWRIGHT_BROWSERS_PATH",
];

/** Each runtime gets only its own model credential. */
const CREDENTIAL_KEYS: Record<AgentRuntime, string[]> = {
  opencode: ["OPENROUTER_API_KEY", "OPENCODE_API_KEY"],
  claude: ["CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_API_KEY"],
};

/** The environment an agent sees: the basics and its model credential, never a GitHub token. */
export function agentEnv(
  runtime: AgentRuntime,
  env: NodeJS.ProcessEnv = process.env,
): NodeJS.ProcessEnv {
  const clean: NodeJS.ProcessEnv = {};
  for (const key of [...BASE_ENV_KEYS, ...CREDENTIAL_KEYS[runtime]]) {
    const value = env[key];
    if (value !== undefined) clean[key] = value;
  }
  return clean;
}

interface Invocation {
  command: string;
  args: string[];
  /** `claude` is a real executable; `opencode` is a `.cmd` shim on Windows. */
  shell: boolean | undefined;
}

/** The command that runs `agent` (or, without one, a bare model call) headless; input on stdin. */
export function invocation(
  runtime: AgentRuntime,
  agent: AgentName | undefined,
  limits: Pick<AgentLimits, "model" | "maxTurns">,
): Invocation {
  if (runtime === "opencode") {
    return {
      command: "opencode",
      // Standalone: no background service, so the agent sees only `agentEnv()`.
      args: [
        "run",
        "--standalone",
        ...(agent ? ["--agent", agent] : []),
        "--model",
        limits.model,
        "--format",
        "json",
        "--auto",
      ],
      shell: undefined,
    };
  }
  const rules = agent ? CLAUDE_PERMISSIONS[agent] : undefined;
  if (agent && !rules) throw new Error(`${agent} has no Claude permission rules`);
  return {
    command: "claude",
    args: [
      "-p",
      ...(agent ? ["--agent", agent] : []),
      "--model",
      limits.model,
      "--output-format",
      "json",
      "--max-turns",
      String(limits.maxTurns ?? 1),
      // Project settings and agents only: no personal hooks, plugins or MCP servers.
      "--setting-sources",
      "project",
      "--strict-mcp-config",
      ...(rules && rules.allow.length > 0 ? ["--allowedTools", ...rules.allow] : []),
      ...(rules && rules.deny.length > 0 ? ["--disallowedTools", ...rules.deny] : []),
    ],
    shell: false,
  };
}

/** What a run reported, whatever the runtime. */
interface RunSummary {
  /** Model steps (OpenCode) or turns (Claude Code). */
  steps: number;
  /** The model's last text reply. */
  text: string;
  costUsd: number;
  /** Provider refusals, usage limits, unknown models. */
  errors: string[];
}

function jsonLines(stdout: string): Record<string, unknown>[] {
  const events: Record<string, unknown>[] = [];
  for (const line of stdout.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("{")) continue;
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (typeof parsed === "object" && parsed !== null)
        events.push(parsed as Record<string, unknown>);
    } catch {
      // Not JSON.
    }
  }
  return events;
}

/** `opencode run --format json`: one event per line; the last step can lack a `step_finish`. */
function summarizeOpencode(events: Record<string, unknown>[]): RunSummary {
  const summary: RunSummary = { steps: 0, text: "", costUsd: 0, errors: [] };
  for (const event of events) {
    const part = event.part as { text?: unknown; cost?: unknown } | undefined;
    if (event.type === "step_start") summary.steps += 1;
    else if (event.type === "text" && typeof part?.text === "string") summary.text = part.text;
    else if (event.type === "step_finish" && typeof part?.cost === "number")
      summary.costUsd += part.cost;
    else if (event.type === "error") {
      const error = event.error as { type?: unknown; message?: unknown } | undefined;
      const message = typeof error?.message === "string" ? error.message : JSON.stringify(error);
      summary.errors.push(typeof error?.type === "string" ? `${error.type}: ${message}` : message);
    }
  }
  return summary;
}

/** `claude -p --output-format json`: one `result` object; a usage limit still says `success`. */
function summarizeClaude(events: Record<string, unknown>[]): RunSummary {
  const result = events.findLast((event) => event.type === "result");
  const text = typeof result?.result === "string" ? result.result : "";
  const summary: RunSummary = {
    steps: typeof result?.num_turns === "number" ? result.num_turns : 0,
    text,
    costUsd: typeof result?.total_cost_usd === "number" ? result.total_cost_usd : 0,
    errors: [],
  };
  if (result?.is_error === true) {
    const kind = [result.api_error, result.subtype].find((value) => typeof value === "string");
    summary.errors.push(`${kind ?? "error"}: ${text || "no message"}`);
  }
  return summary;
}

export function summarize(runtime: AgentRuntime, stdout: string): RunSummary {
  const events = jsonLines(stdout);
  return runtime === "opencode" ? summarizeOpencode(events) : summarizeClaude(events);
}

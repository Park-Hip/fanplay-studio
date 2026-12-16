import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { dispatchPrompt } from "./agents.ts";
import { loadConfig, parseConfig } from "./config.ts";
import { CONFIG_PATH } from "./paths.ts";
import {
  agentEnv,
  CLAUDE_PERMISSIONS,
  DEFINITION_DIRS,
  invocation,
  summarize,
} from "./runtimes.ts";

describe("summarize", () => {
  it("reads OpenCode events: steps, last text, cost and errors", () => {
    const stdout = [
      '{"type":"step_start","part":{}}',
      '{"type":"step_finish","part":{"cost":0.25}}',
      "not json",
      '{"type":"step_start","part":{}}',
      '{"type":"text","part":{"text":"done"}}',
      '{"type":"error","error":{"type":"provider.rate-limit","message":"Rate limit exceeded"}}',
      "",
    ].join("\n");
    expect(summarize("opencode", stdout)).toEqual({
      steps: 2,
      text: "done",
      costUsd: 0.25,
      errors: ["provider.rate-limit: Rate limit exceeded"],
    });
  });

  it("reads the Claude Code result, including a usage limit reported as success", () => {
    const limit = JSON.stringify({
      type: "result",
      subtype: "success",
      is_error: true,
      num_turns: 45,
      total_cost_usd: 1.5,
      api_error: "usage_limit_reached",
      result: "You've hit your 5-hour limit",
    });
    expect(summarize("claude", limit)).toEqual({
      steps: 45,
      text: "You've hit your 5-hour limit",
      costUsd: 1.5,
      errors: ["usage_limit_reached: You've hit your 5-hour limit"],
    });
    const ok = JSON.stringify({ type: "result", is_error: false, num_turns: 3, result: "ok" });
    expect(summarize("claude", ok).errors).toEqual([]);
  });
});

describe("invocation", () => {
  it("runs OpenCode standalone so the agent sees only the clean environment", () => {
    expect(invocation("opencode", "design-agent", { model: "p/m", maxTurns: undefined })).toEqual({
      command: "opencode",
      args: [
        "run",
        "--standalone",
        "--agent",
        "design-agent",
        "--model",
        "p/m",
        "--format",
        "json",
        "--auto",
      ],
      shell: undefined,
    });
  });

  it("runs Claude Code with the agent's turn cap and path rules", () => {
    const { args, shell } = invocation("claude", "critic-agent", {
      model: "claude-sonnet-5-5",
      maxTurns: 60,
    });
    expect(shell).toBe(false);
    expect(args.slice(0, 9)).toEqual([
      "-p",
      "--agent",
      "critic-agent",
      "--model",
      "claude-sonnet-5-5",
      "--output-format",
      "json",
      "--max-turns",
      "60",
    ]);
    expect(args).toContain("Read(./games/*/src/**)");
    expect(() =>
      invocation("claude", "implement-agent", { model: "claude-sonnet-5-5", maxTurns: 1 }),
    ).toThrow(/no Claude permission rules/);
  });
});

describe("agentEnv", () => {
  it("gives each runtime only its own credential and never a GitHub token", () => {
    const env = {
      PATH: "/bin",
      OPENROUTER_API_KEY: "k",
      CLAUDE_CODE_OAUTH_TOKEN: "c",
      GH_TOKEN: "t",
      GITHUB_TOKEN: "t",
      CLOUDFLARE_ACCOUNT_ID: "account",
      CLOUDFLARE_API_TOKEN: "cloudflare-token",
    };
    expect(agentEnv("opencode", env)).toEqual({ PATH: "/bin", OPENROUTER_API_KEY: "k" });
    expect(agentEnv("claude", env)).toEqual({ PATH: "/bin", CLAUDE_CODE_OAUTH_TOKEN: "c" });
  });
});

describe("dispatchPrompt", () => {
  it("writes KEY: value lines, multi-line values below their key", () => {
    expect(dispatchPrompt({ MODE: "create", ISSUES: "[\n]" })).toMatch(
      /^MODE: create\nISSUES:\n\[\n\]\n/,
    );
  });
});

describe("agent definitions", () => {
  it("exist for every configured agent on its runtime, with permissions that deny by default", () => {
    for (const [name, limits] of Object.entries(loadConfig().agents)) {
      const file = path.join(DEFINITION_DIRS[limits.runtime], `${name}.md`);
      const frontmatter = /^---\n([\s\S]*?)\n---\n/.exec(readFileSync(file, "utf8"))?.[1] ?? "";
      expect(frontmatter, name).not.toMatch(/^model:/m);
      if (limits.runtime === "opencode") {
        expect(frontmatter, name).toMatch(/^steps: \d+$/m);
        const rules = frontmatter.split("\n").filter((line) => line.startsWith("  - {"));
        expect(rules[0], name).toBe('  - { action: "*", resource: "*", effect: deny }');
        expect(frontmatter, name).toContain(
          '  - { action: edit, resource: "*games/*/public/generated/*", effect: deny }',
        );
        if (name === "design-agent") {
          expect(frontmatter, name).toContain(
            '  - { action: edit, resource: "*games/*/art/*", effect: deny }',
          );
        }
      } else {
        expect(frontmatter, name).toMatch(new RegExp(`^name: ${name}$`, "m"));
        expect(CLAUDE_PERMISSIONS[name as keyof typeof CLAUDE_PERMISSIONS], name).toBeDefined();
      }
    }
  });
});

describe("parseConfig agents", () => {
  const raw = (): { agents: Record<string, Record<string, unknown>> } =>
    JSON.parse(readFileSync(CONFIG_PATH, "utf8")) as {
      agents: Record<string, Record<string, unknown>>;
    };

  it("checks the model against the runtime and keeps turn caps where they apply", () => {
    const noProvider = raw();
    noProvider.agents["design-agent"] = { runtime: "opencode", model: "muse", timeoutMinutes: 1 };
    expect(() => parseConfig(noProvider)).toThrow(/provider\/model/);

    const notClaude = raw();
    notClaude.agents["critic-agent"] = {
      runtime: "claude",
      model: "openrouter/x",
      timeoutMinutes: 1,
      maxTurns: 1,
    };
    expect(() => parseConfig(notClaude)).toThrow(/Claude model id/);

    const stray = raw();
    stray.agents["design-agent"] = {
      runtime: "opencode",
      model: "p/m",
      timeoutMinutes: 1,
      maxTurns: 5,
    };
    expect(() => parseConfig(stray)).toThrow(/steps in the OpenCode agent file/);
  });
});

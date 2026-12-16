import { describe, expect, it } from "vitest";
import { exec } from "./exec.ts";
import { authoredTestEnv } from "./verify.ts";

const SECRET = "synthetic-secret-value-not-for-logs";

describe("authoredTestEnv", () => {
  it("keeps model, GitHub and cloud credentials out of the authored test process", () => {
    const env = authoredTestEnv({
      PATH: "C:\\tools",
      TEMP: "C:\\temp",
      PNPM_HOME: "C:\\pnpm",
      PLAYWRIGHT_BROWSERS_PATH: "C:\\browsers",
      FANPLAY_E2E_JSON: "C:\\run\\playwright.json",
      OPENROUTER_API_KEY: SECRET,
      OPENCODE_API_KEY: SECRET,
      CLAUDE_CODE_OAUTH_TOKEN: SECRET,
      ANTHROPIC_API_KEY: SECRET,
      GITHUB_TOKEN: SECRET,
      GH_TOKEN: SECRET,
      CLOUDFLARE_API_TOKEN: SECRET,
      AWS_SECRET_ACCESS_KEY: SECRET,
      CUSTOM_API_TOKEN: SECRET,
      NODE_OPTIONS: SECRET,
      FANPLAY_API_TOKEN: SECRET,
    });

    for (const key of [
      "OPENROUTER_API_KEY",
      "OPENCODE_API_KEY",
      "CLAUDE_CODE_OAUTH_TOKEN",
      "ANTHROPIC_API_KEY",
      "GITHUB_TOKEN",
      "GH_TOKEN",
      "CLOUDFLARE_API_TOKEN",
      "AWS_SECRET_ACCESS_KEY",
      "CUSTOM_API_TOKEN",
      "NODE_OPTIONS",
      "FANPLAY_API_TOKEN",
    ]) {
      expect(env[key]).toBeUndefined();
    }
    expect(JSON.stringify(env)).not.toContain(SECRET);
  });

  it("keeps only the OS, pnpm, Playwright and declared Fanplay test variables", () => {
    const env = authoredTestEnv(
      {
        PATH: "C:\\tools",
        Path: "C:\\tools",
        TEMP: "C:\\temp",
        HOME: "C:\\home",
        PNPM_HOME: "C:\\pnpm",
        PLAYWRIGHT_BROWSERS_PATH: "C:\\browsers",
        FANPLAY_CUSTOM_PATH: "C:\\run\\custom",
        FANPLAY_MONKEY_SEED: "7",
        UNRELATED_TOOL_FLAG: "1",
      },
      { CI: "1", FANPLAY_E2E_PORT: "4999", FANPLAY_E2E_JSON: "C:\\run\\playwright.json" },
    );

    expect(env).toMatchObject({
      PATH: "C:\\tools",
      TEMP: "C:\\temp",
      PNPM_HOME: "C:\\pnpm",
      PLAYWRIGHT_BROWSERS_PATH: "C:\\browsers",
      FANPLAY_MONKEY_SEED: "7",
      CI: "1",
      FANPLAY_E2E_PORT: "4999",
      FANPLAY_E2E_JSON: "C:\\run\\playwright.json",
    });
    expect(env.UNRELATED_TOOL_FLAG).toBeUndefined();
    expect(env.FANPLAY_CUSTOM_PATH).toBeUndefined();
  });

  it("runs an authored subprocess without credentials from the parent or overrides", async () => {
    const env = authoredTestEnv(
      { ...process.env, GH_TOKEN: SECRET, CLOUDFLARE_API_TOKEN: SECRET, FANPLAY_API_TOKEN: SECRET },
      { OPENROUTER_API_KEY: SECRET, FANPLAY_PRIVATE_TOKEN: SECRET },
    );
    const result = await exec(
      process.execPath,
      [
        "-e",
        "process.stdout.write(JSON.stringify(Object.keys(process.env).filter(key => /TOKEN|API_KEY|OAUTH/.test(key))))",
      ],
      { cwd: process.cwd(), env, shell: false },
    );
    expect(result.code).toBe(0);
    expect(JSON.parse(result.stdout)).toEqual([]);
    expect(result.stdout).not.toContain(SECRET);
  });

  it("lets an explicit undefined override remove a variable", () => {
    const env = authoredTestEnv({ PATH: "C:\\tools", TEMP: "C:\\temp" }, { TEMP: undefined });
    expect(env.PATH).toBe("C:\\tools");
    expect(env.TEMP).toBeUndefined();
  });
});

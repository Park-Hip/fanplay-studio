import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  callModel,
  ModelTimeoutError,
  SecretLeakError,
  type ModelCallInput,
  type RunCodex,
} from "./model-call.ts";
import { MODELS } from "./pipeline-contract.ts";

const RM_OPTS = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 } as const;
const ALLOWED_ENV_KEYS = ["PATH", "HOME", "CODEX_HOME", "LANG"];

interface Answer {
  answer: number;
}

interface Captured {
  args: string[];
  stdin: string;
  env: Record<string, string>;
  timeoutMs: number;
  tempDir: string;
  answerPath: string;
}

function validateAnswer(value: unknown): Answer {
  if (
    typeof value === "object" &&
    value !== null &&
    "answer" in value &&
    typeof value.answer === "number"
  ) {
    return { answer: value.answer };
  }
  throw new Error("shape bad: expected { answer: number }");
}

function input(overrides: Partial<ModelCallInput<Answer>> = {}): ModelCallInput<Answer> {
  return {
    model: MODELS.planner,
    prompt: "invented prompt text",
    schema: {
      type: "object",
      properties: { answer: { type: "number" } },
      required: ["answer"],
      additionalProperties: false,
    },
    validate: validateAnswer,
    timeoutMinutes: 20,
    secretsToGuard: [],
    ...overrides,
  };
}

let fakeCodexHome: string;
const extraDirs: string[] = [];

beforeEach(async () => {
  fakeCodexHome = await mkdtemp(path.join(tmpdir(), "fanplay-codex-home-"));
  vi.stubEnv("CODEX_HOME", fakeCodexHome);
});

afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await rm(fakeCodexHome, RM_OPTS);
  for (const dir of extraDirs.splice(0)) await rm(dir, RM_OPTS);
});

function fakeRunner(
  write: (captured: Captured) => Promise<void>,
  result: { code: number; stderr: string } = { code: 0, stderr: "" },
): { run: RunCodex; seen: Partial<Captured> } {
  const seen: Partial<Captured> = {};
  const run: RunCodex = async (args, stdin, env, timeoutMs) => {
    const captured: Captured = {
      args: [...args],
      stdin,
      env: { ...env },
      timeoutMs,
      tempDir: args[args.indexOf("-C") + 1] ?? "",
      answerPath: args[args.indexOf("-o") + 1] ?? "",
    };
    Object.assign(seen, captured);
    await write(captured);
    return result;
  };
  return { run, seen };
}

const writesAnswer =
  (text: string) =>
  async (captured: Captured): Promise<void> => {
    await writeFile(captured.answerPath, text, "utf8");
  };

describe("callModel", () => {
  it("passes the exact codex args, scrubs the env, copies images and removes the temp dir", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.stubEnv("APP_PRIVATE_KEY", "must-not-reach-codex");
    vi.stubEnv("GITHUB_TOKEN", "ghp_must-not-reach-codex");
    const imageDir = await mkdtemp(path.join(tmpdir(), "fanplay-codex-image-"));
    extraDirs.push(imageDir);
    const image = path.join(imageDir, "screen.png");
    await writeFile(image, "PNGDATA", "utf8");
    let schemaText = "";
    let copiedImageText = "";
    const { run, seen } = fakeRunner(async (captured) => {
      const schemaPath = captured.args[captured.args.indexOf("--output-schema") + 1] ?? "";
      schemaText = await readFile(schemaPath, "utf8");
      const copiedImage = captured.args[captured.args.indexOf("-i") + 1] ?? "";
      copiedImageText = await readFile(copiedImage, "utf8");
      await writeFile(captured.answerPath, JSON.stringify({ answer: 42 }), "utf8");
    });

    const result = await callModel(input({ prompt: "PROMPT-MARKER-123", images: [image] }), run);

    expect(result.value).toEqual({ answer: 42 });
    expect(result.model).toBe(MODELS.planner);
    expect(typeof result.durationMs).toBe("number");
    const tempDir = seen.tempDir ?? "";
    expect(seen.args).toEqual([
      "exec",
      "--ephemeral",
      "--ignore-user-config",
      "--ignore-rules",
      "--skip-git-repo-check",
      "-s",
      "read-only",
      "-C",
      tempDir,
      "-m",
      MODELS.planner,
      "-c",
      "model_reasoning_effort=medium",
      "--output-schema",
      path.join(tempDir, "schema.json"),
      "-o",
      path.join(tempDir, "answer.json"),
      "-i",
      path.join(tempDir, "image-0-screen.png"),
      "-",
      "--color",
      "never",
    ]);
    expect(seen.stdin).toBe("PROMPT-MARKER-123");
    expect(seen.timeoutMs).toBe(20 * 60_000);
    expect(seen.env?.APP_PRIVATE_KEY).toBeUndefined();
    expect(seen.env?.GITHUB_TOKEN).toBeUndefined();
    expect(seen.env?.CODEX_HOME).toBe(fakeCodexHome);
    expect(Object.keys(seen.env ?? {}).every((key) => ALLOWED_ENV_KEYS.includes(key))).toBe(true);
    expect(JSON.parse(schemaText) as unknown).toEqual(input().schema);
    expect(copiedImageText).toBe("PNGDATA");
    const logged = log.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain(`model=${MODELS.planner}`);
    expect(logged).toContain("durationMs=");
    expect(logged).toContain("answerBytes=");
    expect(logged).not.toContain("PROMPT-MARKER-123");
    expect(existsSync(tempDir)).toBe(false);
  });

  it("throws ModelTimeoutError on a hanging runner and removes the temp dir", async () => {
    let tempDir = "";
    const run: RunCodex = async (args) => {
      tempDir = args[args.indexOf("-C") + 1] ?? "";
      return new Promise(() => undefined);
    };
    await expect(callModel(input({ timeoutMinutes: 0.001 }), run)).rejects.toBeInstanceOf(
      ModelTimeoutError,
    );
    expect(existsSync(tempDir)).toBe(false);
  });

  it("includes only the last 20 stderr lines on a non-zero exit and removes the temp dir", async () => {
    const stderr = Array.from({ length: 25 }, (_, i) => `line-${i + 1}`).join("\n");
    const { run, seen } = fakeRunner(() => Promise.resolve(), { code: 2, stderr });
    const error: unknown = await callModel(input(), run).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(Error);
    const message = (error as Error).message;
    expect(message).toContain("exit code 2");
    expect(message).toContain("line-6\nline-7");
    expect(message).toContain("line-25");
    expect(message).not.toContain("line-5");
    expect(existsSync(seen.tempDir ?? "")).toBe(false);
  });

  it("throws on invalid JSON and removes the temp dir", async () => {
    const { run, seen } = fakeRunner(writesAnswer("not json at all"));
    await expect(callModel(input(), run)).rejects.toThrow(/invalid JSON/);
    expect(existsSync(seen.tempDir ?? "")).toBe(false);
  });

  it("propagates validate failures unchanged and removes the temp dir", async () => {
    const { run, seen } = fakeRunner(writesAnswer(JSON.stringify({ answer: "42" })));
    await expect(callModel(input(), run)).rejects.toThrow(/shape bad/);
    expect(existsSync(seen.tempDir ?? "")).toBe(false);
  });

  it("throws when codex writes no answer file and removes the temp dir", async () => {
    const { run, seen } = fakeRunner(() => Promise.resolve());
    await expect(callModel(input(), run)).rejects.toThrow(/did not write an answer file/);
    expect(existsSync(seen.tempDir ?? "")).toBe(false);
  });

  it("refuses an answer containing a guarded secret before validating and removes the temp dir", async () => {
    const validate = vi.fn((value: unknown): Answer => validateAnswer(value));
    const sentinel = "guarded-secret-123";
    const { run, seen } = fakeRunner(writesAnswer(JSON.stringify({ answer: 42, leak: sentinel })));
    await expect(
      callModel(input({ secretsToGuard: [sentinel], validate }), run),
    ).rejects.toBeInstanceOf(SecretLeakError);
    expect(validate).not.toHaveBeenCalled();
    expect(existsSync(seen.tempDir ?? "")).toBe(false);
  });

  it("refuses an answer containing a token from the codex auth file and removes the temp dir", async () => {
    await writeFile(
      path.join(fakeCodexHome, "auth.json"),
      JSON.stringify({
        tokens: {
          access_token: "access-token-aaa",
          refresh_token: "refresh-token-bbb",
          id_token: "id-token-ccc",
        },
      }),
      "utf8",
    );
    const nested = fakeRunner(
      writesAnswer(JSON.stringify({ answer: 42, leak: "refresh-token-bbb" })),
    );
    await expect(callModel(input({ secretsToGuard: [""] }), nested.run)).rejects.toBeInstanceOf(
      SecretLeakError,
    );
    expect(existsSync(nested.seen.tempDir ?? "")).toBe(false);

    await writeFile(
      path.join(fakeCodexHome, "auth.json"),
      JSON.stringify({ access_token: "top-access-token-xyz" }),
      "utf8",
    );
    const top = fakeRunner(
      writesAnswer(JSON.stringify({ answer: 42, leak: "top-access-token-xyz" })),
    );
    await expect(callModel(input(), top.run)).rejects.toBeInstanceOf(SecretLeakError);
    expect(existsSync(top.seen.tempDir ?? "")).toBe(false);
  });
});

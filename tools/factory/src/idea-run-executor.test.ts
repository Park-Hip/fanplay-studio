import { describe, expect, it } from "vitest";
import { parseClaudeResult, parsePorcelainZ } from "./idea-run-executor.ts";

describe("parsePorcelainZ", () => {
  it("keeps the first letter of a path whose status starts with a space", () => {
    expect(parsePorcelainZ(" M pnpm-lock.yaml\0?? games/a/BRIEF.md\0")).toEqual([
      "pnpm-lock.yaml",
      "games/a/BRIEF.md",
    ]);
  });

  it("returns the new path of a rename and skips its old path", () => {
    expect(parsePorcelainZ("R  games/a/new.ts\0games/a/old.ts\0 D games/a/gone.ts\0")).toEqual([
      "games/a/new.ts",
      "games/a/gone.ts",
    ]);
  });

  it("keeps spaces and non-ASCII characters in names", () => {
    expect(parsePorcelainZ("?? games/a/màn 1.ts\0")).toEqual(["games/a/màn 1.ts"]);
  });

  it("returns nothing for a clean tree", () => {
    expect(parsePorcelainZ("")).toEqual([]);
  });
});

describe("parseClaudeResult", () => {
  const collected = (stdout: string, timedOut = false) => ({
    code: 0,
    stdout,
    stderr: "",
    timedOut,
  });

  it("reads subtype, duration and session from the result object", () => {
    const line = JSON.stringify({
      type: "result",
      subtype: "success",
      is_error: false,
      duration_ms: 1500,
      session_id: "s1",
    });
    expect(parseClaudeResult(collected(line))).toEqual({
      exitCode: 0,
      subtype: "success",
      durationMs: 1500,
      sessionId: "s1",
    });
  });

  it("marks an errored success result and a timeout as failures", () => {
    const line = JSON.stringify({ type: "result", subtype: "success", is_error: true });
    expect(parseClaudeResult(collected(line)).subtype).toBe("error");
    expect(parseClaudeResult(collected("", true)).subtype).toBe("timeout");
  });
});

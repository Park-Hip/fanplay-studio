import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { deliver } from "./deliver.ts";
import { buildIdentity } from "./hash.ts";
import type { RunResult } from "./pipeline.ts";

const dirs: string[] = [];

function tempGame(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-deliver-"));
  dirs.push(dir);
  writeFileSync(path.join(dir, "index.html"), "<title>x</title>");
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function passResult(
  gameDir: string,
  identity: RunResult["verify"] extends { identity: infer I } | undefined ? I : never,
  critique?: RunResult["critique"],
): RunResult {
  return {
    runId: "run-x",
    verdict: "PASS",
    reason: "ok",
    slug: "lamp",
    gameDir,
    title: { en: "Lamp", vi: "Đèn" },
    rounds: 0,
    objectives: [],
    verify: {
      runId: "run-1",
      identity,
      tests: { passed: 1, failed: 0, skipped: 0 },
      steps: [],
      visual: undefined,
    },
    critique: critique ?? {
      buildDigest: identity.buildDigest,
      verifyRunId: "run-1",
      verdict: "ready",
      scores: { clarity: 4, rules_match_design: 4, layout: 4, feedback: 4, polish: 4 },
      summary: "Fine.",
      notes: [],
    },
    openIssues: [],
    agents: [],
    startedAt: "",
    finishedAt: "",
  };
}

const options = {
  repo: "owner/repo",
  token: "token",
  pagesUrl: "https://example.github.io",
  runUrl: undefined,
  issue: undefined,
};

describe("deliver stale PASS guard", () => {
  it("refuses a PASS whose verified build digest is not the current build", async () => {
    const dir = tempGame();
    const result = passResult(dir, {
      sourceHash: "s",
      distHash: "d",
      buildDigest: "stale-digest",
    });
    await expect(deliver(result, options)).rejects.toThrow(/stale PASS/);
  });

  it("refuses a PASS whose critic proof names a different verify run", async () => {
    const dir = tempGame();
    const identity = await buildIdentity(dir);
    const result = passResult(dir, identity, {
      buildDigest: identity.buildDigest,
      verifyRunId: "run-other",
      verdict: "ready",
      scores: { clarity: 4, rules_match_design: 4, layout: 4, feedback: 4, polish: 4 },
      summary: "Fine.",
      notes: [],
    });
    await expect(deliver(result, options)).rejects.toThrow(/critic proof/);
  });

  it("refuses a PASS without a ready critic proof", async () => {
    const dir = tempGame();
    const identity = await buildIdentity(dir);
    const result = passResult(dir, identity, undefined);
    result.critique = undefined;
    await expect(deliver(result, options)).rejects.toThrow(/critic proof/);
  });
});

import { describe, expect, it } from "vitest";
import { bindCritique, type Critique } from "./critic.ts";
import type { GameSpec } from "./spec.ts";
import type { VerifyReport } from "./verify.ts";

const spec: GameSpec = {
  schemaVersion: 1,
  title: { en: "Lamp", vi: "Đèn" },
  summary: "s",
  levels: [],
  objectives: [
    { id: "AC1", action: "a", expected: "b", verify: "test" },
    { id: "AC3", action: "win", expected: "banner visible", verify: "visual" },
  ],
};

const report = {
  runId: "run-1",
  identity: { sourceHash: "s", distHash: "d", buildDigest: "digest-1" },
  evidence: [
    {
      path: ".playtest/verify/run-1/evidence/square--won.png",
      project: "square",
      test: "t",
      name: "won",
      sha256: "x",
    },
  ],
} as unknown as VerifyReport;

const shot = ".playtest/verify/run-1/evidence/square--won.png";
const scores = { clarity: 4, rules_match_design: 4, layout: 4, feedback: 4, polish: 4 };

function bind(raw: Record<string, unknown>): Critique | string {
  return bindCritique(
    {
      build_digest: "digest-1",
      verdict: "ready",
      scores,
      summary: "Good.",
      objectives: [{ id: "AC3", verdict: "passed", evidence: [shot] }],
      issues: [],
      ...raw,
    },
    report,
    spec,
    3,
  );
}

describe("bindCritique", () => {
  it("accepts a ready critique bound to this build with cited evidence", () => {
    const critique = bind({});
    expect(typeof critique).toBe("object");
    expect(critique).toMatchObject({
      verdict: "ready",
      buildDigest: "digest-1",
      verifyRunId: "run-1",
      issues: [],
      notes: [],
    });
  });

  it("rejects a critique of another build or with malformed scores", () => {
    expect(bind({ build_digest: "old" })).toBe("critic reviewed build old, not digest-1");
    expect(bind({ scores: { ...scores, polish: 6 } })).toBe(
      "scores.polish must be an integer from 1 to 5",
    );
    expect(bind({ verdict: "maybe" })).toBe('verdict must be "ready" or "not_ready"');
  });

  it("counts a visual pass without evidence from this run as unverified and blocks on it", () => {
    const critique = bind({
      objectives: [{ id: "AC3", verdict: "passed", evidence: ["elsewhere.png"] }],
    });
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.objectives[0]?.status).toBe("unverified");
    expect(critique.verdict).toBe("not_ready");
    expect(critique.notes).toEqual([
      "AC3: dropped evidence not in this verify run",
      'AC3: "passed" without a screenshot from this run counts as unverified',
    ]);
    expect(critique.issues[0]).toMatchObject({ owner: "implement", source: "critic" });
  });

  it("keeps blocking issues with their owner, ignores minor ones, and blocks low scores", () => {
    const critique = bind({
      issues: [
        {
          severity: "blocking",
          owner: "design",
          message: "Level 2 is unwinnable",
          evidence: [shot, "fake.png"],
        },
        { severity: "minor", owner: "implement", message: "Slightly dim" },
      ],
    });
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.issues).toEqual([
      { source: "critic", owner: "design", message: "Level 2 is unwinnable", evidence: [shot] },
    ]);

    const low = bind({ scores: { ...scores, layout: 2 } });
    if (typeof low === "string") throw new Error(low);
    expect(low.verdict).toBe("not_ready");
    expect(low.issues[0]?.message).toMatch(/^scores below 3: layout/);
  });

  it("reports a failed objective once when a blocking issue already cites its screenshot", () => {
    const failed = { id: "AC3", verdict: "failed", evidence: [shot], note: "Banner cut off" };
    const alone = bind({ verdict: "not_ready", objectives: [failed] });
    if (typeof alone === "string") throw new Error(alone);
    expect(alone.issues.map((i) => i.message)).toEqual([
      "AC3 (banner visible) fails on screen: Banner cut off",
    ]);

    const both = bind({
      verdict: "not_ready",
      objectives: [failed],
      issues: [
        { severity: "blocking", owner: "implement", message: "Banner cut off", evidence: [shot] },
      ],
    });
    if (typeof both === "string") throw new Error(both);
    expect(both.objectives[0]?.status).toBe("failed");
    expect(both.issues.map((i) => i.message)).toEqual(["Banner cut off"]);
  });

  it("turns an unexplained not_ready verdict into an issue", () => {
    const critique = bind({ verdict: "not_ready", summary: "Feels unfinished." });
    if (typeof critique === "string") throw new Error(critique);
    expect(critique.issues.map((i) => i.message)).toEqual([
      "critic is not ready to ship: Feels unfinished.",
    ]);
  });
});

import { describe, expect, it } from "vitest";
import {
  CAPS,
  LABELS,
  MODELS,
  PRICES_PER_MTOK,
  STATE_MARKER,
  formatStateComment,
  gameBranch,
  isValidSlug,
  luotExpired,
  notifyMarker,
  parseNotifyKind,
  parseReviewSha,
  parseStateComment,
  parseTaskBranch,
  pickStateComment,
  reviewMarker,
  taskBranch,
  taskCapReached,
  taskIssueTitle,
  type LuotState,
} from "./pipeline-contract.ts";

function validState(): LuotState {
  return {
    version: 1,
    idea: 12,
    slug: "cho-dem-rush",
    luot: 2,
    status: "building",
    luotStartedAt: "2026-12-13T00:00:00.000Z",
    tasks: [
      { issue: 101, title: "vòng lặp chính", status: "done", fixes: 1 },
      { issue: 102, title: "ba màn", status: "running", fixes: 0 },
    ],
    spentUsd: 0.42,
    handledCommentIds: [9001],
  };
}

function stateBody(value: unknown): string {
  return `${STATE_MARKER}\n\`\`\`json\n${JSON.stringify(value)}\n\`\`\``;
}

const SHA = "0123456789abcdef0123456789abcdef01234567";

describe("pipeline constants", () => {
  it("pins labels, models, prices and caps", () => {
    expect(LABELS).toEqual({ idea: "idea", revise: "revise", task: "task", build: "blueprint" });
    expect(MODELS).toEqual({ planner: "claude-opus-5-5", reviewer: "claude-sonnet-5-5" });
    expect(PRICES_PER_MTOK["claude-opus-5-5"]).toEqual({ input: 4, output: 20 });
    expect(PRICES_PER_MTOK["claude-sonnet-5-5"]).toEqual({ input: 2, output: 10 });
    expect(CAPS).toEqual({
      fixesPerTask: 2,
      tasksPerLuot: 15,
      hoursPerLuot: 24,
      plannerCallUsd: 3,
      reviewerCallUsd: 1,
    });
  });
});

describe("slug, title and branch helpers", () => {
  it("accepts only kebab slugs up to 40 chars (same regex as blueprint.yml)", () => {
    for (const slug of ["a", "ab", "cho-dem-rush", "game2", "a1-b2", "x".repeat(40)]) {
      expect(isValidSlug(slug), slug).toBe(true);
    }
    for (const slug of ["", "1abc", "Abc", "-abc", "abc-", "a--b", "a_b", "a b", "x".repeat(41)]) {
      expect(isValidSlug(slug), slug).toBe(false);
    }
  });

  it("formats task titles and branches like blueprint.yml parses them", () => {
    expect(taskIssueTitle("cho-dem-rush", 12, "vòng lặp chính")).toBe(
      "[cho-dem-rush] #12: vòng lặp chính",
    );
    expect(taskBranch(101, "cho-dem-rush")).toBe("issue/101-cho-dem-rush");
    expect(gameBranch("cho-dem-rush")).toBe("game/cho-dem-rush");
  });

  it("parses task branches and rejects malformed refs", () => {
    expect(parseTaskBranch("issue/101-cho-dem-rush")).toEqual({ issue: 101, slug: "cho-dem-rush" });
    expect(parseTaskBranch("refs/heads/issue/7-demo")).toEqual({ issue: 7, slug: "demo" });
    for (const ref of ["issue/0-demo", "issue/x-demo", "issue/7-ABC", "game/demo", "issue/7", ""]) {
      expect(parseTaskBranch(ref), ref).toBeNull();
    }
  });
});

describe("state comment", () => {
  it("round-trips through format and parse with a Vietnamese summary", () => {
    const state = validState();
    const body = formatStateComment(state);
    expect(body.startsWith(STATE_MARKER)).toBe(true);
    expect(body).toContain("Lượt 2");
    expect(body).toContain("cho-dem-rush");
    expect(body).toContain("Việc #101");
    expect(parseStateComment(body)).toEqual(state);
  });

  it("round-trips titles with newlines and backticks without breaking the json fence", () => {
    const state: LuotState = {
      ...validState(),
      tasks: [{ issue: 101, title: "dòng một\n```json giả", status: "done", fixes: 1 }],
    };
    const body = formatStateComment(state);
    expect(body).not.toContain("dòng một\n");
    expect(parseStateComment(body)).toEqual(state);
  });

  it("keeps stopReason when present and drops it when absent", () => {
    const stopped = { ...validState(), status: "stopped" as const, stopReason: "hết giờ" };
    expect(parseStateComment(formatStateComment(stopped))).toEqual(stopped);
    expect(parseStateComment(formatStateComment(validState()))?.stopReason).toBeUndefined();
  });

  it("returns null without a marker, without a json block, or on broken json", () => {
    const jsonOnly = `\`\`\`json\n${JSON.stringify(validState())}\n\`\`\``;
    expect(parseStateComment(jsonOnly)).toBeNull();
    expect(parseStateComment(STATE_MARKER)).toBeNull();
    expect(parseStateComment(`${STATE_MARKER}\n\`\`\`json\n{broken\n\`\`\``)).toBeNull();
    expect(parseStateComment("")).toBeNull();
  });

  it("rejects every invalid field shape and never throws", () => {
    const patches: Record<string, unknown>[] = [
      { version: 2 },
      { idea: 0 },
      { idea: 1.5 },
      { slug: "Bad Slug" },
      { luot: -1 },
      { status: "flying" },
      { stopReason: 3 },
      { luotStartedAt: "13/12/2026" },
      { luotStartedAt: "2026-13-01T00:00:00Z" },
      { spentUsd: -0.1 },
      { spentUsd: "0.4" },
      { tasks: "none" },
      { tasks: [{ issue: 1, title: "x", status: "queued" }] },
      { tasks: [{ issue: 1, title: "x", status: "sleeping", fixes: 0 }] },
      { tasks: [{ issue: 1, title: "x", status: "queued", fixes: -1 }] },
      { handledCommentIds: [1, "2"] },
      { extra: true },
    ];
    for (const patch of patches) {
      expect(
        parseStateComment(stateBody({ ...validState(), ...patch })),
        JSON.stringify(patch),
      ).toBeNull();
    }
    expect(() => parseStateComment(stateBody({ ...validState(), tasks: [null] }))).not.toThrow();
    expect(parseStateComment(stateBody({ ...validState(), tasks: [null] }))).toBeNull();
  });

  it("picks the newest parseable comment by the bot only", () => {
    const botFirst = { id: 1, authorLogin: "fanplay-bot", body: formatStateComment(validState()) };
    const newerOther = {
      id: 3,
      authorLogin: "mallory",
      body: formatStateComment({ ...validState(), luot: 99 }),
    };
    const botBroken = { id: 2, authorLogin: "fanplay-bot", body: `${STATE_MARKER}\nkhông có json` };
    expect(pickStateComment([botFirst, botBroken, newerOther], "fanplay-bot")).toEqual({
      id: 1,
      state: validState(),
    });
    const botNewer = {
      id: 4,
      authorLogin: "fanplay-bot",
      body: formatStateComment({ ...validState(), luot: 3 }),
    };
    expect(pickStateComment([botFirst, newerOther, botNewer], "fanplay-bot")?.state.luot).toBe(3);
    expect(pickStateComment([newerOther], "fanplay-bot")).toBeNull();
    expect(pickStateComment([], "fanplay-bot")).toBeNull();
  });
});

describe("notify and review markers", () => {
  it("round-trips every notify kind and rejects unknown kinds", () => {
    for (const kind of ["brief", "playtest", "cap", "out-of-scope", "release", "error"] as const) {
      expect(notifyMarker(kind)).toBe(`<!-- fanplay:notify kind=${kind} -->`);
      expect(parseNotifyKind(`tin: ${notifyMarker(kind)}`)).toBe(kind);
    }
    expect(parseNotifyKind("<!-- fanplay:notify kind=secret -->")).toBeNull();
    expect(parseNotifyKind("no marker")).toBeNull();
  });

  it("builds review markers from 40-hex shas only", () => {
    expect(reviewMarker(SHA)).toBe(`<!-- fanplay:review sha=${SHA} -->`);
    expect(reviewMarker(SHA.toUpperCase())).toBe(`<!-- fanplay:review sha=${SHA} -->`);
    expect(parseReviewSha(`x ${reviewMarker(SHA)} y`)).toBe(SHA);
    expect(() => reviewMarker("abc")).toThrow(/40-hex/);
    expect(() => reviewMarker(`${SHA}0`)).toThrow(/40-hex/);
    expect(() => reviewMarker("z".repeat(40))).toThrow(/40-hex/);
    expect(parseReviewSha("<!-- fanplay:review sha=abc -->")).toBeNull();
    expect(parseReviewSha(`<!-- fanplay:review sha=${SHA}0 -->`)).toBeNull();
  });
});

describe("luot caps", () => {
  it("expires at exactly 24 hours and when the start time is invalid", () => {
    const state = validState();
    expect(luotExpired(state, new Date("2026-12-13T23:59:59.000Z"))).toBe(false);
    expect(luotExpired(state, new Date("2026-12-14T00:00:00.000Z"))).toBe(true);
    expect(luotExpired({ ...state, luotStartedAt: "junk" }, new Date())).toBe(true);
  });

  it("reaches the task cap at 15 tasks", () => {
    const at = (count: number): LuotState => ({
      ...validState(),
      tasks: Array.from({ length: count }, (_, i) => ({
        issue: i + 1,
        title: `việc ${i + 1}`,
        status: "queued" as const,
        fixes: 0,
      })),
    });
    expect(taskCapReached(at(14))).toBe(false);
    expect(taskCapReached(at(15))).toBe(true);
    expect(taskCapReached(at(20))).toBe(true);
  });
});

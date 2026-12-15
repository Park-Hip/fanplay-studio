import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  definePlaythroughContract,
  DEFAULT_PLAYTHROUGH_LEVELS,
  isScreenPointInside,
  readSpecSolutions,
  resolvePlaythroughLevels,
} from "./playthrough.ts";

async function specFile(content: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "fanplay-spec-"));
  const file = path.join(dir, "spec.json");
  await writeFile(file, content);
  return file;
}

describe("readSpecSolutions", () => {
  it("returns each level's stored solution in order", async () => {
    const file = await specFile(
      JSON.stringify({ levels: [{ solution: [{ cell: 1 }] }, { solution: [{ cell: 2 }, 3] }] }),
    );
    expect(readSpecSolutions(file)).toEqual([[{ cell: 1 }], [{ cell: 2 }, 3]]);
  });

  it("rejects a missing file, a spec without levels and an empty solution", async () => {
    expect(() => readSpecSolutions(path.join(tmpdir(), "no-such-spec.json"))).toThrow(
      /cannot read the design spec/,
    );
    const noLevels = await specFile(JSON.stringify({ title: "x" }));
    expect(() => readSpecSolutions(noLevels)).toThrow(/no "levels" array/);
    const empty = await specFile(JSON.stringify({ levels: [{ solution: [] }] }));
    expect(() => readSpecSolutions(empty)).toThrow(/level 1 .* non-empty "solution"/);
  });
});

describe("resolvePlaythroughLevels", () => {
  it("defaults to 3 levels and accepts an explicit positive integer", () => {
    expect(DEFAULT_PLAYTHROUGH_LEVELS).toBe(3);
    expect(resolvePlaythroughLevels()).toBe(3);
    expect(resolvePlaythroughLevels({})).toBe(3);
    expect(resolvePlaythroughLevels({ levels: 5 })).toBe(5);
    expect(resolvePlaythroughLevels({ levels: 1 })).toBe(1);
  });

  it("rejects zero, negative, fractional and non-finite level counts", () => {
    for (const levels of [0, -1, 2.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => resolvePlaythroughLevels({ levels })).toThrow(RangeError);
    }
    expect(() => {
      definePlaythroughContract({ levels: 0 });
    }).toThrow(/positive integer/);
  });
});

describe("isScreenPointInside", () => {
  it("accepts points inside the viewport and rejects points outside or malformed", () => {
    expect(isScreenPointInside({ x: 0, y: 0 }, 800, 600)).toBe(true);
    expect(isScreenPointInside({ x: 799.5, y: 599.5 }, 800, 600)).toBe(true);
    expect(isScreenPointInside({ x: 800, y: 0 }, 800, 600)).toBe(false);
    expect(isScreenPointInside({ x: 0, y: 600 }, 800, 600)).toBe(false);
    expect(isScreenPointInside({ x: -1, y: 0 }, 800, 600)).toBe(false);
    expect(isScreenPointInside({ x: Number.NaN, y: 0 }, 800, 600)).toBe(false);
    expect(isScreenPointInside({ x: 0, y: Number.POSITIVE_INFINITY }, 800, 600)).toBe(false);
    expect(isScreenPointInside(null, 800, 600)).toBe(false);
    expect(isScreenPointInside(undefined, 800, 600)).toBe(false);
    expect(isScreenPointInside({ x: "10", y: 0 }, 800, 600)).toBe(false);
    expect(isScreenPointInside({ y: 0 }, 800, 600)).toBe(false);
    expect(isScreenPointInside({ x: 0, y: 0 }, 0, 600)).toBe(false);
    expect(isScreenPointInside({ x: 0, y: 0 }, 800, Number.NaN)).toBe(false);
  });
});

describe("playthrough contract source", () => {
  it("settles with expect.poll, never waits on wall-clock time, and names the hook", async () => {
    const source = await readFile(
      path.join(path.dirname(fileURLToPath(import.meta.url)), "playthrough.ts"),
      "utf8",
    );
    expect(source).not.toContain("waitForTimeout");
    expect(source).toContain(".poll(");
    expect(source).toContain("registerLevelPlaythrough");
    expect(source).toContain("nextLevelPoint");
    expect(source).toContain("checkInvariants");
  });
});

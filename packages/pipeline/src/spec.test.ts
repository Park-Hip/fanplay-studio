import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "./config.ts";
import { TEMPLATE_DIR } from "./paths.ts";
import { gddProblems, validateSpec, GDD_SECTIONS } from "./spec.ts";

const limits = { minLevels: 3, minObjectives: 3 };

function spec(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    title: { en: "Lamp Turn", vi: "Chuyển Đèn" },
    summary: "Xoay ô để nối đèn.",
    levels: [1, 2, 3].map((id) => ({ id, solution: [{ cell: id }] })),
    objectives: [
      { id: "AC1", action: "a", expected: "b", verify: "test" },
      { id: "AC2", action: "a", expected: "b", verify: "playthrough" },
      { id: "AC3", action: "a", expected: "b", verify: "visual" },
    ],
    ...overrides,
  };
}

describe("validateSpec", () => {
  it("accepts the template spec and the repository limits", () => {
    const raw: unknown = JSON.parse(
      readFileSync(path.join(TEMPLATE_DIR, "design", "spec.json"), "utf8"),
    );
    expect(validateSpec(raw, loadConfig().spec).problems).toEqual([]);
    expect(validateSpec(spec(), limits).spec).toBeDefined();
  });

  it("reports every broken rule at once", () => {
    const { spec: typed, problems } = validateSpec(
      spec({
        schemaVersion: 2,
        title: { en: "x".repeat(41), vi: "" },
        levels: [
          { id: 1, solution: [] },
          { id: 3, solution: [1] },
        ],
        objectives: [
          { id: "AC1", action: "a", expected: "b", verify: "visual" },
          { id: "AC1", action: "", expected: "b", verify: "video" },
        ],
      }),
      limits,
    );
    expect(typed).toBeUndefined();
    expect(problems).toEqual([
      "schemaVersion must be 1",
      "title.en must be at most 40 characters",
      "title.vi must be a non-empty string",
      "levels must hold at least 3 levels",
      "levels[0].solution must be a non-empty array of steps",
      "levels[1].id must be 2",
      "objectives must hold at least 3 entries",
      "objectives[1].id AC1 is duplicated",
      "objectives[1].action must be a non-empty string",
      "objectives[1].verify must be one of test, playthrough, visual",
      'at least one objective must have "verify": "test"',
    ]);
  });
});

describe("gddProblems", () => {
  const sections = Array.from(
    { length: GDD_SECTIONS },
    (_, i) => `## ${String(i + 1)}. Part\n\ntext\n`,
  ).join("\n");

  it("accepts every numbered section in order", () => {
    expect(gddProblems(`# Game\n\n${sections}`)).toEqual([]);
  });

  it("rejects a missing file, TODO and a missing or out-of-order section", () => {
    expect(gddProblems(undefined)).toEqual(["GAME_DESIGN.md is missing"]);
    expect(gddProblems(`${sections}\nTODO`)).toContain("GAME_DESIGN.md still contains TODO");
    const swapped = sections.replace("## 2. Part", "## X. Part") + "\n## 2. Late\n";
    expect(gddProblems(swapped)).toContain(
      'GAME_DESIGN.md is missing section "## 3. ..." (in order)',
    );
    expect(gddProblems(sections.replace("## 9. Part", "## Nine"))).toEqual([
      'GAME_DESIGN.md is missing section "## 9. ..." (in order)',
    ]);
  });
});

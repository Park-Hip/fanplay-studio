import { describe, expect, it } from "vitest";
import { BRIEF_HEADINGS, checkBriefShape } from "./pipeline-brief.ts";
import {
  BRIEF_HEADINGS as CONTRACT_BRIEF_HEADINGS,
  checkBriefShape as contractCheckBriefShape,
} from "./pipeline-contract.ts";

function briefWith(levelsSection: string, criteriaSection: string): string {
  return [
    "# Brief: X",
    "",
    "## Người vận hành yêu cầu",
    "Ý tưởng.",
    "",
    "## Mặc định Planner chọn",
    "Mặc định.",
    "",
    "## Luật chơi",
    "Chạm để xếp.",
    "",
    "## Màn chơi",
    levelsSection,
    "",
    "## Tiêu chí nghiệm thu",
    criteriaSection,
    "",
    "## Việc",
    "- Việc 1.",
    "",
    "## Assets",
    "Không có.",
    "",
    "## Đã cắt và ngoài phạm vi",
    "Không có.",
    "",
  ].join("\n");
}

const GOOD_LEVELS = "- Màn 1: dễ\n- Màn 2: vừa\n- Màn 3: khó";
const GOOD_CRITERIA = [
  "| ID | Tiêu chí |",
  "| --- | --- |",
  "| AC1 | Qua được màn 1 |",
  "| AC12 | Hết lượt báo thua |",
].join("\n");

describe("checkBriefShape", () => {
  it("pins the exact ordered headings", () => {
    expect(BRIEF_HEADINGS).toEqual([
      "## Người vận hành yêu cầu",
      "## Mặc định Planner chọn",
      "## Luật chơi",
      "## Màn chơi",
      "## Tiêu chí nghiệm thu",
      "## Việc",
      "## Assets",
      "## Đã cắt và ngoài phạm vi",
    ]);
  });

  it("accepts a well-formed brief", () => {
    expect(checkBriefShape(briefWith(GOOD_LEVELS, GOOD_CRITERIA))).toEqual([]);
  });

  it("also counts levels listed as a table under Màn chơi", () => {
    const levels = [
      "| Màn | Mô tả |",
      "| --- | --- |",
      "| 1 | dễ |",
      "| 2 | vừa |",
      "| 3 | khó |",
    ].join("\n");
    expect(checkBriefShape(briefWith(levels, GOOD_CRITERIA))).toEqual([]);
  });

  it("reports missing and out-of-order headings", () => {
    const missing = briefWith(GOOD_LEVELS, GOOD_CRITERIA).replace("## Assets\nKhông có.\n", "");
    expect(checkBriefShape(missing).some((p) => p.includes("missing heading: ## Assets"))).toBe(
      true,
    );
    const swapped = briefWith(GOOD_LEVELS, GOOD_CRITERIA).replace(
      `## Luật chơi\nChạm để xếp.\n\n## Màn chơi\n${GOOD_LEVELS}`,
      `## Màn chơi\n${GOOD_LEVELS}\n\n## Luật chơi\nChạm để xếp.`,
    );
    expect(checkBriefShape(swapped)).toContain(
      "heading out of order: ## Màn chơi must appear after ## Luật chơi",
    );
  });

  it("reports acceptance rows without an AC id and fewer than 3 levels", () => {
    const badCriteria = ["| ID | Tiêu chí |", "| --- | --- |", "| 1 | Qua được màn 1 |"].join("\n");
    const problems = checkBriefShape(briefWith("- Màn 1: dễ\n- Màn 2: vừa", badCriteria));
    expect(problems.some((p) => p.includes("without an AC id"))).toBe(true);
    expect(problems.some((p) => p.includes("at least 3 levels"))).toBe(true);
  });

  it("reports a criteria section with no acceptance rows", () => {
    const problems = checkBriefShape(briefWith(GOOD_LEVELS, "Chưa có bảng."));
    expect(problems.some((p) => p.includes("acceptance table"))).toBe(true);
  });
});

describe("contract re-export", () => {
  it("re-exports the brief helpers from pipeline-contract", () => {
    expect(CONTRACT_BRIEF_HEADINGS).toBe(BRIEF_HEADINGS);
    expect(contractCheckBriefShape).toBe(checkBriefShape);
  });
});

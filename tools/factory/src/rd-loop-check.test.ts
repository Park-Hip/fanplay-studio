import { describe, expect, it } from "vitest";
import { githubSlug, headingAnchors, relativeLinks, sectionTitles } from "./markdown.ts";
import { checkRdLoop, isLoopFile } from "./rd-loop-check.ts";
import { ADR_FILE, ADR_TEXT, LOOP } from "./rd-loop-fixtures.ts";

const META = "Ngày: 2026-12-11. Trạng thái: thử.";

/** Issues for the valid loop with `overrides` applied; `null` removes a file. */
function issues(overrides: Record<string, string | null> = {}): string[] {
  const files = new Map(Object.entries(LOOP));
  for (const [file, text] of Object.entries(overrides)) {
    if (text === null) files.delete(file);
    else files.set(file, text);
  }
  return checkRdLoop(files).map((issue) => `${issue.file}: ${issue.message}`);
}

function edit(file: string, from: string, to: string): Record<string, string> {
  const text = LOOP[file] ?? "";
  if (!text.includes(from)) throw new Error(`fixture ${file} lacks "${from}"`);
  return { [file]: text.replace(from, to) };
}

function doc(body: string): string {
  return `# Tài liệu\n\n${META}\n\n${body}\n`;
}

describe("checkRdLoop", () => {
  it("passes the smallest valid loop", () => {
    expect(issues()).toEqual([]);
  });

  it("governs factory/ except the frozen archive and the runbooks", () => {
    expect(isLoopFile("factory/factory.md")).toBe(true);
    expect(isLoopFile("factory/raw/a.md")).toBe(true);
    expect(isLoopFile("factory/archive/decisions/adr-001-x.md")).toBe(false);
    expect(isLoopFile("factory/runbooks/mausbot-setup.md")).toBe(false);
    expect(isLoopFile("docs/README.md")).toBe(false);
    expect(
      issues({ "factory/archive/a.md": "Không có dòng trạng thái \u2014 gạch dài.\n" }),
    ).toEqual([]);
  });

  it("requires the metadata line under the title and forbids the em dash", () => {
    expect(issues({ "factory/a.md": "# A\n\nKhông có dòng trạng thái.\n" })).toEqual([
      'factory/a.md: title must be followed by "Ngày: YYYY-MM-DD. Trạng thái: <câu>."',
    ]);
    expect(issues({ "factory/a.md": doc("Một câu \u2014 có gạch dài.") })).toEqual([
      "factory/a.md: uses an em dash; use a plain dash",
    ]);
  });

  it("caps entry files at 150 lines", () => {
    const long = doc(Array.from({ length: 150 }, (_, i) => `Dòng ${String(i)}.`).join("\n"));
    expect(issues({ "factory/factory.md": long })).toEqual([
      "factory/factory.md: entry file has 154 lines; the limit is 150",
    ]);
    expect(issues({ "factory/README.md": long })).toEqual([]);
  });

  it("checks that linked headings exist, using GitHub anchors", () => {
    expect(
      issues({ "factory/a.md": doc("[có](raw/try-spike.md#nguồn-a) [cùng file](#tài-liệu)") }),
    ).toEqual([]);
    expect(issues({ "factory/a.md": doc("[mất](raw/try-spike.md#nguồn-c)") })).toEqual([
      'factory/a.md: link "raw/try-spike.md#nguồn-c" names a heading that does not exist',
    ]);
    expect(issues({ "factory/a.md": doc("[mất](#không-có)") })).toEqual([
      'factory/a.md: link "#không-có" names a heading that does not exist',
    ]);
  });

  it("resolves question and ADR codes against the catalogs only", () => {
    expect(issues({ "factory/a.md": doc("Q-002 (lạ) và ADR-003.") })).toEqual([
      "factory/a.md: Q-002 is not in factory/questions.md",
      "factory/a.md: ADR-003 has no file and is not deleted",
    ]);
    const archived = { "factory/archive/decisions/adr-005-old.md": "# ADR-005\n" };
    expect(issues({ ...archived, "factory/a.md": doc("ADR-005.") })).toEqual([
      "factory/a.md: ADR-005 has no file and is not deleted",
    ]);
    expect(issues({ "factory/a.md": doc("ADR-002 và `Q-999` trong code.") })).toEqual([]);
  });

  it("accepts a loop that has no questions, answers or ADRs yet", () => {
    const empty = (title: string, table: string): string => doc(`## ${title}\n\n${table}`);
    expect(
      issues({
        "factory/questions.md": empty("Danh mục", "| Mã | Câu hỏi |\n| --- | --- |"),
        "factory/answers.md": doc("Chưa có câu trả lời."),
        "factory/decisions/README.md": empty("Danh mục", "| Mã | Quyết định |\n| --- | --- |"),
        [ADR_FILE]: null,
        "factory/raw/try-spike.md": "# Spike\n\nNgày: 2026-12-11. Trạng thái: đóng băng.\n",
      }),
    ).toEqual([]);
  });

  it("requires a known state for each question and a full answer section", () => {
    expect(issues(edit("factory/questions.md", "| Mở |", "| Xong |"))).toEqual([
      'factory/questions.md: Q-001 has unknown state "Xong"',
    ]);
    expect(issues(edit("factory/answers.md", "Còn mở: không.", ""))).toEqual([
      'factory/answers.md: Q-001 section lacks a "Còn mở:" line',
    ]);
    expect(issues(edit("factory/answers.md", "## Q-001 (thử)", "## Khác"))).toEqual([
      'factory/questions.md: link "answers.md#q-001-thử" names a heading that does not exist',
      'factory/answers.md: has no "## Q-001" section',
    ]);
  });

  it("requires two distinct findings per claim", () => {
    const one = edit("factory/answers.md", "raw/try-spike.md#nguồn-b", "raw/try-spike.md#nguồn-a");
    expect(issues(one)).toEqual(['factory/answers.md: claim "Ý một" links fewer than 2 findings']);
    const notFinding = edit("factory/answers.md", "raw/try-spike.md#nguồn-b", "questions.md");
    expect(issues(notFinding)).toEqual([
      'factory/answers.md: claim "Ý một" links fewer than 2 findings',
    ]);
  });

  it("requires the four spike lines unless the spike is frozen", () => {
    const spike = "factory/raw/try-spike.md";
    expect(issues(edit(spike, "Hạn giờ: 2 giờ.", "Hạn giờ: nửa ngày."))).toEqual([
      `${spike}: spike "Hạn giờ:" must name a number of hours`,
    ]);
    expect(
      issues(edit(spike, "Quyết định mở khóa: [ADR-001](../decisions/adr-001-try-it.md).", "")),
    ).toEqual([`${spike}: spike needs "Quyết định mở khóa:" with a link to an ADR`]);
    expect(issues(edit(spike, "Điều kiện dừng: đủ để quyết.", ""))).toEqual([
      `${spike}: spike lacks a "Điều kiện dừng:" line`,
    ]);
    const frozen = { "factory/raw/old.md": "# Cũ\n\nNgày: 2026-12-01. Trạng thái: đóng băng.\n" };
    expect(issues(frozen)).toEqual([]);
  });

  it("requires a test card before a run and an ADR in the learning card", () => {
    const file = "factory/versions/v0.4/experiments/run.md";
    const test = "## Thẻ thử\n\nTa tin rằng: a.\nTa kiểm bằng: b.\nTa đo: c.\nĐúng nếu: d.";
    expect(issues({ [file]: doc(test) })).toEqual([]);
    expect(issues({ [file]: doc("## Thẻ thử\n\nTa tin rằng: a.") })).toEqual([
      `${file}: test card lacks "Ta kiểm bằng:"`,
      `${file}: test card lacks "Ta đo:"`,
      `${file}: test card lacks "Đúng nếu:"`,
    ]);
    const learning = `${test}\n\n## Thẻ học\n\nTa đã thấy: e.\nTa học được: f.\nVì vậy ta sẽ: đo thêm.`;
    expect(issues({ [file]: doc(learning) })).toEqual([
      `${file}: "Vì vậy ta sẽ:" must link to an ADR`,
    ]);
    expect(issues({ [file]: doc("Không có thẻ.") })).toEqual([
      `${file}: experiment has no "## Thẻ thử"`,
    ]);
  });

  it("requires every section of a version review", () => {
    const file = "factory/versions/v0.4/review.md";
    const full = [
      "Đọc nhanh",
      "Quyết định đã đổi",
      "Đã làm và đã đo",
      "Chuyển sang vòng sau",
      "Sửa vòng R&D",
    ];
    expect(issues({ [file]: doc(full.map((s) => `## ${s}`).join("\n\n")) })).toEqual([]);
    expect(issues({ [file]: doc("## Đọc nhanh") })).toHaveLength(4);
  });
});

describe("ADR rules", () => {
  const adr = (from: string, to: string): Record<string, string> => edit(ADR_FILE, from, to);

  it("matches the file name, title, sections and catalog", () => {
    expect(issues({ [ADR_FILE]: null })).toContain(
      "factory/decisions/README.md: ADR-001 row has no file",
    );
    expect(issues(adr("# ADR-001:", "# ADR-11:"))).toEqual([
      `${ADR_FILE}: title must start with "# ADR-001: "`,
    ]);
    expect(issues(adr("## 5. Hệ quả", "## 5. Kết quả"))).toEqual([
      `${ADR_FILE}: missing section "Hệ quả"`,
    ]);
    expect(
      issues(adr("Trạng thái: đề xuất;", "Trạng thái: đã chấp nhận ngày 2026-12-12;")),
    ).toEqual([`${ADR_FILE}: status "đã chấp nhận" does not match the catalog "đề xuất"`]);
    expect(issues({ "factory/decisions/adr-12-bad.md": ADR_TEXT })).toEqual([
      "factory/decisions/adr-12-bad.md: ADR file name must be adr-NNN-<slug>.md",
    ]);
    expect(
      issues({ "factory/decisions/adr-002-old.md": ADR_TEXT.replace("ADR-001:", "ADR-002:") }),
    ).toContain(
      "factory/decisions/adr-002-old.md: ADR-002 is listed as deleted but still has a file",
    );
  });

  it("limits each reason's confidence to what its evidence allows", () => {
    const overclaim = adr(
      "[Nguồn A](../raw/try-spike.md#nguồn-a) | Thấp",
      "[Nguồn A](../raw/try-spike.md#nguồn-a) | Vừa",
    );
    expect(issues(overclaim)).toEqual([
      `${ADR_FILE}: C1 claims more confidence than its evidence allows`,
      `${ADR_FILE}: catalog says weakest ground "thấp" but the conclusion rests on "vừa"`,
    ]);
    expect(issues(adr("Suy luận của ta | Thấp", "Suy luận của ta | Cao"))).toEqual([
      `${ADR_FILE}: C3 claims more confidence than its evidence allows`,
    ]);
    expect(issues(adr("Ràng buộc: [câu hỏi](../questions.md)", "Ràng buộc: người nói"))).toEqual([
      `${ADR_FILE}: constraint without a link: | C2 | Một ràng buộc | Ràng buộc: người nói | Ràng buộc |`,
    ]);
    expect(
      issues(adr("[Nguồn A](../raw/try-spike.md#nguồn-a)", "[Câu hỏi](../questions.md)"))[0],
    ).toMatch(/^factory\/decisions\/adr-001-try-it\.md: evidence is not a finding/);
  });

  it("requires options and the conclusion to cite defined reasons and the catalog to name the weakest", () => {
    expect(issues(adr("| Chậm (C3) | Loại |", "| Chậm | Loại |"))).toEqual([
      `${ADR_FILE}: option row cites no reason code: | B. Không làm | Rẻ | Chậm | Loại |`,
    ]);
    expect(issues(adr("(C1, C2).", "(C1, C9)."))).toEqual([
      `${ADR_FILE}: conclusion cites undefined C9`,
    ]);
    expect(issues(adr("(C1, C2).", "(C2)."))).toEqual([
      `${ADR_FILE}: catalog says weakest ground "thấp" but the conclusion rests on "ràng buộc"`,
    ]);
  });
});

describe("markdown helpers", () => {
  it("builds GitHub anchors for Vietnamese headings", () => {
    expect(githubSlug("Vòng R&D của intern/rd")).toBe("vòng-rd-của-internrd");
    expect(githubSlug("F-043 `tick` từng chọn nhầm run CI bị huỷ")).toBe(
      "f-043-tick-từng-chọn-nhầm-run-ci-bị-huỷ",
    );
    expect(githubSlug("1.1. Bốn KPI chính (tính theo mỗi game)")).toBe(
      "11-bốn-kpi-chính-tính-theo-mỗi-game",
    );
    expect(githubSlug("Xem [ADR](a.md) này")).toBe("xem-adr-này");
  });

  it("numbers repeated headings and ignores headings inside code fences", () => {
    const anchors = headingAnchors("# A\n## Ý\n## Ý\n```\n## B\n```\n");
    expect([...anchors]).toEqual(["a", "ý", "ý-1"]);
  });

  it("resolves links and reads section titles without numbers", () => {
    expect(
      relativeLinks("factory/a.md", "[x](../b.md#c%C3%B3) [y](#d) [z](https://e.test)"),
    ).toEqual([
      { target: "../b.md#c%C3%B3", resolved: "b.md", anchor: "có", sameFile: false },
      { target: "#d", resolved: "factory/a.md", anchor: "d", sameFile: true },
    ]);
    expect(sectionTitles("# T\n## 1. Bối cảnh\n### Con\n## Hệ quả\n", "## ")).toEqual([
      "Bối cảnh",
      "Hệ quả",
    ]);
  });
});

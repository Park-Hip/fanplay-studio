import { describe, expect, it } from "vitest";
import { extractDefaultsTable } from "./planner-prompt.ts";

const FIXTURE = [
  "# Nghiên cứu mở đầu",
  "",
  "## Tóm tắt",
  "",
  "Phần này không dùng đến.",
  "",
  "## Bảng so sánh",
  "",
  "| Quyết định | Chọn |",
  "| --- | --- |",
  "| Thao tác chính | Chạm một lần |",
  "",
  "## Câu hỏi người vận hành",
  "",
  "Phần này cũng không dùng đến.",
  "",
].join("\n");

describe("extractDefaultsTable", () => {
  it("keeps only the comparison table section and drops the other sections", () => {
    const extracted = extractDefaultsTable(FIXTURE);
    expect(extracted).toContain("## Bảng so sánh");
    expect(extracted).toContain("| Thao tác chính | Chạm một lần |");
    expect(extracted).not.toContain("Phần này không dùng đến.");
    expect(extracted).not.toContain("Câu hỏi người vận hành");
    expect(extracted).not.toContain("Phần này cũng không dùng đến.");
  });

  it("throws a clear error when the comparison heading is missing", () => {
    expect(() => extractDefaultsTable("# Không có bảng\n\n## Khác\n\nNội dung.\n")).toThrow(
      "Bảng so sánh",
    );
  });
});

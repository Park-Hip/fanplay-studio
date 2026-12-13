export const BRIEF_HEADINGS = [
  "## Người vận hành yêu cầu",
  "## Mặc định Planner chọn",
  "## Luật chơi",
  "## Màn chơi",
  "## Tiêu chí nghiệm thu",
  "## Việc",
  "## Assets",
  "## Đã cắt và ngoài phạm vi",
] as const;

function sectionLines(lines: string[], heading: string): string[] | null {
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) return null;
  let end = lines.length;
  for (let index = start + 1; index < lines.length; index++) {
    if (lines[index]?.trim().startsWith("## ")) {
      end = index;
      break;
    }
  }
  return lines.slice(start + 1, end);
}

function countLevelsListed(section: string[]): number {
  const listItems = section.filter((line) => /^\s*(?:[-*+]|\d+[.)])\s+/.test(line)).length;
  const tableLines = section.filter((line) => line.trim().startsWith("|"));
  const separator = (line: string): boolean => /^\|[\s:|-]+\|?$/.test(line.trim());
  const tableRows = tableLines.filter((line) => !separator(line)).length;
  const subheadings = section.filter((line) => line.trim().startsWith("### ")).length;
  const levelNumbers = new Set(section.join("\n").match(/màn\s*\d+/gi) ?? []);
  const mentions = new Set([...levelNumbers].map((text) => /\d+/.exec(text)?.[0])).size;
  return Math.max(listItems, Math.max(tableRows - 1, Math.max(subheadings, mentions)));
}

export function checkBriefShape(markdown: string): string[] {
  const problems: string[] = [];
  const lines = markdown.split(/\r?\n/);
  const positions = new Map<string, number>();
  for (const heading of BRIEF_HEADINGS) {
    const index = lines.findIndex((line) => line.trim() === heading);
    if (index < 0) problems.push(`missing heading: ${heading}`);
    else positions.set(heading, index);
  }
  for (let index = 1; index < BRIEF_HEADINGS.length; index++) {
    const current = BRIEF_HEADINGS[index] ?? "";
    const previous = BRIEF_HEADINGS[index - 1] ?? "";
    const currentPos = positions.get(current);
    const previousPos = positions.get(previous);
    if (currentPos !== undefined && previousPos !== undefined && currentPos < previousPos) {
      problems.push(`heading out of order: ${current} must appear after ${previous}`);
    }
  }
  const levels = sectionLines(lines, "## Màn chơi");
  if (levels && countLevelsListed(levels) < 3) {
    problems.push("## Màn chơi must list at least 3 levels");
  }
  const criteria = sectionLines(lines, "## Tiêu chí nghiệm thu");
  if (criteria) {
    const tableLines = criteria.filter((line) => line.trim().startsWith("|"));
    const isSeparator = (line: string): boolean => /^\|[\s:|-]+\|?$/.test(line.trim());
    const separatorIndex = tableLines.findIndex(isSeparator);
    const rows = separatorIndex >= 0 ? tableLines.slice(separatorIndex + 1) : tableLines;
    if (rows.length === 0) {
      problems.push("## Tiêu chí nghiệm thu must contain an acceptance table with AC ids");
    }
    for (const row of rows) {
      if (!/\bAC\d+\b/.test(row)) problems.push(`acceptance row without an AC id: ${row.trim()}`);
    }
  }
  return problems;
}

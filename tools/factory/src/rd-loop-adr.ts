import type { DocsIssue } from "./docs-check.ts";
import { relativeLinks, sectionTitles, sectionsOf, type MarkdownLink } from "./markdown.ts";

/**
 * ADR rules of the factory R&D loop (`factory/README.md`, section "Quyết định là ADR"):
 * name and title agree, required sections exist, the status matches the catalog, and every
 * reason in the grounding table is evidence, a constraint or our own reasoning, with a
 * confidence no stronger than that evidence allows.
 */

export const DECISIONS_README = "factory/decisions/README.md";
const ADR_FILE = /^factory\/decisions\/(adr-[^/]+\.md)$/;
const ADR_NAME = /^adr-(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const ADR_SECTIONS = [
  "Đọc nhanh",
  "Bối cảnh",
  "Căn cứ",
  "Phương án đã xét",
  "Quyết định",
  "Hệ quả",
  "Xem lại khi",
];
const STATUS_LINE = /^Ngày: \d{4}-\d{2}-\d{2}\. Trạng thái: (đề xuất|đã chấp nhận)\b/m;
const CATALOG_ROW =
  /^\|\s*\[ADR-(\d{3})\]\(([^)\s]+)\)\s*\|[^|]*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|$/;
const DELETED_ROW = /^\|\s*ADR-(\d{3})\s*\|/;
const GROUND_ROW = /^\|\s*C(\d+)\s*\|[^|]*\|([^|]*)\|\s*([^|]+?)\s*\|$/;
const OPTION_ROW = /^\|\s*[A-Z]\.[^|]*\|([^|]*)\|([^|]*)\|\s*([^|]+?)\s*\|$/;
const GROUND_CODE = /\bC(\d+)\b/g;
const STRENGTH: Record<string, number> = { thấp: 0, vừa: 1, cao: 2, "ràng buộc": 3 };
const REASONING = "Suy luận của ta";
const CONSTRAINT = "Ràng buộc:";

/** A link that points at one finding: a raw source, an experiment's learning card, an incident or archived evidence. */
export function isFindingLink(link: MarkdownLink): boolean {
  const { resolved, anchor } = link;
  if (/^factory\/raw\/[a-z0-9-]+\.md$/.test(resolved)) return anchor !== "";
  if (/^factory\/versions\/v\d+\.\d+\/experiments\/[a-z0-9-]+\.md$/.test(resolved)) {
    return anchor === "thẻ-học";
  }
  if (/^factory\/versions\/v\d+\.\d+\/logs\/incidents\.md$/.test(resolved)) return anchor !== "";
  if (resolved.startsWith("factory/archive/")) {
    return anchor !== "" || resolved.endsWith("/logs/incidents.md");
  }
  return false;
}

/** ADR numbers in the deleted table of the catalog. */
export function deletedAdrs(catalog: string): Set<string> {
  const numbers = new Set<string>();
  for (const line of catalog.split("\n")) {
    const match = DELETED_ROW.exec(line);
    if (match !== null) numbers.add(match[1] ?? "");
  }
  return numbers;
}

interface CatalogRow {
  link: string;
  weakest: string;
  status: string;
}

function catalogRows(catalog: string): Map<string, CatalogRow> {
  const rows = new Map<string, CatalogRow>();
  for (const line of catalog.split("\n")) {
    const match = CATALOG_ROW.exec(line);
    if (match === null) continue;
    rows.set(match[1] ?? "", {
      link: match[2] ?? "",
      weakest: (match[3] ?? "").toLowerCase(),
      status: (match[4] ?? "").toLowerCase(),
    });
  }
  return rows;
}

/** The strongest confidence an evidence cell allows, or an error message. */
function allowedStrength(file: string, line: string, evidence: string): number | string {
  if (evidence.includes(REASONING)) return STRENGTH.thấp ?? 0;
  const links = relativeLinks(file, evidence);
  if (evidence.trim().startsWith(CONSTRAINT)) {
    return links.length > 0 ? (STRENGTH["ràng buộc"] ?? 3) : `constraint without a link: ${line}`;
  }
  if (links.some((link) => link.anchor === "thẻ-học" && isFindingLink(link)))
    return STRENGTH.cao ?? 2;
  if (links.some((link) => link.resolved === "factory/answers.md" && link.anchor !== "")) {
    return STRENGTH.vừa ?? 1;
  }
  if (links.some(isFindingLink)) return STRENGTH.thấp ?? 0;
  return `evidence is not a finding, an answer, "${CONSTRAINT}" or "${REASONING}": ${line}`;
}

function codesIn(cell: string): string[] {
  return [...cell.matchAll(GROUND_CODE)].map((match) => match[1] ?? "");
}

function checkGrounds(file: string, text: string, row: CatalogRow | undefined): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const report = (message: string): void => {
    issues.push({ file, message });
  };
  const strengths = new Map<string, number>();
  const grounds = sectionsOf(text, "## ").find((s) => s.title.endsWith("Căn cứ"))?.lines ?? [];
  for (const line of grounds) {
    const match = GROUND_ROW.exec(line);
    if (match === null) continue;
    const confidence = STRENGTH[(match[3] ?? "").toLowerCase()];
    const allowed = allowedStrength(file, line, match[2] ?? "");
    if (typeof allowed === "string") report(allowed);
    else if (confidence === undefined)
      report(`unknown confidence "${match[3] ?? ""}" in C${match[1] ?? ""}`);
    else if (confidence > allowed)
      report(`C${match[1] ?? ""} claims more confidence than its evidence allows`);
    strengths.set(match[1] ?? "", confidence ?? 0);
  }
  if (strengths.size === 0) report('grounding table has no "C1" row');
  const options =
    sectionsOf(text, "## ").find((s) => s.title.endsWith("Phương án đã xét"))?.lines ?? [];
  for (const line of options) {
    const match = OPTION_ROW.exec(line);
    if (match === null) continue;
    const result = match[3] ?? "";
    const cell = result.includes("Chọn")
      ? match[1]
      : result.includes("Loại")
        ? match[2]
        : undefined;
    if (cell !== undefined && codesIn(cell).length === 0) {
      report(`option row cites no reason code: ${line}`);
    }
    for (const code of codesIn(`${match[1] ?? ""}${match[2] ?? ""}`)) {
      if (!strengths.has(code)) report(`option row cites undefined C${code}`);
    }
  }
  const conclusion = options.find((line) => line.startsWith("**Kết luận:**"));
  if (conclusion === undefined) {
    report('"Phương án đã xét" has no "**Kết luận:**" line');
    return issues;
  }
  const cited = codesIn(conclusion);
  if (cited.length === 0) report("conclusion cites no reason code");
  for (const code of cited) if (!strengths.has(code)) report(`conclusion cites undefined C${code}`);
  const weakest = Math.min(...cited.map((code) => strengths.get(code) ?? 0));
  const name = Object.entries(STRENGTH).find(([, value]) => value === weakest)?.[0];
  if (row !== undefined && cited.length > 0 && row.weakest !== name) {
    report(
      `catalog says weakest ground "${row.weakest}" but the conclusion rests on "${name ?? ""}"`,
    );
  }
  return issues;
}

/** Every ADR rule over the loop's decision files and their catalog. */
export function checkDecisions(texts: ReadonlyMap<string, string>): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const catalog = texts.get(DECISIONS_README);
  if (catalog === undefined) return [{ file: DECISIONS_README, message: "is missing" }];
  const rows = catalogRows(catalog);
  const deleted = deletedAdrs(catalog);
  const files = new Set<string>();
  for (const [file, text] of texts) {
    const name = ADR_FILE.exec(file)?.[1];
    if (name === undefined) continue;
    const report = (message: string): void => {
      issues.push({ file, message });
    };
    const number = ADR_NAME.exec(name)?.[1];
    if (number === undefined) {
      report("ADR file name must be adr-NNN-<slug>.md");
      continue;
    }
    files.add(number);
    if (!text.startsWith(`# ADR-${number}: `)) report(`title must start with "# ADR-${number}: "`);
    const titles = sectionTitles(text, "## ");
    for (const section of ADR_SECTIONS) {
      if (!titles.includes(section)) report(`missing section "${section}"`);
    }
    const status = STATUS_LINE.exec(text)?.[1];
    const row = rows.get(number);
    if (status === undefined)
      report('status line must be "Ngày: YYYY-MM-DD. Trạng thái: đề xuất|đã chấp nhận ..."');
    if (row === undefined) report(`ADR-${number} has no row in ${DECISIONS_README}`);
    else if (status !== undefined && row.status !== status) {
      report(`status "${status}" does not match the catalog "${row.status}"`);
    }
    if (deleted.has(number)) report(`ADR-${number} is listed as deleted but still has a file`);
    issues.push(...checkGrounds(file, text, row));
  }
  for (const number of rows.keys()) {
    if (!files.has(number))
      issues.push({ file: DECISIONS_README, message: `ADR-${number} row has no file` });
  }
  return issues;
}

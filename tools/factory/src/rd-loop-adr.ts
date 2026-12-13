import type { DocsIssue } from "./docs-check.ts";
import { sectionTitles, type MarkdownLink } from "./markdown.ts";

/**
 * ADR rules of the factory R&D loop (`factory/README.md`, section "Quyết định là ADR").
 *
 * The body follows Matt Pocock's ADR format, adapted to this repo: the ADR keeps the
 * factory location (`factory/decisions/adr-NNN-<slug>.md`), its `ADR-NNN` title and the
 * loop's one-line date/status metadata, and the body is one decision paragraph of 1-3
 * sentences (context, decision, why) plus only the optional sections "Phương án đã xét"
 * (considered options worth remembering) and "Hệ quả" (non-obvious consequences).
 * The catalog status must match the status line.
 */

export const DECISIONS_README = "factory/decisions/README.md";
const ADR_FILE = /^factory\/decisions\/(adr-[^/]+\.md)$/;
const ADR_NAME = /^adr-(\d{3})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/;
const OPTIONAL_SECTIONS = ["Phương án đã xét", "Hệ quả"];
const STATUS_LINE = /^Ngày: \d{4}-\d{2}-\d{2}\. Trạng thái: (đề xuất|đã chấp nhận)\b/m;
const STATUS_TEXT = /^Ngày: \d{4}-\d{2}-\d{2}\. Trạng thái:/;
const CATALOG_ROW = /^\|\s*\[ADR-(\d{3})\]\(([^)\s]+)\)\s*\|[^|]*\|\s*([^|]+?)\s*\|$/;
const DELETED_ROW = /^\|\s*ADR-(\d{3})\s*\|/;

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
  status: string;
}

function catalogRows(catalog: string): Map<string, CatalogRow> {
  const rows = new Map<string, CatalogRow>();
  for (const line of catalog.split("\n")) {
    const match = CATALOG_ROW.exec(line);
    if (match === null) continue;
    rows.set(match[1] ?? "", {
      link: match[2] ?? "",
      status: (match[3] ?? "").toLowerCase(),
    });
  }
  return rows;
}

function checkFormat(file: string, text: string, report: (message: string) => void): void {
  for (const title of sectionTitles(text, "## ")) {
    if (!OPTIONAL_SECTIONS.includes(title)) {
      report(`section "${title}" is not part of the ADR format`);
    }
  }
  const lines = text.split("\n");
  const firstSection = lines.findIndex((line) => line.startsWith("## "));
  const body = (firstSection === -1 ? lines.slice(1) : lines.slice(1, firstSection)).filter(
    (line) => line.trim() !== "" && !STATUS_TEXT.test(line),
  );
  if (body.length === 0) report("ADR has no decision paragraph");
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
    checkFormat(file, text, report);
    const status = STATUS_LINE.exec(text)?.[1];
    const row = rows.get(number);
    if (status === undefined)
      report('status line must be "Ngày: YYYY-MM-DD. Trạng thái: đề xuất|đã chấp nhận ..."');
    if (row === undefined) report(`ADR-${number} has no row in ${DECISIONS_README}`);
    else if (status !== undefined && row.status !== status) {
      report(`status "${status}" does not match the catalog "${row.status}"`);
    }
    if (deleted.has(number)) report(`ADR-${number} is listed as deleted but still has a file`);
  }
  for (const number of rows.keys()) {
    if (!files.has(number))
      issues.push({ file: DECISIONS_README, message: `ADR-${number} row has no file` });
  }
  return issues;
}

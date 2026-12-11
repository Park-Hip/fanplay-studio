import type { DocsIssue } from "./docs-check.ts";
import { headingAnchors, proseOf, relativeLinks, sectionTitles, sectionsOf } from "./markdown.ts";
import { checkDecisions, DECISIONS_README, deletedAdrs, isFindingLink } from "./rd-loop-adr.ts";

/**
 * Rules of the factory R&D loop in `factory/README.md`, over every loop document: `factory/`
 * except the frozen `archive/` and the operating `runbooks/`.
 * A rule is added only when it catches a mistake that really happened.
 */

const QUESTIONS = "factory/questions.md";
const ANSWERS = "factory/answers.md";
const META_LINE = /^Ngày: \d{4}-\d{2}-\d{2}\. Trạng thái: \S/;
const ENTRY_FILE =
  /^factory\/(factory\.md|questions\.md|decisions\/README\.md|versions\/v\d+\.\d+\/plan\.md)$/;
const MAX_ENTRY_LINES = 150;
const EM_DASH = "\u2014";
const QUESTION_ROW = /^\|\s*Q-(\d{3}) \([^)]+\)\s*\|(?:[^|]*\|){2}\s*([^|]+?)\s*\|/;
const QUESTION_STATES = new Set(["Mở", "Đang tìm hiểu", "Có hướng", "Đã đo", "Bỏ"]);
const ANSWER_LINES = ["Trả lời:", "Trạng thái:", "Đã tìm hiểu:", "Còn mở:", "Trong factory:"];
const MIN_FINDINGS_PER_CLAIM = 2;
const SPIKE_FILE = /^factory\/raw\/(?!README\.md$)[^/]+\.md$/;
const EXPERIMENT_FILE = /^factory\/versions\/v\d+\.\d+\/experiments\/[^/]+\.md$/;
const REVIEW_FILE = /^factory\/versions\/v\d+\.\d+\/review\.md$/;
const TEST_CARD = ["Ta tin rằng:", "Ta kiểm bằng:", "Ta đo:", "Đúng nếu:"];
const LEARNING_CARD = ["Ta đã thấy:", "Ta học được:", "Vì vậy ta sẽ:"];
const REVIEW_SECTIONS = [
  "Đọc nhanh",
  "Quyết định đã đổi",
  "Đã làm và đã đo",
  "Chuyển sang vòng sau",
  "Sửa vòng R&D",
];
const ADR_LINK = /^factory\/decisions\/adr-\d{3}-[a-z0-9-]+\.md$/;

/** True for documents the R&D loop governs. */
export function isLoopFile(file: string): boolean {
  return file.startsWith("factory/") && !/^factory\/(archive|runbooks)\//.test(file);
}

function missingLines(lines: readonly string[], prefixes: readonly string[]): string[] {
  return prefixes.filter((prefix) => !lines.some((line) => line.startsWith(prefix)));
}

function checkWriting(file: string, text: string): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const lines = text.split("\n");
  if (text.includes(EM_DASH)) issues.push({ file, message: "uses an em dash; use a plain dash" });
  const meta = lines.slice(1).find((line) => line.trim() !== "");
  if (!(lines[0] ?? "").startsWith("# ") || meta === undefined || !META_LINE.test(meta)) {
    issues.push({
      file,
      message: 'title must be followed by "Ngày: YYYY-MM-DD. Trạng thái: <câu>."',
    });
  }
  const length = text.endsWith("\n") ? lines.length - 1 : lines.length;
  if (ENTRY_FILE.test(file) && length > MAX_ENTRY_LINES) {
    issues.push({
      file,
      message: `entry file has ${String(length)} lines; the limit is ${String(MAX_ENTRY_LINES)}`,
    });
  }
  return issues;
}

function checkAnchors(file: string, text: string, texts: ReadonlyMap<string, string>): DocsIssue[] {
  const issues: DocsIssue[] = [];
  for (const link of relativeLinks(file, text)) {
    const target = texts.get(link.resolved);
    if (link.anchor === "" || target === undefined || !link.resolved.endsWith(".md")) continue;
    if (!headingAnchors(target).has(link.anchor)) {
      issues.push({ file, message: `link "${link.target}" names a heading that does not exist` });
    }
  }
  return issues;
}

/** Question codes in the catalog, with their state. */
function questionCatalog(texts: ReadonlyMap<string, string>): Map<string, string> {
  const catalog = new Map<string, string>();
  for (const line of (texts.get(QUESTIONS) ?? "").split("\n")) {
    const match = QUESTION_ROW.exec(line);
    if (match !== null) catalog.set(match[1] ?? "", match[2] ?? "");
  }
  return catalog;
}

function checkCodes(
  texts: ReadonlyMap<string, string>,
  questions: Map<string, string>,
): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const deleted = deletedAdrs(texts.get(DECISIONS_README) ?? "");
  const adrExists = (number: string): boolean =>
    deleted.has(number) ||
    [...texts.keys()].some((file) =>
      new RegExp(`^factory/(archive/)?decisions/adr-${number}-[^/]+\\.md$`).test(file),
    );
  for (const [file, text] of texts) {
    if (!isLoopFile(file)) continue;
    const prose = proseOf(text);
    for (const [, number = ""] of prose.matchAll(/\bQ-(\d{3})\b/g)) {
      if (!questions.has(number))
        issues.push({ file, message: `Q-${number} is not in ${QUESTIONS}` });
    }
    for (const [, number = ""] of prose.matchAll(/\bADR-(\d{3})\b/g)) {
      if (!adrExists(number))
        issues.push({ file, message: `ADR-${number} has no file and is not deleted` });
    }
  }
  return [...new Map(issues.map((issue) => [`${issue.file}|${issue.message}`, issue])).values()];
}

function checkQuestionsAndAnswers(
  texts: ReadonlyMap<string, string>,
  questions: Map<string, string>,
): DocsIssue[] {
  const issues: DocsIssue[] = [];
  if (questions.size === 0) return [{ file: QUESTIONS, message: "has no question rows" }];
  for (const [number, state] of questions) {
    if (!QUESTION_STATES.has(state))
      issues.push({ file: QUESTIONS, message: `Q-${number} has unknown state "${state}"` });
  }
  const answers = texts.get(ANSWERS);
  if (answers === undefined) return [...issues, { file: ANSWERS, message: "is missing" }];
  const sections = sectionsOf(answers, "## ");
  for (const number of questions.keys()) {
    const section = sections.find((s) => s.title.startsWith(`Q-${number} `));
    if (section === undefined) {
      issues.push({ file: ANSWERS, message: `has no "## Q-${number}" section` });
      continue;
    }
    for (const prefix of missingLines(section.lines, ANSWER_LINES)) {
      issues.push({ file: ANSWERS, message: `Q-${number} section lacks a "${prefix}" line` });
    }
  }
  for (const claim of sectionsOf(answers, "### ")) {
    const findings = relativeLinks(ANSWERS, claim.lines.join("\n")).filter(isFindingLink);
    if (new Set(findings.map((l) => `${l.resolved}#${l.anchor}`)).size < MIN_FINDINGS_PER_CLAIM) {
      issues.push({
        file: ANSWERS,
        message: `claim "${claim.title}" links fewer than ${String(MIN_FINDINGS_PER_CLAIM)} findings`,
      });
    }
  }
  return issues;
}

function checkSpike(file: string, text: string): DocsIssue[] {
  if (/^Ngày: \S+ Trạng thái: đóng băng\b/m.test(text)) return [];
  const lines = text.split("\n");
  const issues = missingLines(lines, ["Câu hỏi:", "Hạn giờ:", "Điều kiện dừng:"]).map((prefix) => ({
    file,
    message: `spike lacks a "${prefix}" line`,
  }));
  const unlock = lines.find((line) => line.startsWith("Quyết định mở khóa:")) ?? "";
  if (!relativeLinks(file, unlock).some((link) => ADR_LINK.test(link.resolved))) {
    issues.push({ file, message: 'spike needs "Quyết định mở khóa:" with a link to an ADR' });
  }
  const timebox = lines.find((line) => line.startsWith("Hạn giờ:"));
  if (timebox !== undefined && !/(?<!\p{L})\d+ giờ(?!\p{L})/u.test(timebox)) {
    issues.push({ file, message: 'spike "Hạn giờ:" must name a number of hours' });
  }
  return issues;
}

function checkExperiment(file: string, text: string): DocsIssue[] {
  const sections = sectionsOf(text, "## ");
  const test = sections.find((s) => s.title === "Thẻ thử");
  if (test === undefined) return [{ file, message: 'experiment has no "## Thẻ thử"' }];
  const issues = missingLines(test.lines, TEST_CARD).map((p) => ({
    file,
    message: `test card lacks "${p}"`,
  }));
  const learning = sections.find((s) => s.title === "Thẻ học");
  if (learning === undefined) return issues;
  issues.push(
    ...missingLines(learning.lines, LEARNING_CARD).map((p) => ({
      file,
      message: `learning card lacks "${p}"`,
    })),
  );
  const decision = learning.lines.find((line) => line.startsWith("Vì vậy ta sẽ:")) ?? "";
  if (!relativeLinks(file, decision).some((link) => ADR_LINK.test(link.resolved))) {
    issues.push({ file, message: '"Vì vậy ta sẽ:" must link to an ADR' });
  }
  return issues;
}

/** Every rule of the R&D loop; `texts` holds all checked Markdown files by repo-relative path. */
export function checkRdLoop(texts: ReadonlyMap<string, string>): DocsIssue[] {
  const issues: DocsIssue[] = [];
  const questions = questionCatalog(texts);
  for (const [file, text] of texts) {
    if (!isLoopFile(file)) continue;
    issues.push(...checkWriting(file, text), ...checkAnchors(file, text, texts));
    if (SPIKE_FILE.test(file)) issues.push(...checkSpike(file, text));
    if (EXPERIMENT_FILE.test(file)) issues.push(...checkExperiment(file, text));
    if (REVIEW_FILE.test(file)) {
      const titles = sectionTitles(text, "## ");
      for (const s of REVIEW_SECTIONS)
        if (!titles.includes(s)) issues.push({ file, message: `review lacks "## ${s}"` });
    }
  }
  issues.push(...checkCodes(texts, questions), ...checkQuestionsAndAnswers(texts, questions));
  issues.push(...checkDecisions(texts));
  return issues;
}

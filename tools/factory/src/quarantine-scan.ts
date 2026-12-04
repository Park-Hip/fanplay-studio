import {
  QUARANTINE_FORMAT_EXAMPLE,
  validateQuarantineDescription,
  type ParsedQuarantineFile,
  type QuarantineEntry,
  type QuarantineViolation,
} from "./quarantine-parse.ts";
import { tokenizeSource, type SourceToken } from "./quarantine-tokens.ts";

function findMatching(
  tokens: readonly SourceToken[],
  openIdx: number,
  openCh: string,
  closeCh: string,
): number {
  let depth = 0;
  for (let i = openIdx; i < tokens.length; i += 1) {
    const t = tokens[i];
    if (t?.kind === "punct" && t.value === openCh) depth += 1;
    else if (t?.kind === "punct" && t.value === closeCh) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function readAnnotationObj(tokens: readonly SourceToken[], objStart: number, objEnd: number) {
  let type: string | null = null;
  let description: string | null = null;
  let inner = 0;
  for (let k = objStart + 1; k < objEnd; k += 1) {
    const kt = tokens[k];
    if (!kt) continue;
    if (kt.kind === "punct" && (kt.value === "{" || kt.value === "[")) inner += 1;
    else if (kt.kind === "punct" && (kt.value === "}" || kt.value === "]")) inner -= 1;
    else if (inner === 0 && (kt.kind === "ident" || kt.kind === "string")) {
      if (tokens[k + 1]?.kind === "punct" && tokens[k + 1]?.value === ":") {
        const vt = tokens[k + 2];
        if (kt.value === "type" && vt?.kind === "string") type = vt.value;
        if (kt.value === "description" && vt?.kind === "string") description = vt.value;
      }
    }
  }
  return { type, description };
}

function parseDetailsObject(tokens: readonly SourceToken[], startIdx: number, endIdx: number) {
  const tags: string[] = [];
  const annotations: { type: string | null; description: string | null }[] = [];
  let depth = 0;
  for (let i = startIdx + 1; i < endIdx; i += 1) {
    const tok = tokens[i];
    if (!tok) continue;
    if (tok.kind === "punct" && (tok.value === "{" || tok.value === "[" || tok.value === "(")) {
      depth += 1;
      continue;
    }
    if (tok.kind === "punct" && (tok.value === "}" || tok.value === "]" || tok.value === ")")) {
      depth -= 1;
      continue;
    }
    if (depth !== 0 || !(tok.kind === "ident" || tok.kind === "string")) continue;
    if (tokens[i + 1]?.kind !== "punct" || tokens[i + 1]?.value !== ":") continue;
    const valTok = tokens[i + 2];
    if (tok.value === "tag" && valTok) {
      if (valTok.kind === "string") tags.push(valTok.value);
      else if (valTok.kind === "punct" && valTok.value === "[") {
        const closeArr = findMatching(tokens, i + 2, "[", "]");
        if (closeArr > i + 2) {
          for (let j = i + 3; j < closeArr; j += 1) {
            const item = tokens[j];
            if (item?.kind === "string") tags.push(item.value);
          }
          i = closeArr;
        }
      }
    } else if (tok.value === "annotation" && valTok?.kind === "punct") {
      if (valTok.value === "{") {
        const closeObj = findMatching(tokens, i + 2, "{", "}");
        if (closeObj > i + 2) {
          annotations.push(readAnnotationObj(tokens, i + 2, closeObj));
          i = closeObj;
        }
      } else if (valTok.value === "[") {
        const closeArr = findMatching(tokens, i + 2, "[", "]");
        if (closeArr > i + 2) {
          for (let j = i + 3; j < closeArr; j += 1) {
            if (tokens[j]?.kind === "punct" && tokens[j]?.value === "{") {
              const closeObj = findMatching(tokens, j, "{", "}");
              if (closeObj > j) {
                annotations.push(readAnnotationObj(tokens, j, closeObj));
                j = closeObj;
              }
            }
          }
          i = closeArr;
        }
      }
    }
  }
  return { tags, annotations };
}

export function scanQuarantineSource(
  source: string,
  file: string,
  today: string,
): ParsedQuarantineFile {
  const tokens = tokenizeSource(source);
  const consumed = new Set<number>();
  const entries: QuarantineEntry[] = [];
  const violations: QuarantineViolation[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const prev = i > 0 ? tokens[i - 1] : undefined;
    const [current, open, titleTok, comma] = tokens.slice(i, i + 4);
    if (
      current?.kind !== "ident" ||
      current.value !== "test" ||
      (prev?.kind === "punct" && prev.value === ".") ||
      (prev?.kind === "ident" && prev.value === "function") ||
      open?.kind !== "punct" ||
      open.value !== "(" ||
      titleTok?.kind !== "string" ||
      comma?.kind !== "punct" ||
      comma.value !== ","
    ) {
      continue;
    }
    const title = titleTok.value;
    if (title.includes("@quarantine")) {
      consumed.add(i + 2);
      violations.push({
        file,
        line: titleTok.line,
        title,
        reason: `Do not put @quarantine inside the test title (renaming titles triggers the deleted-test gate). Use ${QUARANTINE_FORMAT_EXAMPLE}.`,
      });
    }
    const detailsStart = i + 4;
    const detailsTok = tokens[detailsStart];
    if (detailsTok?.kind !== "punct" || detailsTok.value !== "{") continue;
    const detailsEnd = findMatching(tokens, detailsStart, "{", "}");
    if (detailsEnd < 0) continue;

    const { tags, annotations } = parseDetailsObject(tokens, detailsStart, detailsEnd);
    const hasQuarantineTag = tags.includes("@quarantine");
    const quarantineAnns = annotations.filter((a) => a.type === "quarantine");
    if (!hasQuarantineTag && quarantineAnns.length === 0) continue;

    for (let idx = detailsStart; idx <= detailsEnd; idx += 1) consumed.add(idx);
    if (!hasQuarantineTag) {
      violations.push({
        file,
        line: current.line,
        title,
        reason:
          'Quarantine annotation is missing `tag: "@quarantine"` (Playwright `--grep @quarantine` will not match it).',
      });
      continue;
    }
    const desc = quarantineAnns.length === 1 ? (quarantineAnns[0]?.description ?? null) : null;
    if (desc === null) {
      violations.push({
        file,
        line: current.line,
        title,
        reason: `Missing mandatory quarantine annotation metadata. Expected ${QUARANTINE_FORMAT_EXAMPLE}.`,
      });
      continue;
    }
    const validated = validateQuarantineDescription(desc, today);
    if (typeof validated === "string") {
      violations.push({ file, line: current.line, title, reason: validated });
    } else {
      entries.push({ file, line: current.line, title, ...validated });
    }
  }

  for (let i = 0; i < tokens.length; i += 1) {
    if (consumed.has(i)) continue;
    const tok = tokens[i];
    if (
      tok &&
      (tok.kind === "string" || tok.kind === "other") &&
      tok.value.includes("@quarantine")
    ) {
      violations.push({
        file,
        line: tok.line,
        title: null,
        reason: `Invalid @quarantine usage. Only individual test() calls with mandatory metadata may use @quarantine: ${QUARANTINE_FORMAT_EXAMPLE}.`,
      });
    }
  }
  return { entries, violations };
}

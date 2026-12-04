export interface SourceToken {
  kind: "ident" | "punct" | "string" | "other";
  value: string;
  line: number;
}

const REGEX_KEYWORDS = new Set([
  "await",
  "case",
  "delete",
  "in",
  "instanceof",
  "new",
  "of",
  "return",
  "throw",
  "typeof",
  "void",
  "yield",
]);

const ESCAPES: Record<string, string> = { n: "\n", r: "\r", t: "\t" };

function countNewlines(text: string): number {
  let count = 0;
  for (const ch of text) if (ch === "\n") count += 1;
  return count;
}

function canStartRegex(prev: SourceToken | undefined): boolean {
  if (!prev) return true;
  if (prev.kind === "string" || prev.kind === "other") return false;
  if (prev.kind === "ident") return REGEX_KEYWORDS.has(prev.value);
  return prev.value !== ")" && prev.value !== "]" && prev.value !== "}";
}

function trySkipRegex(source: string, start: number): number | null {
  let index = start + 1;
  let inClass = false;
  while (index < source.length) {
    const ch = source[index];
    if (ch === "\n" || ch === "\r") return null;
    if (ch === "\\") {
      const esc = source[index + 1];
      if (esc === undefined || esc === "\n" || esc === "\r") return null;
      index += 2;
      continue;
    }
    if (ch === "[") inClass = true;
    else if (ch === "]") inClass = false;
    else if (ch === "/" && !inClass) {
      index += 1;
      while (index < source.length && /[a-z]/i.test(source[index] ?? "")) index += 1;
      return index;
    }
    index += 1;
  }
  return null;
}

function scanChunk(
  source: string,
  start: number,
  startLine: number,
  tokens: SourceToken[],
  stopAtBrace: boolean,
): { index: number; line: number } {
  let index = start;
  let line = startLine;
  let depth = 0;
  while (index < source.length) {
    const ch = source[index] ?? "";
    const next = source[index + 1] ?? "";
    if (ch === "\n") {
      line += 1;
      index += 1;
    } else if (/\s/.test(ch)) {
      index += 1;
    } else if (ch === "/" && next === "/") {
      const end = source.indexOf("\n", index + 2);
      index = end < 0 ? source.length : end;
    } else if (ch === "/" && next === "*") {
      const end = source.indexOf("*/", index + 2);
      const slice = end < 0 ? source.slice(index) : source.slice(index, end + 2);
      line += countNewlines(slice);
      index = end < 0 ? source.length : end + 2;
    } else if (ch === "'" || ch === '"') {
      const tokLine = line;
      let val = "";
      index += 1;
      while (index < source.length && source[index] !== ch && source[index] !== "\n") {
        if (source[index] === "\\") {
          const esc = source[index + 1] ?? "";
          if (esc === "\n") line += 1;
          val += ESCAPES[esc] ?? esc;
          index += 2;
        } else {
          val += source[index] ?? "";
          index += 1;
        }
      }
      if (source[index] === ch) index += 1;
      tokens.push({ kind: "string", value: val, line: tokLine });
    } else if (ch === "`") {
      const tokLine = line;
      let val = "";
      let interpolated = false;
      const tplStart = index;
      index += 1;
      while (index < source.length) {
        const cur = source[index] ?? "";
        if (cur === "`") {
          index += 1;
          break;
        }
        if (cur === "\\") {
          const esc = source[index + 1] ?? "";
          if (esc === "\n") line += 1;
          val += ESCAPES[esc] ?? esc;
          index += 2;
        } else if (cur === "$" && source[index + 1] === "{") {
          interpolated = true;
          const inner = scanChunk(source, index + 2, line, [], true);
          index = inner.index;
          line = inner.line;
        } else {
          if (cur === "\n") line += 1;
          val += cur;
          index += 1;
        }
      }
      tokens.push({
        kind: interpolated ? "other" : "string",
        value: interpolated ? source.slice(tplStart, index) : val,
        line: tokLine,
      });
    } else if (ch === "/" && canStartRegex(tokens.at(-1))) {
      const regexEnd = trySkipRegex(source, index);
      tokens.push(
        regexEnd === null
          ? { kind: "punct", value: "/", line }
          : { kind: "other", value: source.slice(index, regexEnd), line },
      );
      index = regexEnd ?? index + 1;
    } else if (/[A-Za-z_$]/.test(ch)) {
      let end = index + 1;
      while (end < source.length && /[A-Za-z0-9_$]/.test(source[end] ?? "")) end += 1;
      tokens.push({ kind: "ident", value: source.slice(index, end), line });
      index = end;
    } else {
      if (stopAtBrace && ch === "{") depth += 1;
      if (stopAtBrace && ch === "}") {
        if (depth === 0) return { index: index + 1, line };
        depth -= 1;
      }
      tokens.push({ kind: "punct", value: ch, line });
      index += 1;
    }
  }
  return { index, line };
}

export function tokenizeSource(source: string): SourceToken[] {
  const tokens: SourceToken[] = [];
  scanChunk(source, 0, 1, tokens, false);
  return tokens;
}

interface Token {
  kind: "ident" | "punct" | "other" | "string";
  value: string;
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

function readEscape(source: string, slash: number): { char: string; next: number } {
  const next = source[slash + 1];
  if (next === undefined) return { char: "", next: slash + 1 };
  if (next === "\r" && source[slash + 2] === "\n") return { char: "", next: slash + 3 };
  if (next === "\n" || next === "\r") return { char: "", next: slash + 2 };
  if (next in ESCAPES) return { char: ESCAPES[next] ?? next, next: slash + 2 };
  if (next === "x") {
    const hex = /^[0-9a-fA-F]{2}/.exec(source.slice(slash + 2))?.[0];
    if (hex) return { char: String.fromCharCode(Number.parseInt(hex, 16)), next: slash + 4 };
  }
  if (next === "u") {
    const braced = /^\{([0-9a-fA-F]+)\}/.exec(source.slice(slash + 2));
    if (braced?.[1]) {
      return {
        char: String.fromCodePoint(Number.parseInt(braced[1], 16)),
        next: slash + 2 + braced[0].length,
      };
    }
    const hex = /^[0-9a-fA-F]{4}/.exec(source.slice(slash + 2))?.[0];
    if (hex) return { char: String.fromCharCode(Number.parseInt(hex, 16)), next: slash + 6 };
  }
  return { char: next, next: slash + 2 };
}

function canStartRegex(prev: Token | undefined): boolean {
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

function scanCode(source: string, start: number, tokens: Token[], stopAtBrace: boolean): number {
  let index = start;
  let depth = 0;
  while (index < source.length) {
    const ch = source[index] ?? "";
    const next = source[index + 1] ?? "";
    if (/\s/.test(ch)) index += 1;
    else if (ch === "/" && next === "/") {
      index = source.indexOf("\n", index + 2);
      if (index < 0) return source.length;
    } else if (ch === "/" && next === "*") {
      const end = source.indexOf("*/", index + 2);
      index = end < 0 ? source.length : end + 2;
    } else if (ch === "'" || ch === '"') {
      let value = "";
      index += 1;
      while (index < source.length && source[index] !== ch && source[index] !== "\n") {
        if (source[index] === "\\") {
          const esc = readEscape(source, index);
          value += esc.char;
          index = esc.next;
        } else {
          value += source[index] ?? "";
          index += 1;
        }
      }
      if (source[index] === ch) index += 1;
      tokens.push({ kind: "string", value });
    } else if (ch === "`") {
      const tpl = readTemplate(source, index);
      tokens.push(tpl.token);
      index = tpl.next;
    } else if (ch === "/" && canStartRegex(tokens.at(-1))) {
      const regexEnd = trySkipRegex(source, index);
      tokens.push(regexEnd === null ? { kind: "punct", value: "/" } : { kind: "other", value: "" });
      index = regexEnd ?? index + 1;
    } else if (/[A-Za-z_$]/.test(ch)) {
      let end = index + 1;
      while (end < source.length && /[A-Za-z0-9_$]/.test(source[end] ?? "")) end += 1;
      tokens.push({ kind: "ident", value: source.slice(index, end) });
      index = end;
    } else if (/\d/.test(ch)) {
      let end = index + 1;
      while (end < source.length && /[A-Za-z0-9_.]/.test(source[end] ?? "")) end += 1;
      tokens.push({ kind: "other", value: source.slice(index, end) });
      index = end;
    } else {
      if (stopAtBrace && ch === "{") depth += 1;
      if (stopAtBrace && ch === "}") {
        if (depth === 0) return index + 1;
        depth -= 1;
      }
      tokens.push({ kind: "punct", value: ch });
      index += 1;
    }
  }
  return index;
}

function readTemplate(source: string, start: number): { token: Token; next: number } {
  let value = "";
  let interpolated = false;
  let index = start + 1;
  while (index < source.length) {
    const ch = source[index] ?? "";
    if (ch === "`") {
      return {
        token: interpolated ? { kind: "other", value: "" } : { kind: "string", value },
        next: index + 1,
      };
    }
    if (ch === "\\") {
      const esc = readEscape(source, index);
      value += esc.char;
      index = esc.next;
    } else if (ch === "$" && source[index + 1] === "{") {
      interpolated = true;
      index = scanCode(source, index + 2, [], true);
    } else if (ch === "\r") {
      index += source[index + 1] === "\n" ? 2 : 1;
      value += "\n";
    } else {
      value += ch;
      index += 1;
    }
  }
  return { token: { kind: "other", value: "" }, next: index };
}

export function extractTestTitles(source: string): string[] {
  const tokens: Token[] = [];
  scanCode(source, 0, tokens, false);
  const titles: string[] = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const prev = i > 0 ? tokens[i - 1] : undefined;
    const [current, open, title, after] = tokens.slice(i, i + 4);
    if (
      current?.kind === "ident" &&
      current.value === "test" &&
      !(prev?.kind === "punct" && prev.value === ".") &&
      !(prev?.kind === "ident" && prev.value === "function") &&
      open?.kind === "punct" &&
      open.value === "(" &&
      title?.kind === "string" &&
      after?.kind === "punct" &&
      after.value === ","
    ) {
      titles.push(title.value);
    }
  }
  return titles;
}

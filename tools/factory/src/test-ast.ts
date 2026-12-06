import ts from "typescript";

const FORBIDDEN_MODIFIERS = new Set(["skip", "fixme", "only"]);
const E2E_CONFIG_NAMES = new Set(["e2eConfig", "__FANPLAY_E2E__", "E2EConfig"]);
const DEBUG_STATE_NAMES = new Set(["DebugState", "__fanplay", "__FANPLAY_DEBUG__"]);
const ESLINT_DISABLE_RE = /\beslint-disable(?:-(?:next-)?line)?\b/;

export interface ForbiddenConstruct {
  label: string;
  line: number;
}

export interface ScanForbiddenOptions {
  isE2eFile: boolean;
  fileName?: string | undefined;
  requireLine?: number | undefined;
}

function memberName(node: ts.Node): string | null {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression)) {
    return node.argumentExpression.text;
  }
  return null;
}

function receiverChain(
  node: ts.Node,
  testAliases: ReadonlySet<string>,
  describeAliases: ReadonlyMap<string, string>,
): string | null {
  if (ts.isParenthesizedExpression(node)) {
    return receiverChain(node.expression, testAliases, describeAliases);
  }
  if (ts.isIdentifier(node)) {
    if (testAliases.has(node.text)) return "test";
    return describeAliases.get(node.text) ?? null;
  }
  const prop = memberName(node);
  if (!prop) return null;
  if (!ts.isPropertyAccessExpression(node) && !ts.isElementAccessExpression(node)) return null;
  const base = receiverChain(node.expression, testAliases, describeAliases);
  if (base === "test" && prop === "describe") return "test.describe";
  if (
    (base === "describe" || base === "test.describe") &&
    (prop === "parallel" || prop === "serial")
  ) {
    return `${base}.${prop}`;
  }
  return null;
}

function collectAliases(sf: ts.SourceFile): {
  testAliases: Set<string>;
  describeAliases: Map<string, string>;
} {
  const testAliases = new Set(["test"]);
  const describeAliases = new Map<string, string>([["describe", "describe"]]);
  const walk = (node: ts.Node): void => {
    if (ts.isVariableDeclaration(node) && node.initializer) {
      const chain = receiverChain(node.initializer, testAliases, describeAliases);
      if (ts.isIdentifier(node.name)) {
        if (chain === "test") testAliases.add(node.name.text);
        else if (chain === "describe" || chain === "test.describe") {
          describeAliases.set(node.name.text, chain);
        }
      } else if (ts.isObjectBindingPattern(node.name) && chain === "test") {
        for (const el of node.name.elements) {
          const prop =
            el.propertyName && ts.isIdentifier(el.propertyName)
              ? el.propertyName.text
              : ts.isIdentifier(el.name)
                ? el.name.text
                : null;
          if (prop === "describe" && ts.isIdentifier(el.name)) {
            describeAliases.set(
              el.name.text,
              el.name.text === "describe" ? "describe" : "test.describe",
            );
          }
        }
      }
    }
    ts.forEachChild(node, walk);
  };
  walk(sf);
  return { testAliases, describeAliases };
}

function containsIdentifier(node: ts.Node, names: ReadonlySet<string>): boolean {
  let found = false;
  const walk = (current: ts.Node): void => {
    if (found) return;
    if (ts.isIdentifier(current) && names.has(current.text)) {
      found = true;
      return;
    }
    ts.forEachChild(current, walk);
  };
  walk(node);
  return found;
}

function isConstAssertion(typeNode: ts.TypeNode): boolean {
  return (
    ts.isTypeReferenceNode(typeNode) &&
    ts.isIdentifier(typeNode.typeName) &&
    typeNode.typeName.text === "const"
  );
}

function collectLiteralSpans(sf: ts.SourceFile): readonly [number, number][] {
  const spans: [number, number][] = [];
  const walk = (node: ts.Node): void => {
    if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isRegularExpressionLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      spans.push([node.getStart(sf), node.getEnd()]);
    }
    ts.forEachChild(node, walk);
  };
  walk(sf);
  return spans;
}

export function findForbiddenInSource(
  source: string,
  options: ScanForbiddenOptions,
): ForbiddenConstruct | null {
  const sf = ts.createSourceFile(
    options.fileName ?? "check.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS,
  );
  const { testAliases, describeAliases } = collectAliases(sf);
  const lineOf = (pos: number): number => sf.getLineAndCharacterOfPosition(pos).line + 1;
  const matchesLine = (start: number, end: number): boolean => {
    if (options.requireLine === undefined) return true;
    const startLine = lineOf(start);
    const endLine = lineOf(Math.max(start, end - 1));
    return startLine <= options.requireLine && options.requireLine <= endLine;
  };

  const literalSpans = collectLiteralSpans(sf);
  const inLiteral = (idx: number): boolean => literalSpans.some(([s, e]) => idx >= s && idx < e);

  let idx = 0;
  while (idx < source.length) {
    if (!inLiteral(idx) && source[idx] === "/" && source[idx + 1] === "/") {
      const newline = source.indexOf("\n", idx + 2);
      const commentEnd = newline < 0 ? source.length : newline;
      const match = ESLINT_DISABLE_RE.exec(source.slice(idx, commentEnd));
      if (match && matchesLine(idx, commentEnd)) {
        return { label: match[0], line: lineOf(idx) };
      }
      idx = commentEnd + 1;
      continue;
    }
    if (!inLiteral(idx) && source[idx] === "/" && source[idx + 1] === "*") {
      const close = source.indexOf("*/", idx + 2);
      const commentEnd = close < 0 ? source.length : close + 2;
      const match = ESLINT_DISABLE_RE.exec(source.slice(idx, commentEnd));
      if (match && matchesLine(idx, commentEnd)) {
        return { label: match[0], line: lineOf(idx) };
      }
      idx = commentEnd;
      continue;
    }
    idx += 1;
  }

  let hit: ForbiddenConstruct | null = null;
  const visit = (node: ts.Node): void => {
    if (hit) return;
    const start = node.getStart(sf);
    const end = node.getEnd();

    if (ts.isPropertyAccessExpression(node) || ts.isElementAccessExpression(node)) {
      const prop = memberName(node);
      if (prop && FORBIDDEN_MODIFIERS.has(prop)) {
        const recv = receiverChain(node.expression, testAliases, describeAliases);
        if (recv && matchesLine(start, end)) {
          hit = { label: `${recv}.${prop}`, line: lineOf(start) };
          return;
        }
      }
    }

    if (options.isE2eFile && ts.isCallExpression(node)) {
      const prop = memberName(node.expression);
      if (prop === "waitForTimeout" && matchesLine(start, end)) {
        hit = { label: "waitForTimeout", line: lineOf(start) };
        return;
      }
    }

    if (
      (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) &&
      !isConstAssertion(node.type) &&
      matchesLine(start, end)
    ) {
      if (
        containsIdentifier(node.expression, E2E_CONFIG_NAMES) ||
        containsIdentifier(node.type, E2E_CONFIG_NAMES)
      ) {
        hit = { label: "e2eConfig type cast", line: lineOf(start) };
        return;
      }
      if (
        containsIdentifier(node.expression, DEBUG_STATE_NAMES) ||
        containsIdentifier(node.type, DEBUG_STATE_NAMES)
      ) {
        hit = { label: "DebugState type cast", line: lineOf(start) };
        return;
      }
    }

    if (ts.isIntersectionTypeNode(node) && matchesLine(start, end)) {
      for (const member of node.types) {
        if (ts.isTypeReferenceNode(member) && ts.isIdentifier(member.typeName)) {
          if (member.typeName.text === "E2EConfig") {
            hit = { label: "e2eConfig type cast", line: lineOf(start) };
            return;
          }
          if (member.typeName.text === "DebugState") {
            hit = { label: "DebugState type cast", line: lineOf(start) };
            return;
          }
        }
      }
    }

    ts.forEachChild(node, visit);
  };
  visit(sf);
  return hit;
}

export function extractTestTitles(source: string, fileName = "spec.ts"): string[] {
  const sf = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const { testAliases, describeAliases } = collectAliases(sf);
  const titles: string[] = [];

  const visit = (node: ts.Node): void => {
    if (ts.isCallExpression(node)) {
      if (
        ts.isPropertyAccessExpression(node.expression) ||
        ts.isElementAccessExpression(node.expression)
      ) {
        const prop = memberName(node.expression);
        if (prop === "skip" || prop === "fixme") {
          const recv = receiverChain(node.expression.expression, testAliases, describeAliases);
          if (recv) return;
        }
      }
      if (
        ts.isIdentifier(node.expression) &&
        testAliases.has(node.expression.text) &&
        node.arguments.length >= 2
      ) {
        const firstArg = node.arguments[0];
        if (firstArg && ts.isStringLiteralLike(firstArg)) {
          titles.push(firstArg.text);
        }
        return;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  return titles;
}

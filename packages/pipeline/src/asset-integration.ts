import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { checkVisualContract, type VisualContractResult } from "./visual-contract.ts";

export interface AssetIntegrationResult {
  present: boolean;
  problems: string[];

  requiredIds: string[];

  referencedIds: string[];
  contract: VisualContractResult;
}

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".mts", ".js", ".jsx", ".mjs", ".cjs"]);
const GENERATED_PATH = /^(?:public\/)?generated\/([a-z0-9]+(?:-[a-z0-9]+)*)\.png$/;
const MANIFEST_REFERENCE = "public/generated/manifest.json";

interface SourceFacts {
  literals: Set<string>;

  textureKeyLiterals: Set<string>;
  generatedKeys: Set<string>;

  pathIds: Set<string>;
  hasManifestSource: boolean;
  hasManifestDrivenLoad: boolean;
  problems: string[];
}

function emptyFacts(): SourceFacts {
  return {
    literals: new Set(),
    textureKeyLiterals: new Set(),
    generatedKeys: new Set(),
    pathIds: new Set(),
    hasManifestSource: false,
    hasManifestDrivenLoad: false,
    problems: [],
  };
}

function collectSourceFiles(gameDir: string): string[] {
  const root = path.join(gameDir, "src");
  if (!existsSync(root)) return [];
  const files: string[] = [];
  const walk = (dir: string): void => {
    const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile() && SOURCE_EXTENSIONS.has(path.extname(entry.name))) files.push(full);
    }
  };
  walk(root);
  return files;
}

function stringLiteralValue(node: ts.Node | undefined): string | undefined {
  if (node && (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))) {
    return node.text;
  }
  return undefined;
}

function propertyName(node: ts.Node): string | undefined {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node)) return stringLiteralValue(node.argumentExpression);
  return undefined;
}

function chainTailName(node: ts.Node): string | undefined {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isIdentifier(node)) return node.text;
  return undefined;
}

function containsIdAccess(node: ts.Node): boolean {
  if (ts.isPropertyAccessExpression(node) && node.name.text === "id") return true;
  let found = false;
  node.forEachChild((child) => {
    if (!found) found = containsIdAccess(child);
  });
  return found;
}

function analyzeCall(node: ts.CallExpression, facts: SourceFacts): void {
  const callee = node.expression;
  const name = propertyName(callee);
  if (name === undefined) return;
  const objectTail =
    ts.isPropertyAccessExpression(callee) || ts.isElementAccessExpression(callee)
      ? chainTailName(callee.expression)
      : undefined;
  const firstArg = node.arguments[0];
  const firstLiteral = stringLiteralValue(firstArg);

  if (
    ts.isPropertyAccessExpression(callee) &&
    ts.isMetaProperty(callee.expression) &&
    name === "glob" &&
    firstLiteral?.includes(MANIFEST_REFERENCE)
  ) {
    facts.hasManifestSource = true;
    return;
  }

  if (
    firstLiteral !== undefined &&
    (name === "generateTexture" ||
      name === "addCanvas" ||
      name === "createCanvas" ||
      name === "addImage")
  ) {
    facts.generatedKeys.add(firstLiteral);
    return;
  }

  if (name === "image" && objectTail === "load") {
    if (firstLiteral !== undefined) facts.textureKeyLiterals.add(firstLiteral);
    else if (firstArg && containsIdAccess(firstArg)) facts.hasManifestDrivenLoad = true;
    return;
  }

  if ((name === "image" || name === "sprite") && objectTail === "add") {
    const key = stringLiteralValue(node.arguments[2]);
    if (key !== undefined) facts.textureKeyLiterals.add(key);
    return;
  }

  if (
    name === "image" &&
    objectTail === "make" &&
    firstArg &&
    ts.isObjectLiteralExpression(firstArg)
  ) {
    for (const property of firstArg.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const keyName = ts.isIdentifier(property.name)
        ? property.name.text
        : stringLiteralValue(property.name);
      if (keyName !== "key") continue;
      const key = stringLiteralValue(property.initializer);
      if (key !== undefined) facts.textureKeyLiterals.add(key);
    }
    return;
  }

  if (name === "exists" && objectTail === "textures" && firstLiteral !== undefined) {
    facts.textureKeyLiterals.add(firstLiteral);
  }
}

function scriptKindFor(fileName: string): ts.ScriptKind {
  if (fileName.endsWith(".tsx") || fileName.endsWith(".jsx")) return ts.ScriptKind.TSX;
  if (/\.(?:js|mjs|cjs)$/.test(fileName)) return ts.ScriptKind.JS;
  return ts.ScriptKind.TS;
}

function collectIntoFacts(
  text: string,
  fileName: string,
  relative: string,
  facts: SourceFacts,
): void {
  const sourceFile = ts.createSourceFile(
    fileName,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindFor(fileName),
  );
  const diagnostics = (sourceFile as { parseDiagnostics?: readonly ts.DiagnosticWithLocation[] })
    .parseDiagnostics;
  if (diagnostics && diagnostics.length > 0) {
    const first = diagnostics[0];
    const message = first
      ? ts.flattenDiagnosticMessageText(first.messageText, " ")
      : "syntax error";
    facts.problems.push(`${relative} does not parse: ${message}`);
    return;
  }
  const visit = (node: ts.Node): void => {
    const literal = stringLiteralValue(node);
    if (literal !== undefined) {
      facts.literals.add(literal);
      const generated = GENERATED_PATH.exec(literal);
      if (generated?.[1]) facts.pathIds.add(generated[1]);
    }
    if (
      ts.isImportDeclaration(node) &&
      ts.isStringLiteral(node.moduleSpecifier) &&
      node.moduleSpecifier.text.includes(MANIFEST_REFERENCE)
    ) {
      facts.hasManifestSource = true;
    }
    if (ts.isCallExpression(node)) analyzeCall(node, facts);
    node.forEachChild(visit);
  };
  visit(sourceFile);
}

function collectFactsFromFile(gameDir: string, file: string, facts: SourceFacts): void {
  const relative = path.relative(gameDir, file).split(path.sep).join("/");
  collectIntoFacts(readFileSync(file, "utf8"), file, relative, facts);
}

export function collectSourceFacts(sourceText: string, fileName = "scene.ts"): SourceFacts {
  const facts = emptyFacts();
  collectIntoFacts(sourceText, fileName, fileName, facts);
  return facts;
}

export async function checkAssetIntegration(gameDir: string): Promise<AssetIntegrationResult> {
  const contract = await checkVisualContract(gameDir);
  const base: AssetIntegrationResult = {
    present: contract.present,
    problems: [...contract.problems],
    requiredIds: [],
    referencedIds: [],
    contract,
  };
  if (!contract.present || !contract.plan || !contract.manifest) return base;

  const manifestIds = new Set(contract.manifest.assets.map((asset) => asset.id));
  const requiredIds = contract.plan.assets
    .filter((asset) => asset.required)
    .map((asset) => asset.id);
  base.requiredIds = requiredIds;

  const facts = emptyFacts();
  for (const file of collectSourceFiles(gameDir)) collectFactsFromFile(gameDir, file, facts);
  base.problems.push(...facts.problems);

  const referenced = new Set<string>();
  for (const id of manifestIds) {
    if (facts.literals.has(id) || facts.pathIds.has(id)) referenced.add(id);
  }
  const manifestDriven = facts.hasManifestSource && facts.hasManifestDrivenLoad;
  if (manifestDriven) for (const id of manifestIds) referenced.add(id);
  base.referencedIds = [...referenced].sort((a, b) => a.localeCompare(b));

  for (const id of requiredIds) {
    if (!referenced.has(id)) {
      base.problems.push(
        `required asset ${id} is not referenced in src/ (no id literal, generated path, or manifest-driven loader use)`,
      );
    }
  }
  for (const key of [...facts.textureKeyLiterals].sort((a, b) => a.localeCompare(b))) {
    if (key.length === 0 || key.startsWith("__") || key.includes("/")) continue;
    if (facts.generatedKeys.has(key)) continue;
    if (!manifestIds.has(key)) {
      base.problems.push(
        `src/ references texture key "${key}" which is not in the visual manifest`,
      );
    }
  }
  for (const id of [...facts.pathIds].sort((a, b) => a.localeCompare(b))) {
    if (!manifestIds.has(id)) {
      base.problems.push(`src/ references generated/${id}.png which is not in the visual manifest`);
    }
  }
  return base;
}

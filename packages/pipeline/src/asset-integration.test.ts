import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkAssetIntegration, collectSourceFacts } from "./asset-integration.ts";
import { VISUAL_MANIFEST_RELATIVE_PATH } from "./visual-contract.ts";
import {
  createVisualFixture,
  VISUAL_FIXTURE_ASSET_ID,
  VISUAL_FIXTURE_ASSET_PATH,
} from "./visual-fixture.ts";

const dirs: string[] = [];

function tempDir(prefix = "fanplay-assets-"): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function writeScene(dir: string, text: string): void {
  mkdirSync(path.join(dir, "src"), { recursive: true });
  writeFileSync(path.join(dir, "src", "scene.ts"), text);
}

async function fixtureGame(): Promise<string> {
  const dir = tempDir();
  await createVisualFixture(dir);
  return dir;
}

function joinLines(lines: string[]): string {
  return `${lines.join("\n")}\n`;
}

describe("collectSourceFacts", () => {
  it("counts code string literals but never comments, and does not treat interpolated templates as paths", () => {
    const facts = collectSourceFacts(
      joinLines([
        'const a = "pipe-source";',
        '// const b = "commented-id";',
        "/* pipe-source in a block comment */",
        'const url = `generated/${"pipe-source"}.png`;',
        "export { a, url };",
      ]),
    );
    expect(facts.literals.has("pipe-source")).toBe(true);
    expect(facts.literals.has("commented-id")).toBe(false);
    expect(facts.pathIds.has("pipe-source")).toBe(false);
  });
});

describe("checkAssetIntegration", () => {
  it("leaves a legacy game without plan or manifest unchecked", async () => {
    const dir = tempDir();
    const result = await checkAssetIntegration(dir);
    expect(result.present).toBe(false);
    expect(result.problems).toEqual([]);
  });

  it("accepts a literal loader reference to the required asset", async () => {
    const dir = await fixtureGame();
    writeScene(
      dir,
      joinLines([
        "export function queue(load: { image: (key: string, url: string) => void }): void {",
        '  load.image("pipe-source", "generated/pipe-source.png");',
        "}",
      ]),
    );
    const result = await checkAssetIntegration(dir);
    expect(result.problems).toEqual([]);
    expect(result.requiredIds).toEqual([VISUAL_FIXTURE_ASSET_ID]);
    expect(result.referencedIds).toEqual([VISUAL_FIXTURE_ASSET_ID]);
  });

  it("rejects a required asset mentioned only in comments", async () => {
    const dir = await fixtureGame();
    writeScene(
      dir,
      joinLines([
        '// load.image("pipe-source", "generated/pipe-source.png");',
        "/* the pipe-source asset belongs here */",
        'export const label = "level";',
      ]),
    );
    const result = await checkAssetIntegration(dir);
    expect(result.referencedIds).toEqual([]);
    expect(result.problems).toContain(
      "required asset pipe-source is not referenced in src/ (no id literal, generated path, or manifest-driven loader use)",
    );
  });

  it("accepts the manifest-driven loader pattern used by the template", async () => {
    const dir = await fixtureGame();
    writeScene(
      dir,
      joinLines([
        'const modules = import.meta.glob("../public/generated/manifest.json", { eager: true, import: "default" });',
        "export function queue(load, refs) {",
        "  for (const ref of refs) load.image(ref.id, ref.path);",
        "}",
        "export { modules };",
      ]),
    );
    const result = await checkAssetIntegration(dir);
    expect(result.problems).toEqual([]);
    expect(result.referencedIds).toEqual([VISUAL_FIXTURE_ASSET_ID]);
  });

  it("accepts a static manifest import driving the loader, but not a bare asset.id loop without the manifest", async () => {
    const imported = await fixtureGame();
    writeScene(
      imported,
      joinLines([
        'import manifest from "../public/generated/manifest.json";',
        "export function queue(load) {",
        "  for (const asset of manifest.assets) load.image(asset.id, asset.path);",
        "}",
      ]),
    );
    expect((await checkAssetIntegration(imported)).problems).toEqual([]);

    const bare = await fixtureGame();
    writeScene(
      bare,
      joinLines([
        "export function queue(load, refs) {",
        "  for (const ref of refs) load.image(ref.id, ref.path);",
        "}",
      ]),
    );
    const bareResult = await checkAssetIntegration(bare);
    expect(bareResult.problems.join("\n")).toContain(
      "required asset pipe-source is not referenced",
    );
  });

  it("blocks texture keys and generated paths the manifest does not declare", async () => {
    const dir = await fixtureGame();
    writeScene(
      dir,
      joinLines([
        "export function queue(load) {",
        '  load.image("missing-id", "generated/missing-id.png");',
        "}",
      ]),
    );
    const result = await checkAssetIntegration(dir);
    expect(result.problems).toContain(
      'src/ references texture key "missing-id" which is not in the visual manifest',
    );
    expect(result.problems).toContain(
      "src/ references generated/missing-id.png which is not in the visual manifest",
    );
    expect(result.problems.join("\n")).toContain("required asset pipe-source is not referenced");
  });

  it("recognises make.image key properties written as identifiers and as strings", async () => {
    const identifierKey = await fixtureGame();
    writeScene(
      identifierKey,
      joinLines(["export function show(make) {", '  make.image({ key: "missing-id" });', "}"]),
    );
    expect((await checkAssetIntegration(identifierKey)).problems).toContain(
      'src/ references texture key "missing-id" which is not in the visual manifest',
    );

    const stringKey = await fixtureGame();
    writeScene(
      stringKey,
      joinLines(["export function show(make) {", '  make.image({ "key": "pipe-source" });', "}"]),
    );
    expect((await checkAssetIntegration(stringKey)).problems).toEqual([]);
  });

  it("does not flag texture keys the game generates itself in code", async () => {
    const dir = await fixtureGame();
    writeScene(
      dir,
      joinLines([
        "export function queue(load, add, graphics) {",
        '  load.image("pipe-source", "generated/pipe-source.png");',
        '  add.image(0, 0, "my-glow");',
        '  graphics.generateTexture("my-glow", 4, 4);',
        "}",
      ]),
    );
    expect((await checkAssetIntegration(dir)).problems).toEqual([]);
  });

  it("surfaces contract failures before any build: missing file and wrong hash", async () => {
    const missing = await fixtureGame();
    writeScene(missing, 'export const label = "pipe-source";\n');
    rmSync(path.join(missing, VISUAL_FIXTURE_ASSET_PATH));
    expect((await checkAssetIntegration(missing)).problems).toContain(
      `assets pipe-source file is missing: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );

    const wrongHash = await fixtureGame();
    writeScene(wrongHash, 'export const label = "pipe-source";\n');
    const manifestPath = path.join(wrongHash, VISUAL_MANIFEST_RELATIVE_PATH);
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as {
      assets: { sha256: string }[];
    };
    const asset = manifest.assets[0];
    if (!asset) throw new Error("fixture manifest has no assets");
    asset.sha256 = "0".repeat(64);
    writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
    expect((await checkAssetIntegration(wrongHash)).problems).toContain(
      `assets pipe-source sha256 does not match the file bytes: ${VISUAL_FIXTURE_ASSET_PATH}`,
    );
  });

  it("fails closed when a source file does not parse", async () => {
    const dir = await fixtureGame();
    writeScene(dir, "export const broken = ;\n");
    const result = await checkAssetIntegration(dir);
    expect(result.problems.join("\n")).toContain("src/scene.ts does not parse");
  });
});

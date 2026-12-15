import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkAssetIntegration } from "./asset-integration.ts";
import { exec, quoteArg, tail } from "./exec.ts";
import { buildIdentity, sha256 } from "./hash.ts";
import { GENERATED_DIRS, ROOT, TEMPLATE_DIR } from "./paths.ts";
import { VISUAL_MANIFEST_RELATIVE_PATH } from "./visual-contract.ts";
import {
  createVisualFixture,
  VISUAL_FIXTURE_ASSET_ID,
  VISUAL_FIXTURE_ASSET_PATH,
} from "./visual-fixture.ts";

const dirs: string[] = [];

function tempDir(prefix = "fanplay-asset-game-"): string {
  const dir = mkdtempSync(path.join(tmpdir(), prefix));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

function joinLines(lines: string[]): string {
  return `${lines.join("\n")}\n`;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => {
        resolve(port);
      });
    });
  });
}

function findFiles(dir: string, name: string): string[] {
  if (!existsSync(dir)) return [];
  const found: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) found.push(...findFiles(full, name));
    else if (entry.isFile() && entry.name === name) found.push(full);
  }
  return found.sort((a, b) => a.localeCompare(b));
}

const PROJECTS = ["phone-portrait", "desktop-landscape", "square"] as const;

function projectOfShot(shot: string): string {
  const parent = path.basename(path.dirname(shot));
  const project = PROJECTS.find((candidate) => parent.includes(candidate));
  if (!project) throw new Error(`screenshot folder does not name a project: ${shot}`);
  return project;
}

const SERVE_DIST_SCRIPT = (port: number): string =>
  joinLines([
    'import { createServer } from "node:http";',
    'import { existsSync, readFileSync, statSync } from "node:fs";',
    'import path from "node:path";',
    'import { fileURLToPath } from "node:url";',
    'const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "dist");',
    'const prefix = "/fixture-game/";',
    "const types = {",
    '  ".html": "text/html",',
    '  ".js": "text/javascript",',
    '  ".css": "text/css",',
    '  ".png": "image/png",',
    '  ".json": "application/json",',
    "};",
    "createServer((request, response) => {",
    '  const url = new URL(request.url ?? "/", "http://127.0.0.1");',
    "  let pathname;",
    "  try { pathname = decodeURIComponent(url.pathname); } catch { pathname = url.pathname; }",
    '  if (pathname === "/" || pathname === "/fixture-game" || pathname === prefix) {',
    '    pathname = "/index.html";',
    "  } else if (pathname.startsWith(prefix)) {",
    "    pathname = `/${pathname.slice(prefix.length)}`;",
    "  } else {",
    '    response.writeHead(404).end("outside fixture prefix");',
    "    return;",
    "  }",
    '  if (pathname.endsWith("/favicon.ico")) {',
    '    response.writeHead(204).end("");',
    "    return;",
    "  }",
    '  const file = path.join(root, pathname.replace(/^\\//, ""));',
    "  if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {",
    '    response.writeHead(404).end("missing");',
    "    return;",
    "  }",
    '  response.writeHead(200, { "content-type": types[path.extname(file)] ?? "application/octet-stream" });',
    "  response.end(readFileSync(file));",
    `}).listen(${String(port)}, "127.0.0.1");`,
  ]);

interface PreparedFixture {
  readonly port: number;
  readonly gameDir: string;
  readonly sourcePng: string;
}

/**
 * Copies the real template into an independent temporary directory, links the already
 * installed dependencies, and writes the sharp-built visual fixture (#142) into the copy
 * only. The real template never receives fixture files, and no install runs in a test.
 * With `breakVisualAssets`, only the temporary copy is mutated so BootScene queues
 * nothing: the static gate still passes, but no browser request or display can happen.
 */
async function prepareBuiltFixture(options: {
  breakVisualAssets: boolean;
}): Promise<PreparedFixture> {
  const port = await freePort();
  const root = tempDir();
  const gameDir = path.join(root, "game");
  cpSync(TEMPLATE_DIR, gameDir, {
    recursive: true,
    filter: (file) =>
      !path
        .relative(TEMPLATE_DIR, file)
        .split(/[\\/]/)
        .some((segment) => GENERATED_DIRS.has(segment)),
  });
  symlinkSync(
    path.join(TEMPLATE_DIR, "node_modules"),
    path.join(gameDir, "node_modules"),
    "junction",
  );

  // Test fixture only: sharp-built pixels from the visual-contract ticket, written into
  // the temporary copy. This is not FLUX art and not a release proof.
  await createVisualFixture(gameDir);
  expect((await checkAssetIntegration(gameDir)).problems).toEqual([]);

  if (options.breakVisualAssets) {
    const bootPath = path.join(gameDir, "src", "scenes", "boot-scene.ts");
    const bootText = readFileSync(bootPath, "utf8");
    const brokenText = bootText.replace("queueManifestVisualAssets(this.load)", "[]");
    expect(brokenText).not.toBe(bootText);
    writeFileSync(bootPath, brokenText);
    // The manifest-driven pattern still exists in src/visual-assets.ts of the copy, so
    // the static gate passes; only the browser contract test can catch the missing use.
    expect((await checkAssetIntegration(gameDir)).problems).toEqual([]);
  }

  // Temp-copy-only path fixes: the real template keeps its locked configs untouched.
  const tsconfigPath = path.join(gameDir, "tsconfig.json");
  const tsconfig = JSON.parse(readFileSync(tsconfigPath, "utf8")) as Record<string, unknown>;
  tsconfig.extends = path.join(ROOT, "tsconfig.base.json").split(path.sep).join("/");
  writeFileSync(tsconfigPath, `${JSON.stringify(tsconfig, null, 2)}\n`);
  writeFileSync(path.join(gameDir, "serve-dist.mjs"), SERVE_DIST_SCRIPT(port));
  const serverScript = path.join(gameDir, "serve-dist.mjs").split(path.sep).join("/");
  const webServerCommand = `${quoteArg("node")} ${quoteArg(serverScript)}`;
  writeFileSync(
    path.join(gameDir, "playwright.config.ts"),
    joinLines([
      'import { createPlayablesConfig } from "@fanplay/playables-e2e";',
      `const config = createPlayablesConfig({ port: ${String(port)}, webServerCommand: ${JSON.stringify(webServerCommand)}, webServerTimeout: 30_000 });`,
      `export default { ...config, use: { ...config.use, baseURL: "http://127.0.0.1:${String(port)}/fixture-game/" } };`,
    ]),
  );

  const viteBin = path.join(gameDir, "node_modules", "vite", "bin", "vite.js");
  const build = await exec(process.execPath, [viteBin, "build"], {
    cwd: gameDir,
    timeoutMs: 120_000,
  });
  expect(build.code, tail(build)).toBe(0);

  const sourcePng = path.join(gameDir, VISUAL_FIXTURE_ASSET_PATH);
  const builtPng = path.join(gameDir, "dist", "generated", `${VISUAL_FIXTURE_ASSET_ID}.png`);
  expect(readFileSync(builtPng).equals(readFileSync(sourcePng))).toBe(true);
  const builtIndex = readFileSync(path.join(gameDir, "dist", "index.html"), "utf8");
  expect(builtIndex).not.toContain('href="/');
  expect(builtIndex).not.toContain('src="/');
  return { port, gameDir, sourcePng };
}

/**
 * Node-side HTTP proof for the subpath. This alone never proves browser use: the bad
 * fixture below passes this probe and still fails the browser contract test.
 */
async function httpProbe(prepared: PreparedFixture): Promise<void> {
  const probeServer = spawn(process.execPath, [path.join(prepared.gameDir, "serve-dist.mjs")], {
    cwd: prepared.gameDir,
    stdio: "ignore",
    windowsHide: true,
  });
  try {
    const origin = `http://127.0.0.1:${String(prepared.port)}`;
    const prefixed = `${origin}/fixture-game`;
    let pngBody: Buffer | undefined;
    for (let attempt = 0; attempt < 50 && !pngBody; attempt += 1) {
      try {
        const response = await fetch(`${prefixed}/generated/${VISUAL_FIXTURE_ASSET_ID}.png`);
        if (response.ok) pngBody = Buffer.from(await response.arrayBuffer());
      } catch {
        // Server not listening yet; retry until the deadline loop ends.
      }
      if (!pngBody) await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(pngBody?.equals(readFileSync(prepared.sourcePng))).toBe(true);
    const indexResponse = await fetch(`${prefixed}/`);
    expect(indexResponse.ok).toBe(true);
    expect(await indexResponse.text()).toContain("./assets/");
    const rootResponse = await fetch(`${origin}/generated/${VISUAL_FIXTURE_ASSET_ID}.png`);
    expect(rootResponse.status).toBe(404);
  } finally {
    probeServer.kill();
    await Promise.race([
      new Promise((resolve) => probeServer.once("exit", resolve)),
      new Promise((resolve) => setTimeout(resolve, 5_000)),
    ]);
  }
}

async function runPlaywright(
  prepared: PreparedFixture,
  specFiles: readonly string[],
  projects: readonly string[],
) {
  const playwrightCli = path.join(
    prepared.gameDir,
    "node_modules",
    "@playwright",
    "test",
    "cli.js",
  );
  const args = [
    playwrightCli,
    "test",
    ...specFiles,
    ...projects.map((project) => `--project=${project}`),
    "-g",
    "manifest",
  ];
  return exec(process.execPath, args, {
    cwd: prepared.gameDir,
    env: { ...process.env, CI: "1" },
    timeoutMs: 180_000,
  });
}

/**
 * Persists the durable evidence for this exact run before the temp copy is deleted:
 * screenshots per project, the fixture manifest, and a report naming the sharp-built
 * source and dist hashes. Supervisor opens these files, not the deleted temp output.
 */
async function persistEvidence(prepared: PreparedFixture): Promise<string> {
  const runId = randomUUID();
  const dest = path.join(ROOT, ".playtest", "asset-fixture-evidence", runId);
  mkdirSync(dest, { recursive: true });
  const screenshots: string[] = [];
  for (const shot of findFiles(
    path.join(prepared.gameDir, "test-results"),
    "manifest-assets.png",
  )) {
    const name = `${projectOfShot(shot)}-manifest-assets.png`;
    copyFileSync(shot, path.join(dest, name));
    screenshots.push(name);
  }
  for (const shot of findFiles(path.join(prepared.gameDir, "test-results"), "visual-assets.png")) {
    const name = `${projectOfShot(shot)}-visual-assets-gameplay.png`;
    copyFileSync(shot, path.join(dest, name));
    screenshots.push(name);
  }
  const manifestBytes = readFileSync(path.join(prepared.gameDir, VISUAL_MANIFEST_RELATIVE_PATH));
  writeFileSync(path.join(dest, "manifest.json"), manifestBytes);
  const identity = await buildIdentity(prepared.gameDir);
  const report = {
    fixture:
      "Sharp-generated test fixture from the visual-contract ticket. Not FLUX art and not a release proof.",
    runId,
    assetId: VISUAL_FIXTURE_ASSET_ID,
    servedPrefix: "/fixture-game/",
    sourceHash: identity.sourceHash,
    distHash: identity.distHash,
    buildDigest: identity.buildDigest,
    manifestSha256: sha256(manifestBytes),
    screenshots,
  };
  writeFileSync(path.join(dest, "report.json"), `${JSON.stringify(report, null, 2)}\n`);
  return dest;
}

describe("built fixture game (template copy in a temporary directory)", () => {
  it("loads and displays the sharp fixture PNG from the manifest under a subpath in all three viewports", async () => {
    const prepared = await prepareBuiltFixture({ breakVisualAssets: false });
    await httpProbe(prepared);

    const run = await runPlaywright(
      prepared,
      ["e2e/contract.spec.ts", "e2e/gameplay.spec.ts"],
      PROJECTS,
    );
    // Copy durable evidence before asserting on the run, so a failure still leaves
    // the screenshots and hashes of this exact run for the supervisor to open.
    const evidenceDir = await persistEvidence(prepared);
    expect(existsSync(path.join(evidenceDir, "report.json"))).toBe(true);
    expect(run.code, tail(run, 80)).toBe(0);

    for (const screenshotName of ["manifest-assets.png", "visual-assets.png"]) {
      const shots = findFiles(path.join(prepared.gameDir, "test-results"), screenshotName);
      expect(shots).toHaveLength(3);
      for (const shot of shots) {
        const bytes = readFileSync(shot);
        expect(bytes.length).toBeGreaterThan(0);
        expect([...bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
      }
      const shotDirs = shots.map((shot) => path.basename(path.dirname(shot))).join("\n");
      for (const project of PROJECTS) expect(shotDirs).toContain(project);
    }
  }, 240_000);

  it("fails the shared contract when the copy never queues or renders the manifest PNG", async () => {
    const prepared = await prepareBuiltFixture({ breakVisualAssets: true });
    // Node HTTP still serves the packaged file in this bad copy...
    await httpProbe(prepared);

    // ...but no browser request, loaded texture, or visible image can satisfy the
    // manifest-driven contract test, even though the static gate passed above.
    const run = await runPlaywright(prepared, ["e2e/contract.spec.ts"], ["desktop-landscape"]);
    const combined = `${run.stdout}\n${run.stderr}`;
    expect(run.code, tail(run, 80)).not.toBe(0);
    expect(combined).toContain("loads every manifest PNG asset in the browser and displays it");
    expect(combined).toContain(VISUAL_FIXTURE_ASSET_ID);
  }, 240_000);
});

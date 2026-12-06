import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ESLint } from "eslint";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ROOT } from "./workspace.ts";

const TEST_HOOKS_STUB = `export interface DebugState {
  readonly frame: number;
  readonly game: Readonly<Record<string, unknown>>;
}

export interface E2EConfig {
  roundSeconds?: number | undefined;
}

declare global {
  var __FANPLAY_E2E__: E2EConfig | undefined;
  var __FANPLAY_DEBUG__: DebugState | undefined;
  var __fanplaySave: unknown;
  var ytgame: unknown;
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __FANPLAY_DEBUG__?: DebugState;
    __fanplay?: DebugState;
    ytgame?: unknown;
  }
}

export const e2eConfig: E2EConfig | undefined = globalThis.__FANPLAY_E2E__;
`;

const E2E_PACKAGE_STUB = `export const test = () => undefined;\n`;

const GAME_TSCONFIG = `${JSON.stringify(
  {
    extends: "../../tsconfig.base.json",
    include: ["src", "e2e"],
  },
  null,
  2,
)}\n`;

const PKG_TSCONFIG = `${JSON.stringify(
  {
    extends: "../../tsconfig.base.json",
    include: ["src"],
  },
  null,
  2,
)}\n`;

let tempDir = "";
let eslint: ESLint;

async function writeStub(relPath: string, content = "export const stub = 1;\n"): Promise<void> {
  const fullPath = path.join(tempDir, relPath);
  await mkdir(path.dirname(fullPath), { recursive: true });
  await writeFile(fullPath, content, "utf8");
}

async function lintVirtual(relPath: string, code: string) {
  const [result] = await eslint.lintText(code, { filePath: path.join(tempDir, relPath) });
  if (!result) throw new Error(`No ESLint result returned for ${relPath}`);
  return {
    errorCount: result.errorCount + result.warningCount,
    ruleIds: result.messages.map((m) => m.ruleId),
    messages: result.messages.map((m) => `${m.ruleId ?? "eslint"}: ${m.message}`),
  };
}

function buildManyLinesModule(statementCount: number): string {
  const lines = Array.from(
    { length: statementCount },
    (_, index) => `export const item${index} = ${index};`,
  );
  return `${lines.join("\n")}\n`;
}

describe("factory ESLint rules (V03-5 & V03-10)", () => {
  beforeAll(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "factory-eslint-rules-"));
    const baseTsconfig = JSON.parse(
      await readFile(path.join(ROOT, "tsconfig.base.json"), "utf8"),
    ) as { compilerOptions: Record<string, unknown> };
    baseTsconfig.compilerOptions = {
      ...baseTsconfig.compilerOptions,
      paths: {
        "@fanplay/playables-kit/test-hooks": ["./packages/playables-kit/src/test-hooks.ts"],
        "@fanplay/playables-e2e": ["./packages/playables-e2e/src/index.ts"],
      },
    };
    await writeStub("tsconfig.base.json", `${JSON.stringify(baseTsconfig, null, 2)}\n`);
    await writeStub("packages/playables-kit/tsconfig.json", PKG_TSCONFIG);
    await writeStub("packages/playables-kit/src/test-hooks.ts", TEST_HOOKS_STUB);
    await writeStub("packages/playables-e2e/tsconfig.json", PKG_TSCONFIG);
    await writeStub("packages/playables-e2e/src/index.ts", E2E_PACKAGE_STUB);
    await writeStub("packages/playables-e2e/src/fixtures.ts");
    await writeStub("games/test-game/tsconfig.json", GAME_TSCONFIG);
    await writeStub("templates/test-template/tsconfig.json", GAME_TSCONFIG);
    await writeStub("games/test-game/src/test-hooks.ts");
    await writeStub("games/test-game/src/scenes/play-scene.ts");
    await writeStub("games/test-game/src/data/levels.ts");
    await writeStub("games/test-game/src/data/world-1/levels.ts");
    await writeStub("games/test-game/e2e/gameplay.spec.ts");
    await writeStub("templates/test-template/src/data/levels.ts");

    eslint = new ESLint({
      cwd: tempDir,
      overrideConfigFile: path.join(ROOT, "eslint.config.js"),
      overrideConfig: [
        {
          languageOptions: {
            parserOptions: {
              projectService: true,
              tsconfigRootDir: tempDir,
            },
          },
        },
      ],
    });
  }, 30_000);

  afterAll(async () => {
    if (tempDir) {
      await rm(tempDir, { recursive: true, force: true });
    }
  });

  it("allows @fanplay/playables-kit/test-hooks in game code while blocking @fanplay/playables-e2e and DebugState casts", async () => {
    const srcImport = 'import type { DebugState } from "@fanplay/playables-kit/test-hooks";\n';

    const srcCases = [
      `${srcImport}export const s = { frame: 0 } as DebugState;\n`,
      `${srcImport}export const s = { frame: 0 } as unknown as DebugState;\n`,
      `${srcImport}export const s = <DebugState>(<unknown>{ frame: 0 });\n`,
      "export const f = (window.__fanplay as { score?: number } | undefined)?.score ?? 0;\n",
    ];
    for (const code of srcCases) {
      const res = await lintVirtual("games/test-game/src/scenes/play-scene.ts", code);
      expect(res.ruleIds, code).toContain("no-restricted-syntax");
      expect(res.messages.join("\n")).toMatch(/DebugState/);
    }

    const e2eCases = [
      `${srcImport}export const s = ({ frame: 0, game: {} }) as DebugState;\n`,
      `${srcImport}export const s = ({ frame: 0 }) as unknown as DebugState;\n`,
      `${srcImport}export type HackState = DebugState & { extra: number };\n`,
    ];
    for (const code of e2eCases) {
      const res = await lintVirtual("games/test-game/e2e/gameplay.spec.ts", code);
      expect(res.ruleIds, code).toContain("no-restricted-syntax");
      expect(res.messages.join("\n")).toMatch(/DebugState/);
    }

    const validTypedState = `${srcImport}export const s: DebugState = { frame: 1, game: { score: 0 } };\n`;
    const clean = await lintVirtual("games/test-game/src/scenes/play-scene.ts", validTypedState);
    expect(clean.messages).toEqual([]);

    const forbiddenE2eImport = 'import { test } from "@fanplay/playables-e2e";\nexport { test };\n';
    const e2eImportInGame = await lintVirtual(
      "games/test-game/src/scenes/play-scene.ts",
      forbiddenE2eImport,
    );
    expect(e2eImportInGame.ruleIds).toContain("no-restricted-imports");

    const contractFixture = `${srcImport}export const parsed = JSON.parse("{}") as DebugState;\n`;
    const fixtureClean = await lintVirtual(
      "packages/playables-e2e/src/fixtures.ts",
      contractFixture,
    );
    expect(fixtureClean.messages).toEqual([]);
  }, 30_000);

  it("blocks window.*, self.* and globalThis.* Playables bypasses while keeping kit test-hooks clean", async () => {
    const windowAndGlobalExpressions = [
      'void window.fetch("https://example.com");',
      "export const Ctor = window.XMLHttpRequest;",
      "export const Ctor = window.WebSocket;",
      "export const Ctor = window.EventSource;",
      "export const store = window.localStorage;",
      "export const store = window.sessionStorage;",
      "export const store = window.indexedDB;",
      "export const fn = window.eval;",
      "export const Ctor = window.Worker;",
      "export const Ctor = window.SharedWorker;",
      "export const wasm = window.WebAssembly;",
      'void globalThis.fetch("https://example.com");',
      "export const Ctor = globalThis.XMLHttpRequest;",
      "export const Ctor = globalThis.WebSocket;",
      "export const Ctor = globalThis.EventSource;",
      "export const store = globalThis.localStorage;",
      "export const store = globalThis.sessionStorage;",
      "export const store = globalThis.indexedDB;",
      "export const fn = globalThis.eval;",
      "export const Ctor = globalThis.Worker;",
      "export const Ctor = globalThis.SharedWorker;",
      "export const wasm = globalThis.WebAssembly;",
      "export const sdk = globalThis.ytgame;",
      "export const winSdk = window.ytgame;",
      'void self.fetch("https://example.com");',
    ];

    for (const statement of windowAndGlobalExpressions) {
      const res = await lintVirtual("games/test-game/src/scenes/play-scene.ts", `${statement}\n`);
      expect(res.errorCount, statement).toBeGreaterThan(0);
      expect(res.ruleIds, statement).toContain("no-restricted-properties");
    }

    const dynamicGlobalBypasses = [
      "export const win = globalThis.window;\n",
      'const key = "fe" + "tch";\nexport const leak = (globalThis as Record<string, unknown>)[key];\n',
      "export const alias = globalThis;\n",
      "export const sneak = (window as unknown as { fetch: () => void }).fetch;\n",
    ];
    for (const snippet of dynamicGlobalBypasses) {
      const res = await lintVirtual("games/test-game/src/scenes/play-scene.ts", snippet);
      expect(res.ruleIds, snippet).toContain("no-restricted-syntax");
    }

    const validTestHooks = `${TEST_HOOKS_STUB}export const dbg = globalThis.__FANPLAY_DEBUG__;\nexport const sv = globalThis.__fanplaySave;\n`;
    const hooksClean = await lintVirtual(
      "packages/playables-kit/src/test-hooks.ts",
      validTestHooks,
    );
    expect(hooksClean.messages).toEqual([]);

    // A game cannot recreate its own src/test-hooks.ts to touch globalThis.__FANPLAY_*.
    const rogueGameHooks = await lintVirtual("games/test-game/src/test-hooks.ts", validTestHooks);
    expect(rogueGameHooks.ruleIds).toContain("no-restricted-syntax");

    const hooksViolation = `${TEST_HOOKS_STUB}void globalThis.fetch("https://example.com");\n`;
    const hooksBlocked = await lintVirtual(
      "packages/playables-kit/src/test-hooks.ts",
      hooksViolation,
    );
    expect(hooksBlocked.ruleIds).toContain("no-restricted-properties");
  }, 30_000);

  it("exempts src/data/** from max-lines: 250 while keeping max-lines on scenes and other game rules on data", async () => {
    const over250Lines = buildManyLinesModule(260);

    const gameDataRes = await lintVirtual("games/test-game/src/data/levels.ts", over250Lines);
    expect(gameDataRes.messages).toEqual([]);

    const nestedDataRes = await lintVirtual(
      "games/test-game/src/data/world-1/levels.ts",
      over250Lines,
    );
    expect(nestedDataRes.messages).toEqual([]);

    const templateDataRes = await lintVirtual(
      "templates/test-template/src/data/levels.ts",
      over250Lines,
    );
    expect(templateDataRes.messages).toEqual([]);

    const exactly250WithComments = `${Array.from({ length: 20 }, (_, i) => `// comment ${i}`).join("\n")}\n\n${buildManyLinesModule(250)}`;
    const sceneAtLimitRes = await lintVirtual(
      "games/test-game/src/scenes/play-scene.ts",
      exactly250WithComments,
    );
    expect(sceneAtLimitRes.messages).toEqual([]);

    const sceneRes = await lintVirtual(
      "games/test-game/src/scenes/play-scene.ts",
      buildManyLinesModule(251),
    );
    expect(sceneRes.ruleIds).toContain("max-lines");

    const dataWithNetworkCall = `${over250Lines}void window.fetch("https://example.com");\n`;
    const dataBlockedRes = await lintVirtual(
      "games/test-game/src/data/levels.ts",
      dataWithNetworkCall,
    );
    expect(dataBlockedRes.ruleIds).toContain("no-restricted-properties");
    expect(dataBlockedRes.ruleIds).not.toContain("max-lines");
  }, 30_000);
});

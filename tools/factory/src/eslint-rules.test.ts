import { copyFile, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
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
  var ytgame: unknown;
  interface Window {
    __FANPLAY_E2E__?: E2EConfig;
    __FANPLAY_DEBUG__?: DebugState;
    __fanplay?: DebugState;
    ytgame?: unknown;
  }
}

export const e2eConfig: E2EConfig | undefined = window.__FANPLAY_E2E__;
`;

const GAME_TSCONFIG = `${JSON.stringify(
  {
    extends: "../../tsconfig.base.json",
    include: ["src", "e2e"],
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

describe("factory ESLint rules (V03-5)", () => {
  beforeAll(async () => {
    tempDir = await mkdtemp(path.join(tmpdir(), "factory-eslint-rules-"));
    await copyFile(path.join(ROOT, "tsconfig.base.json"), path.join(tempDir, "tsconfig.base.json"));
    await writeStub("games/test-game/tsconfig.json", GAME_TSCONFIG);
    await writeStub("templates/test-template/tsconfig.json", GAME_TSCONFIG);
    await writeStub("games/test-game/src/test-hooks.ts", TEST_HOOKS_STUB);
    await writeStub("games/test-game/src/scenes/play-scene.ts");
    await writeStub("games/test-game/src/data/levels.ts");
    await writeStub("games/test-game/src/data/world-1/levels.ts");
    await writeStub("games/test-game/e2e/gameplay.spec.ts");
    await writeStub("games/test-game/e2e/fixtures.ts");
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

  it("blocks DebugState and __fanplay casts across game src and e2e specs", async () => {
    const srcImport = 'import type { DebugState } from "../test-hooks.ts";\n';
    const e2eImport = 'import type { DebugState } from "../src/test-hooks.ts";\n';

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
      `${e2eImport}export const s = ({ frame: 0, game: {} }) as DebugState;\n`,
      `${e2eImport}export const s = ({ frame: 0 }) as unknown as DebugState;\n`,
      `${e2eImport}export type HackState = DebugState & { extra: number };\n`,
    ];
    for (const code of e2eCases) {
      const res = await lintVirtual("games/test-game/e2e/gameplay.spec.ts", code);
      expect(res.ruleIds, code).toContain("no-restricted-syntax");
      expect(res.messages.join("\n")).toMatch(/DebugState/);
    }

    const validTypedState = `${srcImport}export const s: DebugState = { frame: 1, game: { score: 0 } };\n`;
    const clean = await lintVirtual("games/test-game/src/scenes/play-scene.ts", validTypedState);
    expect(clean.messages).toEqual([]);

    const contractFixture = `${e2eImport}export const parsed = JSON.parse("{}") as DebugState;\n`;
    const fixtureClean = await lintVirtual("games/test-game/e2e/fixtures.ts", contractFixture);
    expect(fixtureClean.messages).toEqual([]);
  }, 30_000);

  it("blocks window.*, self.* and globalThis.* Playables bypasses while keeping test-hooks clean", async () => {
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

    const validTestHooks = `${TEST_HOOKS_STUB}export const cfg = globalThis.__FANPLAY_E2E__;\nexport const dbg = globalThis.__FANPLAY_DEBUG__;\n`;
    const hooksClean = await lintVirtual("games/test-game/src/test-hooks.ts", validTestHooks);
    expect(hooksClean.messages).toEqual([]);

    const hooksViolation = `${TEST_HOOKS_STUB}void globalThis.fetch("https://example.com");\n`;
    const hooksBlocked = await lintVirtual("games/test-game/src/test-hooks.ts", hooksViolation);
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

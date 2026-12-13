import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Game code: every game made by the factory, and the template they start from. */
const GAME_SOURCES = ["games/*/src/**/*.ts", "templates/*/src/**/*.ts"];
/** Static game data (levels, questions, config tables): exempt from the 250-line cap (ADR-009). */
const GAME_DATA_SOURCES = ["games/*/src/data/**/*.ts", "templates/*/src/data/**/*.ts"];
const TEST_HOOK_SOURCES = ["packages/playables-kit/src/test-hooks.ts"];
const E2E_SOURCES = [
  "games/*/e2e/**/*.ts",
  "templates/*/e2e/**/*.ts",
  "packages/playables-e2e/src/**/*.ts",
];
const E2E_FIXTURE_SOURCES = ["packages/playables-e2e/src/fixtures.ts"];

const E2E_CONFIG_CAST_SELECTORS = [
  {
    selector: "TSAsExpression:has(Identifier[name=/^(e2eConfig|__FANPLAY_E2E__|E2EConfig)$/])",
    message:
      "Do not type-cast e2eConfig or E2EConfig. Pass typed game hooks via `game.open<MyHooks>({ hooks: { game: { ... } } })` and read them with `e2eNumber` / `e2eBoolean` / `e2eString` from `@fanplay/playables-kit/test-hooks`.",
  },
  {
    selector: "TSTypeAssertion:has(Identifier[name=/^(e2eConfig|__FANPLAY_E2E__|E2EConfig)$/])",
    message:
      "Do not type-cast e2eConfig or E2EConfig. Pass typed game hooks via `game.open<MyHooks>({ hooks: { game: { ... } } })` and read them with `e2eNumber` / `e2eBoolean` / `e2eString` from `@fanplay/playables-kit/test-hooks`.",
  },
  {
    selector: "TSIntersectionType:has(TSTypeReference Identifier[name='E2EConfig'])",
    message:
      "Do not intersect E2EConfig with ad-hoc fields. Declare a plain hooks interface and pass it as `E2EConfig<MyHooks>` / `game.open<MyHooks>({ hooks: { game: { ... } } })`.",
  },
];

const DEBUG_STATE_CAST_SELECTORS = [
  {
    selector: "TSAsExpression:has(Identifier[name=/^(__fanplay|__FANPLAY_DEBUG__|DebugState)$/])",
    message:
      "Do not type-cast DebugState or __fanplay. Expose typed state through `publishDebugState(...)` in game code and read gameplay fields via `await game.gameState<MyState>()` in E2E tests.",
  },
  {
    selector: "TSTypeAssertion:has(Identifier[name=/^(__fanplay|__FANPLAY_DEBUG__|DebugState)$/])",
    message:
      "Do not type-cast DebugState or __fanplay. Expose typed state through `publishDebugState(...)` in game code and read gameplay fields via `await game.gameState<MyState>()` in E2E tests.",
  },
  {
    selector: "TSIntersectionType:has(TSTypeReference Identifier[name='DebugState'])",
    message:
      "Do not intersect DebugState with ad-hoc fields. Expose game-specific fields under `DebugState.game` and read them via `await game.gameState<MyState>()`.",
  },
];

const E2E_CAST_SELECTORS = [...E2E_CONFIG_CAST_SELECTORS, ...DEBUG_STATE_CAST_SELECTORS];

const RESTRICTED_BROWSER_APIS = [
  {
    names: ["ytgame"],
    message: "Use the `kit` from src/kit.ts: it enforces the SDK call order and error handling.",
  },
  {
    names: ["localStorage", "sessionStorage"],
    message: "Playables only persists data through `kit.save` (ytgame.game.saveData).",
  },
  {
    names: ["indexedDB"],
    message: "Playables only persists data through `kit.save`.",
  },
  {
    names: ["fetch"],
    message: "Playables games may not make network requests. Bundle the asset.",
  },
  {
    names: ["XMLHttpRequest", "WebSocket", "EventSource"],
    message: "Playables games may not make network requests.",
  },
  {
    names: ["eval", "Function"],
    message: "Playables forbids eval and dynamic code.",
  },
  {
    names: ["Worker", "SharedWorker"],
    message: "Playables discourages workers and forbids dynamic code.",
  },
  {
    names: ["WebAssembly"],
    message: "Playables games may not use WebAssembly.",
  },
];

const RESTRICTED_API_NAME_PATTERN =
  "^(ytgame|localStorage|sessionStorage|indexedDB|fetch|XMLHttpRequest|WebSocket|EventSource|eval|Function|Worker|SharedWorker|WebAssembly)$";

const BASE_GAME_SYNTAX_SELECTORS = [
  {
    selector: "Literal[value='visibilitychange']",
    message: "Pause on `kit.lifecycle` pause events, never the Page Visibility API.",
  },
  {
    selector: "NewExpression[callee.name=/^(Worker|SharedWorker|Function)$/]",
    message: "Playables discourages workers and forbids dynamic code.",
  },
  {
    selector: "NewExpression[callee.property.name=/^(Worker|SharedWorker|Function)$/]",
    message: "Playables discourages workers and forbids dynamic code.",
  },
  {
    selector: "ImportExpression",
    message: "Dynamic import splits the bundle unpredictably. Import statically.",
  },
  {
    selector: `:matches(TSAsExpression, TSTypeAssertion):has(Identifier[name='globalThis'])`,
    message:
      "Do not type-cast `globalThis` in game code. Import bundled modules statically and access the Playables SDK through `kit` from `src/kit.ts`.",
  },
  {
    selector: `MemberExpression[property.name=/${RESTRICTED_API_NAME_PATTERN}/] > :matches(TSAsExpression, TSTypeAssertion).object:has(Identifier[name=/^(window|self|globalThis)$/])`,
    message:
      "Do not type-cast `window`, `self`, or `globalThis` to access restricted browser APIs.",
  },
  ...E2E_CAST_SELECTORS,
];

/**
 * Factory rules for game code. Each one encodes a YouTube Playables requirement or a review
 * comment that kept coming back, so bots get the feedback from lint instead of from a person.
 * The message says what to do instead; keep it that way when adding rules.
 */
const gameRules = {
  "no-restricted-globals": [
    "error",
    ...RESTRICTED_BROWSER_APIS.flatMap(({ names, message }) =>
      names.map((name) => ({ name, message })),
    ),
  ],
  "no-restricted-properties": [
    "error",
    {
      object: "navigator",
      property: "language",
      message: "Use `kit.language()`, which reads the player's YouTube language.",
    },
    {
      object: "navigator",
      property: "languages",
      message: "Use `kit.language()`, which reads the player's YouTube language.",
    },
    {
      object: "document",
      property: "hidden",
      message: "Pause on `kit.lifecycle` pause events, never the Page Visibility API.",
    },
    {
      object: "document",
      property: "visibilityState",
      message: "Pause on `kit.lifecycle` pause events, never the Page Visibility API.",
    },
    ...["window", "self", "globalThis"].flatMap((object) =>
      RESTRICTED_BROWSER_APIS.flatMap(({ names, message }) =>
        names.map((property) => ({ object, property, message })),
      ),
    ),
  ],
  "no-restricted-syntax": [
    "error",
    ...BASE_GAME_SYNTAX_SELECTORS,
    {
      selector: `MemberExpression[object.name='globalThis']:not([computed=false][property.name=/${RESTRICTED_API_NAME_PATTERN}/])`,
      message:
        "Do not access globals via `globalThis` in game code. Import bundled modules statically and access the Playables SDK through `kit` from `src/kit.ts`.",
    },
    {
      selector:
        "VariableDeclarator[init.name='globalThis'], AssignmentExpression[right.name='globalThis'], CallExpression > Identifier[name='globalThis']",
      message:
        "Do not alias or pass `globalThis` in game code. Import bundled modules statically and access the Playables SDK through `kit` from `src/kit.ts`.",
    },
  ],
  "no-restricted-imports": [
    "error",
    {
      patterns: [
        {
          group: ["@fanplay/game-*", "**/games/**", "../../*"],
          message: "A game is self-contained: it may not import another game or leave its folder.",
        },
        {
          group: [
            "@fanplay/readiness-check",
            "@fanplay/factory",
            "@fanplay/playables-e2e",
            "@playwright/*",
            "vitest",
          ],
          message: "Tooling is not part of the shipped game.",
        },
      ],
    },
  ],
  // Small files are cheap for an agent to read and safe to rewrite. Split by responsibility.
  "max-lines": ["error", { max: 250, skipBlankLines: true, skipComments: true }],
};

export default tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/node_modules/**",
      "**/playwright-report/**",
      "**/test-results/**",
      "**/.factory/**",
      "**/*.d.ts",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  ...tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: { ...globals.browser, ...globals.node },
    },
    rules: {
      "@typescript-eslint/restrict-template-expressions": ["error", { allowNumber: true }],
      "@typescript-eslint/consistent-type-imports": "error",
    },
  },
  {
    files: GAME_SOURCES,
    languageOptions: { globals: globals.browser },
    rules: gameRules,
  },
  {
    // Static game data (levels, questions, config tables) may exceed 250 lines (ADR-009); all other game rules stay active.
    files: GAME_DATA_SOURCES,
    rules: {
      "max-lines": "off",
    },
  },
  {
    // Shared test-hooks module in playables-kit ships in game bundles: enforce game browser rules
    // while allowing it to read/publish `__FANPLAY_*` / `__fanplay*` hooks on `globalThis`.
    files: TEST_HOOK_SOURCES,
    languageOptions: { globals: globals.browser },
    rules: {
      ...gameRules,
      "no-restricted-syntax": [
        "error",
        ...BASE_GAME_SYNTAX_SELECTORS,
        {
          selector: `MemberExpression[object.name='globalThis']:not([computed=false][property.name=/^(__FANPLAY_E2E__|__FANPLAY_DEBUG__|__fanplay|__fanplayRunner|__fanplaySave|__fanplayInvariants|__fanplayPlaythrough|${RESTRICTED_API_NAME_PATTERN.slice(1, -1)})$/])`,
          message:
            "test-hooks.ts may only access `__FANPLAY_*` / `__fanplay*` hooks on `globalThis`.",
        },
        {
          selector:
            "VariableDeclarator[init.name='globalThis'], AssignmentExpression[right.name='globalThis'], CallExpression > Identifier[name='globalThis']",
          message: "Do not alias or pass `globalThis` in game code.",
        },
      ],
    },
  },
  {
    files: E2E_SOURCES,
    rules: {
      "no-restricted-properties": [
        "error",
        {
          property: "waitForTimeout",
          message:
            "Do not wait on wall-clock time in E2E tests. Use `await game.advance(ms)` from `@fanplay/playables-e2e` to advance deterministic game time.",
        },
      ],
      "no-restricted-syntax": ["error", ...E2E_CAST_SELECTORS],
    },
  },
  {
    // Contract driver: serializes live getters on `window.__fanplay` across Playwright's page boundary.
    files: E2E_FIXTURE_SOURCES,
    rules: {
      "no-restricted-syntax": ["error", ...E2E_CONFIG_CAST_SELECTORS],
    },
  },
  {
    files: ["**/*.js"],
    ...tseslint.configs.disableTypeChecked,
  },
  prettier,
);

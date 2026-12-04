import js from "@eslint/js";
import prettier from "eslint-config-prettier";
import globals from "globals";
import tseslint from "typescript-eslint";

/** Game code: every game made by the factory, and the template they start from. */
const GAME_SOURCES = ["games/*/src/**/*.ts", "templates/*/src/**/*.ts"];
const E2E_SOURCES = ["games/*/e2e/**/*.ts", "templates/*/e2e/**/*.ts"];

const E2E_CAST_SELECTORS = [
  {
    selector: "TSAsExpression:has(Identifier[name=/^(e2eConfig|__FANPLAY_E2E__|E2EConfig)$/])",
    message:
      "Do not type-cast e2eConfig or E2EConfig. Pass typed game hooks via `game.open<MyHooks>({ hooks: { game: { ... } } })` and read them with `e2eNumber` / `e2eBoolean` / `e2eString` from `src/test-hooks.ts`.",
  },
  {
    selector: "TSTypeAssertion:has(Identifier[name=/^(e2eConfig|__FANPLAY_E2E__|E2EConfig)$/])",
    message:
      "Do not type-cast e2eConfig or E2EConfig. Pass typed game hooks via `game.open<MyHooks>({ hooks: { game: { ... } } })` and read them with `e2eNumber` / `e2eBoolean` / `e2eString` from `src/test-hooks.ts`.",
  },
  {
    selector: "TSIntersectionType:has(TSTypeReference > Identifier[name='E2EConfig'])",
    message:
      "Do not intersect E2EConfig with ad-hoc fields. Declare a plain hooks interface and pass it as `E2EConfig<MyHooks>` / `game.open<MyHooks>({ hooks: { game: { ... } } })`.",
  },
];

/**
 * Factory rules for game code. Each one encodes a YouTube Playables requirement or a review
 * comment that kept coming back, so bots get the feedback from lint instead of from a person.
 * The message says what to do instead; keep it that way when adding rules.
 */
const gameRules = {
  "no-restricted-globals": [
    "error",
    {
      name: "ytgame",
      message: "Use the `kit` from src/kit.ts: it enforces the SDK call order and error handling.",
    },
    {
      name: "localStorage",
      message: "Playables only persists data through `kit.save` (ytgame.game.saveData).",
    },
    {
      name: "sessionStorage",
      message: "Playables only persists data through `kit.save` (ytgame.game.saveData).",
    },
    { name: "indexedDB", message: "Playables only persists data through `kit.save`." },
    { name: "fetch", message: "Playables games may not make network requests. Bundle the asset." },
    { name: "XMLHttpRequest", message: "Playables games may not make network requests." },
    { name: "WebSocket", message: "Playables games may not make network requests." },
    { name: "eval", message: "Playables forbids eval." },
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
    {
      object: "window",
      property: "localStorage",
      message: "Playables only persists data through `kit.save`.",
    },
  ],
  "no-restricted-syntax": [
    "error",
    {
      selector: "Literal[value='visibilitychange']",
      message: "Pause on `kit.lifecycle` pause events, never the Page Visibility API.",
    },
    {
      selector: "NewExpression[callee.name=/^(Worker|SharedWorker|Function)$/]",
      message: "Playables discourages workers and forbids dynamic code.",
    },
    {
      selector: "ImportExpression",
      message: "Dynamic import splits the bundle unpredictably. Import statically.",
    },
    ...E2E_CAST_SELECTORS,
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
          group: ["@fanplay/readiness-check", "@fanplay/factory", "@playwright/*", "vitest"],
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
    files: E2E_SOURCES,
    rules: {
      "no-restricted-properties": [
        "error",
        {
          property: "waitForTimeout",
          message:
            "Do not wait on wall-clock time in E2E tests. Use `await game.advance(ms)` from `./fixtures.ts` to advance deterministic game time.",
        },
      ],
      "no-restricted-syntax": ["error", ...E2E_CAST_SELECTORS],
    },
  },
  {
    files: ["**/*.js"],
    ...tseslint.configs.disableTypeChecked,
  },
  prettier,
);

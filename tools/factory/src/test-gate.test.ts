import { describe, expect, it } from "vitest";
import {
  checkDiffAdditions,
  collectSpecPaths,
  extractTestTitles,
  parseReplacedTestFlag,
  parseReplacementLine,
  verifyGameplayTests,
  verifySpecFiles,
} from "./test-gate.ts";

const specPath = "games/tap-dot/e2e/gameplay.spec.ts";
const extraSpecPath = "games/tap-dot/e2e/extra.spec.ts";

describe("extractTestTitles", () => {
  it("extracts double-quoted, single-quoted and plain template test titles", () => {
    const source = `
      import { expect, test } from "./fixtures.ts";

      test("shows the menu", async ({ game }) => {});
      test('restores player\\'s best score', async ({ game }) => {});
      test(\`plays a round in tiếng Việt\`, { tag: "@smoke" }, async ({ game }) => {});
      test(
        "wraps across multiple lines",
        async ({ game }) => {},
      );
    `;
    expect(extractTestTitles(source)).toEqual([
      "shows the menu",
      "restores player's best score",
      "plays a round in tiếng Việt",
      "wraps across multiple lines",
    ]);
  });

  it("ignores comments, strings, regexes, interpolated templates and modifiers", () => {
    const source = `
      // test("commented line", async () => {});
      /* test("commented block", async () => {}); */
      const note = 'test("inside string", async () => {})';
      const pattern = /foo"test('inside regex', fn)/i;
      const msg = \`score: \${items.map((x) => ({ label: \`v\${x}\` })).length}\`;
      pattern.test("abc");
      test.describe("suite wrapper", () => {
        test(\`dynamic \${msg}\`, async () => {});
        test.skip("skipped test", async () => {});
        test("active test inside describe", async () => {});
      });
      test.describe.skip("skipped suite", () => {
        test("hidden test inside skipped suite", async () => {});
      });
    `;
    expect(extractTestTitles(source)).toEqual(["active test inside describe"]);
  });
});

describe("checkDiffAdditions", () => {
  it.each([
    '+test.skip("flaky round", async ({ game }) => {});',
    '+const ref = "https://example.com/1"; test.skip("after https url", async () => {});',
    '+test.fixme("broken timer", async ({ game }) => {});',
    '+test.only("focused test", async ({ game }) => {});',
    '+describe.skip("suite", () => {});',
    '+describe.only("suite", () => {});',
    '+test.describe.skip("suite", () => {});',
    '+test.describe.only("suite", () => {});',
    '+test["skip"]("bracket skip", async () => {});',
    '+test("runtime skip", async () => { test.skip(true, "flaky"); });',
    "+// eslint-disable-next-line no-restricted-globals",
    '+const url = "https://example.com"; // eslint-disable-line no-console',
    "+/* eslint-disable */",
  ])("blocks added line %s", (addedLine) => {
    const patch = `@@ -10,2 +10,3 @@\n test("ok", async () => {});\n${addedLine}`;
    expect(() => {
      checkDiffAdditions("tap-dot", [{ filename: specPath, patch }]);
    }).toThrow(/Forbidden/);
  });

  it("blocks multiline chained modifiers after test or describe", () => {
    const patch = [
      "@@ -10,2 +10,4 @@",
      " test.describe",
      '+  .skip("hidden suite", () => {});',
    ].join("\n");
    expect(() => {
      checkDiffAdditions("tap-dot", [{ filename: specPath, patch }]);
    }).toThrow(/Forbidden `test\.describe\.skip`/);
  });

  it("ignores context lines, deleted lines, https strings without violations, and files outside the game folder", () => {
    const patch = [
      "diff --git a/games/tap-dot/src/main.ts b/games/tap-dot/src/main.ts",
      "--- a/games/tap-dot/src/main.ts",
      "+++ b/games/tap-dot/src/main.ts",
      "@@ -1,4 +1,3 @@",
      " // context with test.skip reference",
      "-// eslint-disable-next-line no-console",
      '-test.only("removed debug focus", async () => {});',
      '+export const docsNote = "https://example.com/docs";',
    ].join("\n");
    expect(() => {
      checkDiffAdditions("tap-dot", [
        { filename: "games/tap-dot/src/main.ts", patch },
        { filename: "pnpm-lock.yaml", patch: "+test.skip('ignored outside game')" },
      ]);
    }).not.toThrow();
  });

  it("fails closed if a game file has additions without an inspectable patch", () => {
    expect(() => {
      checkDiffAdditions("tap-dot", [{ filename: "games/tap-dot/src/main.ts", additions: 5 }]);
    }).toThrow(/Could not inspect diff patch/);
  });
});

describe("verifyGameplayTests and verifySpecFiles", () => {
  const base = `
    test("shows the menu with the best score", async () => {});
    test("plays a round, reports the score and saves the best score", async () => {});
    test("restores progress saved by an earlier session", async () => {});
  `;

  it("passes when adding new tests normally", () => {
    const head = `${base}\ntest("freezes the round timer", async () => {});\n`;
    expect(() => {
      verifyGameplayTests(specPath, base, head, []);
    }).not.toThrow();
  });

  it("fails when a test is deleted without a replacement declaration", () => {
    const head = `
      test("shows the menu with the best score", async () => {});
      test("plays a round, reports the score and saves the best score", async () => {});
    `;
    expect(() => {
      verifyGameplayTests(specPath, base, head, []);
    }).toThrow(/Deleted test\(s\).*"restores progress saved by an earlier session"/);
  });

  it("passes when renaming multiple tests with valid replacement declarations", () => {
    const head = `
      test("shows the menu", async () => {});
      test("plays a round", async () => {});
      test("restores progress saved by an earlier session", async () => {});
      test("scores a hit", async () => {});
    `;
    expect(() => {
      verifyGameplayTests(specPath, base, head, [
        { from: "shows the menu with the best score", to: "shows the menu" },
        {
          from: "plays a round, reports the score and saves the best score",
          to: "plays a round",
        },
      ]);
    }).not.toThrow();
  });

  it("fails when the declared replacement target does not exist at head", () => {
    const head = `
      test("shows the menu", async () => {});
      test("plays a round, reports the score and saves the best score", async () => {});
      test("restores progress saved by an earlier session", async () => {});
    `;
    expect(() => {
      verifyGameplayTests(specPath, base, head, [
        { from: "shows the menu with the best score", to: "nonexistent test" },
      ]);
    }).toThrow(/does not exist .* at head/);
  });

  it("fails when pointing a deleted test at an unchanged test from base", () => {
    const head = `
      test("shows the menu with the best score", async () => {});
      test("plays a round, reports the score and saves the best score", async () => {});
    `;
    expect(() => {
      verifyGameplayTests(specPath, base, head, [
        {
          from: "restores progress saved by an earlier session",
          to: "shows the menu with the best score",
        },
      ]);
    }).toThrow(/already existed in base/);
  });

  it("fails when two removed tests claim the same replacement target", () => {
    const head = `
      test("combined menu and round", async () => {});
      test("restores progress saved by an earlier session", async () => {});
    `;
    expect(() => {
      verifyGameplayTests(specPath, base, head, [
        { from: "shows the menu with the best score", to: "combined menu and round" },
        {
          from: "plays a round, reports the score and saves the best score",
          to: "combined menu and round",
        },
      ]);
    }).toThrow(/Duplicate replacement target/);
  });

  it("fails when declaring a replacement for a test that was not removed", () => {
    const head = `${base}\ntest("extra test", async () => {});\n`;
    expect(() => {
      verifyGameplayTests(specPath, base, head, [
        { from: "shows the menu with the best score", to: "extra test" },
      ]);
    }).toThrow(/was not removed/);
  });

  it("catches deleted tests, renamed tests, and https:// before test.skip across extra e2e/*.spec.ts files", () => {
    expect(
      collectSpecPaths("tap-dot", [
        { filename: "games/tap-dot/src/main.ts" },
        { filename: extraSpecPath, previous_filename: "games/tap-dot/e2e/legacy.spec.ts" },
      ]),
    ).toEqual([
      "games/tap-dot/e2e/extra.spec.ts",
      "games/tap-dot/e2e/gameplay.spec.ts",
      "games/tap-dot/e2e/legacy.spec.ts",
    ]);

    expect(() => {
      verifySpecFiles(
        "tap-dot",
        [
          { path: specPath, baseSource: base, headSource: base },
          {
            path: extraSpecPath,
            baseSource: 'test("clears bonus stage", async () => {});\n',
            headSource: null,
          },
        ],
        [],
      );
    }).toThrow(/Deleted test\(s\) in games\/tap-dot\/e2e\/extra\.spec\.ts.*"clears bonus stage"/);

    expect(() => {
      verifySpecFiles(
        "tap-dot",
        [
          { path: specPath, baseSource: base, headSource: base },
          {
            path: extraSpecPath,
            baseSource: 'test("clears bonus stage", async () => {});\n',
            headSource:
              'const doc = "https://example.com"; test.skip("clears bonus stage", async () => {});\n',
          },
        ],
        [],
      );
    }).toThrow(/Forbidden `test\.skip` in games\/tap-dot\/e2e\/extra\.spec\.ts:1/);

    expect(() => {
      verifySpecFiles(
        "tap-dot",
        [
          { path: specPath, baseSource: base, headSource: base },
          {
            path: extraSpecPath,
            baseSource: 'test("old bonus check", async () => {});\n',
            headSource: 'test("new bonus check", async () => {});\n',
          },
        ],
        [{ from: "old bonus check", to: "new bonus check" }],
      );
    }).not.toThrow();
  });
});

describe("replacement syntax parsers", () => {
  it("parses CLI --replaced-test flags and PR body lines", () => {
    expect(parseReplacedTestFlag("old title => new title")).toEqual({
      from: "old title",
      to: "new title",
    });
    expect(parseReplacementLine("Test thay thế: old title -> new title")).toEqual({
      from: "old title",
      to: "new title",
    });
    expect(parseReplacementLine("- Test thay thế: old title -> new title")).toEqual({
      from: "old title",
      to: "new title",
    });
    expect(parseReplacementLine("Verify tap-dot: PASS")).toBeNull();
  });

  it.each(["missing-arrow", "=>new", "old=>", "same=>same", "bad -> arrow=>new"])(
    "rejects invalid --replaced-test %j",
    (spec) => {
      expect(() => parseReplacedTestFlag(spec)).toThrow();
    },
  );
});

import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  assertValidQuarantineSource,
  checkQuarantine,
  formatQuarantineReport,
} from "./quarantine.ts";
import { scanQuarantineSource } from "./quarantine-scan.ts";
import { put } from "./test-fixtures.ts";
import { verifyGameplayTests } from "./test-gate.ts";

const file = "games/tap-dot/e2e/gameplay.spec.ts";
const today = "2026-12-04";

describe("scanQuarantineSource", () => {
  it("passes with zero quarantined tests and ignores comments mentioning @quarantine", () => {
    const source = `
      // Example: @quarantine requires issue=#1 created=2026-12-04 expires=2026-12-11
      /* block @quarantine comment */
      test("shows the menu", async ({ game }) => {});
      test("plays a round", { tag: "@smoke" }, async ({ game }) => {});
    `;
    expect(scanQuarantineSource(source, file, today)).toEqual({
      entries: [],
      violations: [],
    });
  });

  it("accepts valid active @quarantine metadata up to the 7-day limit", () => {
    const source = `
      test(
        "scores a hit",
        {
          tag: "@quarantine",
          annotation: {
            type: "quarantine",
            description: "issue=#42 created=2026-12-04 expires=2026-12-11",
          },
        },
        async ({ game }) => {},
      );
      test(
        "replays a round",
        {
          tag: ["@smoke", "@quarantine"],
          annotation: [
            {
              type: "quarantine",
              description: "issue=#43 created=2026-11-27 until=2026-12-04",
            },
          ],
        },
        async ({ game }) => {},
      );
    `;
    const parsed = scanQuarantineSource(source, file, today);
    expect(parsed.violations).toEqual([]);
    expect(parsed.entries).toEqual([
      {
        file,
        line: 2,
        title: "scores a hit",
        issue: 42,
        created: "2026-12-04",
        expires: "2026-12-11",
        daysRemaining: 7,
      },
      {
        file,
        line: 13,
        title: "replays a round",
        issue: 43,
        created: "2026-11-27",
        expires: "2026-12-04",
        daysRemaining: 0,
      },
    ]);
  });

  it.each([
    [
      "missing annotation",
      `test("scores a hit", { tag: "@quarantine" }, async () => {});`,
      /Missing mandatory quarantine annotation metadata/,
    ],
    [
      "missing @quarantine tag",
      `test("scores a hit", { annotation: { type: "quarantine", description: "issue=#42 created=2026-12-04 expires=2026-12-10" } }, async () => {});`,
      /missing `tag: "@quarantine"`/,
    ],
    [
      "missing tracking issue",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "created=2026-12-04 expires=2026-12-10" } }, async () => {});`,
      /Missing or invalid tracking issue/,
    ],
    [
      "issue missing # prefix",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=42 created=2026-12-04 expires=2026-12-10" } }, async () => {});`,
      /Missing or invalid tracking issue/,
    ],
    [
      "missing created or expires",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#42 expires=2026-12-10" } }, async () => {});`,
      /must include both "created=YYYY-MM-DD" and "expires=YYYY-MM-DD"/,
    ],
    [
      "invalid calendar date",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#42 created=2026-02-30 expires=2026-03-04" } }, async () => {});`,
      /Invalid calendar date/,
    ],
    [
      "expires earlier than created",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#42 created=2026-12-04 expires=2026-12-03" } }, async () => {});`,
      /earlier than created/,
    ],
    [
      "window > 7 days",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#42 created=2026-12-04 expires=2026-12-12" } }, async () => {});`,
      /Quarantine window is 8 days .* maximum allowed is 7 days/,
    ],
    [
      "future created date",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#42 created=2026-12-06 expires=2026-12-12" } }, async () => {});`,
      /cannot be in the future/,
    ],
    [
      "expired past deadline",
      `test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#42 created=2026-11-25 expires=2026-12-01" } }, async () => {});`,
      /Quarantine expired 3 day\(s\) ago on 2026-12-01/,
    ],
    [
      "@quarantine in test title",
      `test("scores a hit @quarantine", async () => {});`,
      /Do not put @quarantine inside the test title/,
    ],
    [
      "@quarantine on test.describe",
      `test.describe("suite", { tag: "@quarantine" }, () => {});`,
      /Invalid @quarantine usage/,
    ],
  ])("fails when %s", (_label, source, expectedPattern) => {
    const parsed = scanQuarantineSource(source, file, today);
    expect(parsed.entries).toEqual([]);
    expect(parsed.violations[0]?.reason).toMatch(expectedPattern);
    expect(() => {
      assertValidQuarantineSource(source, file, today);
    }).toThrow(expectedPattern);
  });
});

describe("checkQuarantine workspace scanner & PR gate integration", () => {
  let rootDir: string;

  beforeEach(async () => {
    rootDir = await mkdtemp(path.join(tmpdir(), "factory-quarantine-"));
    await put(rootDir, {
      "templates/game-phaser/package.json": '{"name":"@fanplay/template-phaser"}',
      "templates/game-phaser/e2e/contract.spec.ts": 'test("contract ok", async () => {});\n',
      "games/cho-dem/game.json": '{"slug":"cho-dem","title":"Chợ Đêm","status":"draft"}',
    });
  });

  afterEach(async () => {
    await rm(rootDir, { recursive: true, force: true });
  });

  it("scans templates and games, reporting active entries and failing on expiry", async () => {
    await put(rootDir, {
      "games/cho-dem/e2e/gameplay.spec.ts": `
        test(
          "taps lantern",
          {
            tag: "@quarantine",
            annotation: {
              type: "quarantine",
              description: "issue=#55 created=2026-12-04 expires=2026-12-10",
            },
          },
          async () => {},
        );
      `,
    });
    const active = await checkQuarantine({ rootDir, today: "2026-12-04" });
    expect(active.violations).toEqual([]);
    expect(active.entries).toHaveLength(1);
    expect(formatQuarantineReport(active)).toContain(
      "PASS (1 active @quarantine test(s) on 2026-12-04)",
    );
    expect(formatQuarantineReport(active)).toContain(
      "issue #55, created 2026-12-04, expires 2026-12-10 (6d remaining)",
    );

    const expired = await checkQuarantine({ rootDir, today: "2026-12-11" });
    expect(expired.violations).toHaveLength(1);
    expect(formatQuarantineReport(expired)).toContain("Quarantine check: FAIL");
    expect(formatQuarantineReport(expired)).toContain("Quarantine expired 1 day(s) ago");
  });

  it("preserves test title tracking in verifyGameplayTests while blocking invalid @quarantine", () => {
    const base = 'test("scores a hit", async () => {});\n';
    const validHead =
      'test("scores a hit", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#9 created=2026-12-04 expires=2026-12-05" } }, async () => {});\n';
    const invalidHead = 'test("scores a hit", { tag: "@quarantine" }, async () => {});\n';
    expect(() => {
      assertValidQuarantineSource(validHead, file, "2026-12-04");
    }).not.toThrow();
    expect(() => {
      verifyGameplayTests(file, base, invalidHead, []);
    }).toThrow(/Invalid @quarantine/);
  });
});

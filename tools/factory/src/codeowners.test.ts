import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { isMaintainerOwnedPath, maintainerOwnedPaths } from "./maintainer-owned.ts";
import { CONTRACT_WRAPPERS } from "./pr-policy.ts";
import { ROOT } from "./workspace.ts";

/** A human owns every path by default; the bot account may only own game code. */

const MAINTAINER = "@Park-Hip";
const BOT = "@parkhip-bot-junior";

interface Rule {
  pattern: string;
  owners: string[];
}

async function readRules(): Promise<Rule[]> {
  const text = await readFile(path.join(ROOT, ".github/CODEOWNERS"), "utf8");
  return text
    .replaceAll("\r\n", "\n")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line) => {
      const [pattern = "", ...owners] = line.split(/\s+/);
      return { pattern, owners };
    });
}

describe("CODEOWNERS", () => {
  it("starts with the maintainer as owner of every path", async () => {
    const [first] = await readRules();
    expect(first).toEqual({ pattern: "*", owners: [MAINTAINER] });
  });

  it("lets the bot own nothing outside games/", async () => {
    const botRules = (await readRules()).filter((rule) => rule.owners.includes(BOT));
    expect(botRules.length).toBeGreaterThan(0);
    for (const rule of botRules) {
      expect(rule.pattern.startsWith("games/"), rule.pattern).toBe(true);
      expect(rule.owners, rule.pattern).toEqual([BOT]);
    }
  });

  it("keeps the files pr-policy locks inside a game with the maintainer", async () => {
    const rules = await readRules();
    const lastMatch = (file: string): Rule | undefined =>
      rules.findLast((rule) => rule.pattern === `/games/*/${file}`);
    for (const file of [...CONTRACT_WRAPPERS, "readiness.allow.json"]) {
      expect(lastMatch(file)?.owners, file).toEqual([MAINTAINER]);
      const lockedIndex = rules.findIndex((rule) => rule.pattern === `/games/*/${file}`);
      const botIndex = rules.findIndex((rule) => rule.pattern === "games/**");
      expect(lockedIndex, file).toBeGreaterThan(botIndex);
    }
  });

  it("agrees with the maintainer-owned path list that tick and next use to route approved PRs", async () => {
    const rules = await readRules();
    const owners = (file: string): string[] =>
      rules.findLast((rule) => patternMatches(rule.pattern, file))?.owners ?? [];
    const samples = [
      "pnpm-lock.yaml",
      "AGENTS.md",
      ".github/CODEOWNERS",
      "tools/factory/src/pr-policy.ts",
      "games/tap-dot/src/main.ts",
      "games/tap-dot/e2e/gameplay.spec.ts",
      "games/tap-dot/e2e/contract.spec.ts",
      "games/tap-dot/e2e/playthrough.spec.ts",
      "games/tap-dot/playwright.config.ts",
      "games/tap-dot/readiness.allow.json",
    ];
    for (const file of samples) {
      expect(isMaintainerOwnedPath(file), file).toBe(owners(file).includes(MAINTAINER));
    }
    expect(maintainerOwnedPaths(["games/a/src/x.ts", "pnpm-lock.yaml", "pnpm-lock.yaml"])).toEqual([
      "pnpm-lock.yaml",
    ]);
  });
});

/** The subset of CODEOWNERS pattern syntax this file uses: `*`, `**`, and a leading `/` anchor. */
function patternMatches(pattern: string, file: string): boolean {
  if (pattern === "*") return true;
  const source = pattern
    .replace(/^\//, "")
    .replaceAll(".", String.raw`\.`)
    .replaceAll("**", "<globstar>")
    .replaceAll("*", "[^/]*")
    .replaceAll("<globstar>", ".*");
  return new RegExp(`^${source}$`).test(file);
}

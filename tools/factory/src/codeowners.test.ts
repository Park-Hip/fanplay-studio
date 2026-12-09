import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CONTRACT_WRAPPERS } from "./pr-policy.ts";
import { ROOT } from "./workspace.ts";

/** ADR-010: a human owns every path by default; the bot account may only own game code. */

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
});

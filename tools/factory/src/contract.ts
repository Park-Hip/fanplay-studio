import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

/**
 * Files every game shares byte for byte with the template. They define how the factory checks a
 * game, so a game that edits them could pass verification without meeting the Playables rules.
 * Improve them in the template; `pnpm factory sync-contract <slug>` copies them into a game.
 */
export const CONTRACT_FILES = [
  "src/test-hooks.ts",
  "e2e/fake-sdk.ts",
  "e2e/fixtures.ts",
  "e2e/contract.spec.ts",
  "playwright.config.ts",
] as const;

export interface ContractDrift {
  file: string;
  problem: "missing" | "modified";
}

/** Contract files in `gameDir` that are missing or differ from `templateDir`. */
export async function checkContract(
  gameDir: string,
  templateDir: string,
): Promise<ContractDrift[]> {
  const drift: ContractDrift[] = [];
  for (const file of CONTRACT_FILES) {
    const target = path.join(gameDir, file);
    if (!existsSync(target)) {
      drift.push({ file, problem: "missing" });
      continue;
    }
    const [actual, expected] = await Promise.all([
      readFile(target, "utf8"),
      readFile(path.join(templateDir, file), "utf8"),
    ]);
    // Line endings may differ on Windows checkouts; content may not.
    if (actual.replace(/\r\n/g, "\n") !== expected.replace(/\r\n/g, "\n")) {
      drift.push({ file, problem: "modified" });
    }
  }
  return drift;
}

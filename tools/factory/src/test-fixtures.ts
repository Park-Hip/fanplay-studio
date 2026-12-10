import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { CONTRACT_WRAPPERS } from "./pr-policy.ts";
import { hashDirectory, hashSources } from "./hash.ts";
import { reportPath, type VerifyReport } from "./verify.ts";

/**
 * Options for removing temp directories in tests. Git, antivirus and indexers can hold handles
 * for a moment on Windows, which makes a plain `rm` throw EBUSY or EPERM; retry instead.
 */
export const RM_TEMP = { recursive: true, force: true, maxRetries: 5, retryDelay: 100 } as const;

/** Writes `files` (relative path → content) under `root`. */
export async function put(root: string, files: Record<string, string>): Promise<void> {
  for (const [file, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), content);
  }
}

/** The smallest template `createGame` accepts, with leftovers it must not copy. */
export async function createTemplate(dir: string): Promise<string> {
  await put(dir, {
    "package.json": JSON.stringify({ name: "@fanplay/template-shell", private: true }),
    "index.html": "<!doctype html><title>Game Shell</title>",
    "src/main.ts": "export {};\n",
    "src/i18n.ts": [
      "const STRINGS = {",
      '  en: {\n    title: "Game Shell",\n    loading: "Loading…",\n  },',
      '  vi: {\n    title: "Game Shell",\n    loading: "Đang tải…",\n  },',
      "};\n",
    ].join("\n"),
    "dist/index.html": "stale build",
    "node_modules/x/index.js": "dependency",
    ...Object.fromEntries(CONTRACT_WRAPPERS.map((file) => [file, `// ${file}\n`])),
  });
  return dir;
}

/** Gives `game` a build and a verification report that matches it, as `factory verify` would. */
export async function markVerified(
  game: string,
  overrides: Partial<VerifyReport> = {},
): Promise<void> {
  await put(game, { "dist/index.html": "<!doctype html>", "dist/assets/index.js": "run()" });
  const report: VerifyReport = {
    verdict: "PASS",
    mode: "full",
    modeNotice: null,
    reason: null,
    game: path.basename(game),
    verifiedAt: "2026-12-02T00:00:00.000Z",
    commit: "abcdef1234567",
    dirty: false,
    sourceHash: await hashSources(game),
    distHash: await hashDirectory(path.join(game, "dist")),
    steps: [],
    evidence: [],
    ...overrides,
  };
  await mkdir(path.dirname(reportPath(game, "json")), { recursive: true });
  await writeFile(reportPath(game, "json"), JSON.stringify(report));
}

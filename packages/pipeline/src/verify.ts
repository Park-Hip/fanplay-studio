import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { copyFile, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import {
  objectiveCoverage,
  objectiveIds,
  parsePlaywrightReport,
  VIEWPORT_PROJECTS,
  type ObjectiveStatus,
  type TestOutcome,
} from "./e2e-report.ts";
import { exec, PNPM, tail, type ExecResult } from "./exec.ts";
import { buildIdentity, sha256, type BuildIdentity } from "./hash.ts";
import { checkAssetIntegration } from "./asset-integration.ts";
import { issue, type Issue } from "./issues.ts";
import { lockedFileProblems } from "./locked.ts";
import { gamePaths, ROOT, TEMPLATE_DIR, toPosix } from "./paths.ts";
import type { GameSpec } from "./spec.ts";
import { prepareVisualEvidence, type VisualEvidence } from "./visual-evidence.ts";

export const PROJECTS: readonly string[] = VIEWPORT_PROJECTS;

interface StepResult {
  name: string;
  ok: boolean;
  durationMs: number;

  output?: string | undefined;
}

interface Evidence {
  path: string;
  project: string;
  test: string;
  name: string;
  sha256: string;
}

export interface VerifyReport {
  runId: string;
  startedAt: string;
  finishedAt: string;
  identity: BuildIdentity;
  verdict: "pass" | "fail";
  steps: StepResult[];
  tests: { passed: number; failed: number; skipped: number };
  failures: TestOutcome[];
  objectives: ObjectiveStatus[];
  evidence: Evidence[];
  issues: Issue[];
  visual?: VisualEvidence | undefined;
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : 0;
      server.close(() => {
        resolve(port);
      });
    });
  });
}

const INFRA_PATTERNS = [
  /Executable doesn't exist/i,
  /browserType\.launch/i,
  /Timed out waiting \d+ms from config\.webServer/i,
  /EADDRINUSE/,
  /ENOSPC/,
  /ERR_PNPM_/,
];

function ownerOf(result: ExecResult): "implement" | "infra" {
  const text = `${result.stdout}\n${result.stderr}`;
  return INFRA_PATTERNS.some((pattern) => pattern.test(text)) ? "infra" : "implement";
}

function safeName(text: string): string {
  return (
    text
      .replace(/[^A-Za-z0-9_.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "shot"
  );
}

const AUTHORED_TEST_ENV_KEYS = [
  "PATH",
  "Path",
  "HOME",
  "USERPROFILE",
  "SystemRoot",
  "SYSTEMROOT",
  "SystemDrive",
  "TEMP",
  "TMP",
  "TMPDIR",
  "LANG",
  "LC_ALL",
  "TERM",
  "ComSpec",
  "PATHEXT",
  "APPDATA",
  "LOCALAPPDATA",
  "XDG_CONFIG_HOME",
  "XDG_DATA_HOME",
  "XDG_CACHE_HOME",
  "XDG_STATE_HOME",
  "PNPM_HOME",
  "COREPACK_HOME",
  "CI",
  "NODE_ENV",
  "PLAYWRIGHT_BROWSERS_PATH",
  "PLAYWRIGHT_DOWNLOAD_HOST",
  "PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD",
  "PLAYWRIGHT_JUNIT_OUTPUT_NAME",
  "FANPLAY_E2E_PORT",
  "FANPLAY_E2E_JSON",
  "FANPLAY_MONKEY_SEED",
] as const;

export function authoredTestEnv(
  base: NodeJS.ProcessEnv = process.env,
  overrides: NodeJS.ProcessEnv = {},
): NodeJS.ProcessEnv {
  const clean: NodeJS.ProcessEnv = {};
  for (const key of AUTHORED_TEST_ENV_KEYS) {
    const value = Object.hasOwn(overrides, key) ? overrides[key] : base[key];
    if (value !== undefined) clean[key] = value;
  }
  return clean;
}

export async function verifyGame(
  dir: string,
  spec: GameSpec,
  timeoutMs: number,
): Promise<VerifyReport> {
  const paths = gamePaths(dir);
  const runId = randomUUID();
  const startedAt = new Date().toISOString();
  const rel = toPosix(path.relative(ROOT, dir));
  const pkg = (
    JSON.parse(await readFile(path.join(dir, "package.json"), "utf8")) as { name: string }
  ).name;
  const steps: StepResult[] = [];
  const issues: Issue[] = [];

  const step = async (name: string, run: () => Promise<ExecResult>): Promise<boolean> => {
    const result = await run();
    const ok = result.code === 0 && !result.timedOut;
    const output = ok ? undefined : `${result.timedOut ? "(timed out)\n" : ""}${tail(result)}`;
    steps.push({ name, ok, durationMs: result.durationMs, output });
    if (!ok)
      issues.push(issue(`verify:${name}`, ownerOf(result), `${name} failed:\n${output ?? ""}`));
    return ok;
  };

  await exec(PNPM, ["exec", "prettier", "--write", "--log-level", "warn", rel], { cwd: ROOT });
  const locked = await lockedFileProblems(dir, TEMPLATE_DIR);
  steps.push({
    name: "locked-files",
    ok: locked.length === 0,
    durationMs: 0,
    output: locked.join("\n") || undefined,
  });
  for (const problem of locked) issues.push(issue("verify:locked-files", "implement", problem));

  const assetStartedAt = Date.now();
  const assets = await checkAssetIntegration(dir);
  const assetsOk = assets.problems.length === 0;
  steps.push({
    name: "asset-integration",
    ok: assetsOk,
    durationMs: Date.now() - assetStartedAt,
    output: assetsOk ? undefined : assets.problems.join("\n"),
  });
  const contractProblems = new Set(assets.contract.problems);
  for (const problem of assets.problems) {
    let owner: "design" | "assets" | "implement" = "implement";
    if (contractProblems.has(problem)) owner = assets.contract.plan ? "assets" : "design";
    issues.push(issue("verify:asset-integration", owner, problem));
  }

  await step("lint", () =>
    exec(PNPM, ["exec", "eslint", rel, "--max-warnings", "0"], { cwd: ROOT }),
  );
  await step("typecheck", () => exec(PNPM, ["--filter", pkg, "typecheck"], { cwd: ROOT }));

  const built = assetsOk
    ? await step("build", () => exec(PNPM, ["--filter", pkg, "build"], { cwd: ROOT }))
    : false;
  let outcomes: TestOutcome[] = [];
  if (built) {
    await step("readiness", () => exec(PNPM, ["--filter", pkg, "readiness"], { cwd: ROOT }));
    const jsonFile = path.join(paths.verifyDir, runId, "playwright.json");
    await mkdir(path.dirname(jsonFile), { recursive: true });
    await rm(path.join(dir, "test-results"), { recursive: true, force: true });
    const port = await freePort();
    const env = authoredTestEnv(process.env, {
      CI: "1",
      FANPLAY_E2E_PORT: String(port),
      FANPLAY_E2E_JSON: jsonFile,
    });
    await step("e2e", () =>
      exec(PNPM, ["exec", "playwright", "test"], { cwd: dir, env, timeoutMs }),
    );
    if (existsSync(jsonFile))
      outcomes = parsePlaywrightReport(JSON.parse(await readFile(jsonFile, "utf8")));
  }

  const failures = outcomes.filter((outcome) => outcome.status === "failed");
  for (const failure of failures) {
    issues.push(
      issue(
        "verify:e2e",
        "implement",
        `${failure.title} [${failure.project}] failed: ${failure.error ?? "no message"}`,
      ),
    );
  }
  const known = new Set(spec.objectives.map((objective) => objective.id));
  for (const title of new Set(outcomes.map((outcome) => outcome.title))) {
    for (const id of objectiveIds(title).filter((candidate) => !known.has(candidate))) {
      issues.push(
        issue(
          "verify:coverage",
          "implement",
          `test "${title}" names ${id}, which design/spec.json does not define`,
        ),
      );
    }
  }
  const objectives = objectiveCoverage(spec.objectives, outcomes, PROJECTS);
  for (const objective of objectives) {
    if (objective.verify !== "visual" && objective.status !== "passed" && built) {
      issues.push(
        issue(
          "verify:coverage",
          "implement",
          `${objective.id} is ${objective.status}: ${objective.detail}`,
        ),
      );
    }
  }

  const evidence = await keepEvidence(dir, runId, outcomes);
  const provisional: VerifyReport = {
    runId,
    startedAt,
    finishedAt: new Date().toISOString(),
    identity: { sourceHash: "", distHash: "", buildDigest: "" },
    verdict: "fail",
    steps,
    tests: {
      passed: outcomes.filter((o) => o.status === "passed").length,
      failed: failures.length,
      skipped: outcomes.filter((o) => o.status === "skipped").length,
    },
    failures,
    objectives,
    evidence,
    issues,
  };
  const prepared = await prepareVisualEvidence(dir, provisional);
  const identity = await buildIdentity(dir);
  const report: VerifyReport = {
    ...prepared,
    identity,
    finishedAt: new Date().toISOString(),
    verdict: prepared.issues.length === 0 ? "pass" : "fail",
    visual: prepared.visual ? { ...prepared.visual, buildDigest: identity.buildDigest } : undefined,
  };
  await mkdir(paths.verifyDir, { recursive: true });
  await writeFile(paths.verifyReport, `${JSON.stringify(report, null, 2)}\n`);
  return report;
}

export function keepsEvidence(title: string): boolean {
  return !/\(@monkey\)|@monkey\b/.test(title);
}

async function keepEvidence(
  dir: string,
  runId: string,
  outcomes: readonly TestOutcome[],
): Promise<Evidence[]> {
  const evidence: Evidence[] = [];
  const target = path.join(gamePaths(dir).verifyDir, runId, "evidence");
  await mkdir(target, { recursive: true });
  const used = new Set<string>();
  for (const outcome of outcomes) {
    if (!keepsEvidence(outcome.title)) continue;
    for (const shot of outcome.screenshots) {
      if (!existsSync(shot.path)) continue;
      let name = `${safeName(outcome.project)}--${safeName(shot.name)}.png`;
      for (let n = 2; used.has(name); n += 1)
        name = `${safeName(outcome.project)}--${safeName(shot.name)}-${String(n)}.png`;
      used.add(name);
      const file = path.join(target, name);
      await copyFile(shot.path, file);
      evidence.push({
        path: toPosix(path.relative(dir, file)),
        project: outcome.project,
        test: outcome.title,
        name: shot.name,
        sha256: sha256(await readFile(file)),
      });
    }
  }
  return evidence;
}

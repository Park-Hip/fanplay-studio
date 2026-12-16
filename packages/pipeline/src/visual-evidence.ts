import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { objectiveIds, VIEWPORT_PROJECTS } from "./e2e-report.ts";
import { sha256 } from "./hash.ts";
import { issue, type Issue } from "./issues.ts";
import { gamePaths } from "./paths.ts";
import type { VerifyReport } from "./verify.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  VISUAL_MANIFEST_RELATIVE_PATH,
  VISUAL_PLAN_RELATIVE_PATH,
} from "./visual-contract.ts";

export const MANIFEST_CONTRACT_TEST_TITLE =
  "loads every manifest PNG asset in the browser and displays it";
export const MANIFEST_CONTRACT_EVIDENCE_NAME = "manifest-assets";

export interface VisualRuntimeScreenshot {
  project: string;
  path: string;
  test: string;
  name: string;
  sha256: string;
  via: "manifest-contract" | "objective";
}

export interface VisualAssetEvidence {
  id: string;
  objectiveIds: string[];
  manifestPath: string | undefined;
  manifestSha256: string | undefined;
  projects: string[];
  screenshots: VisualRuntimeScreenshot[];
  status: "passed" | "unverified";
  detail: string;
}

export interface VisualSampleEvidence {
  id: string | undefined;
  path: string | undefined;
  sha256: string | undefined;
  width: number | undefined;
  height: number | undefined;
}

export interface VisualEvidence {
  present: boolean;
  validated: boolean;
  problems: string[];
  runId: string;
  buildDigest: string;
  planPath: string;
  planDigest: string | undefined;
  manifestPath: string;
  manifestPlanDigest: string | undefined;
  manifestSha256: string | undefined;
  sample: VisualSampleEvidence;
  requiredAssets: VisualAssetEvidence[];
}

interface SpecVisualObjective {
  id: string;
  action: string;
  expected: string;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function namesAssetId(text: string, id: string): boolean {
  return new RegExp(`(?<![A-Za-z0-9-])${id}(?![A-Za-z0-9-])`).test(text);
}

function readSpecVisualObjectives(gameDir: string): {
  objectives: SpecVisualObjective[];
  problem: string | undefined;
} {
  const specPath = gamePaths(gameDir).spec;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(specPath, "utf8")) as unknown;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return {
      objectives: [],
      problem: `design/spec.json is missing or is not valid JSON: ${message}`,
    };
  }
  const root = asRecord(raw);
  const entries = Array.isArray(root?.objectives) ? root.objectives : [];
  const objectives: SpecVisualObjective[] = [];
  for (const entry of entries) {
    const objective = asRecord(entry);
    if (objective?.verify !== "visual") continue;
    if (
      typeof objective.id !== "string" ||
      typeof objective.action !== "string" ||
      typeof objective.expected !== "string"
    ) {
      continue;
    }
    objectives.push({
      id: objective.id,
      action: objective.action,
      expected: objective.expected,
    });
  }
  return { objectives, problem: undefined };
}

function insideGame(gameDir: string, relative: string): string | undefined {
  const root = path.resolve(gameDir);
  const absolute = path.resolve(root, relative);
  return absolute !== root && absolute.startsWith(`${root}${path.sep}`) ? absolute : undefined;
}

export async function prepareVisualEvidence(
  gameDir: string,
  report: VerifyReport,
): Promise<VerifyReport> {
  const contract = await checkVisualContract(gameDir);
  if (!contract.present) {
    return report.visual ? { ...report, visual: undefined } : report;
  }

  const problems: string[] = [...contract.problems];
  const spec = readSpecVisualObjectives(gameDir);
  if (spec.problem) problems.push(spec.problem);

  const plan = contract.plan;
  const manifest = contract.manifest;
  const manifestById = new Map((manifest?.assets ?? []).map((asset) => [asset.id, asset]));
  const manifestIds = new Set(manifestById.keys());
  const requiredPlanAssets = (plan?.assets ?? []).filter((asset) => asset.required);

  for (const asset of requiredPlanAssets) {
    const named = spec.objectives.some((objective) =>
      namesAssetId(`${objective.action}\n${objective.expected}`, asset.id),
    );
    if (!named) {
      problems.push(
        `design/spec.json: no objective with "verify": "visual" names required asset ${asset.id} as a full id in action or expected`,
      );
    }
  }

  const manifestAbsolute = path.join(gameDir, VISUAL_MANIFEST_RELATIVE_PATH);
  const manifestSha256 = existsSync(manifestAbsolute)
    ? sha256(readFileSync(manifestAbsolute))
    : undefined;

  const runPrefix = `.playtest/verify/${report.runId}/evidence/`;
  const failed = new Set(report.failures.map((failure) => `${failure.title}\0${failure.project}`));
  const checked: {
    entry: VerifyReport["evidence"][number];
    objectiveIdList: string[];
  }[] = [];
  for (const entry of report.evidence) {
    if (!VIEWPORT_PROJECTS.includes(entry.project)) continue;
    if (!entry.path.startsWith(runPrefix)) continue;
    if (entry.path.split("/").includes("..")) continue;
    if (failed.has(`${entry.test}\0${entry.project}`)) continue;
    const absolute = insideGame(gameDir, entry.path);
    if (!absolute || !existsSync(absolute)) continue;
    if (sha256(readFileSync(absolute)) !== entry.sha256) continue;
    checked.push({ entry, objectiveIdList: objectiveIds(entry.test) });
  }

  const requiredAssets: VisualAssetEvidence[] = requiredPlanAssets.map((planned) => {
    const mappedObjectiveIds = spec.objectives
      .filter((objective) => namesAssetId(`${objective.action}\n${objective.expected}`, planned.id))
      .map((objective) => objective.id);
    const manifestAsset = manifestById.get(planned.id);
    const byProjectPath = new Map<string, VisualRuntimeScreenshot>();
    for (const shot of checked) {
      const viaManifest =
        shot.entry.test === MANIFEST_CONTRACT_TEST_TITLE &&
        shot.entry.name === MANIFEST_CONTRACT_EVIDENCE_NAME &&
        manifestIds.has(planned.id);
      const viaObjective = shot.objectiveIdList.some((id) => mappedObjectiveIds.includes(id));
      if (!viaManifest && !viaObjective) continue;
      const screenshot: VisualRuntimeScreenshot = {
        project: shot.entry.project,
        path: shot.entry.path,
        test: shot.entry.test,
        name: shot.entry.name,
        sha256: shot.entry.sha256,
        via: viaManifest ? "manifest-contract" : "objective",
      };
      byProjectPath.set(`${screenshot.project}\0${screenshot.path}`, screenshot);
    }
    const screenshots = [...byProjectPath.values()].sort(
      (a, b) =>
        VIEWPORT_PROJECTS.indexOf(a.project) - VIEWPORT_PROJECTS.indexOf(b.project) ||
        a.path.localeCompare(b.path),
    );
    const projects = VIEWPORT_PROJECTS.filter((project) =>
      screenshots.some((screenshot) => screenshot.project === project),
    );
    const missing = VIEWPORT_PROJECTS.filter((project) => !projects.includes(project));
    const passed = missing.length === 0;
    return {
      id: planned.id,
      objectiveIds: mappedObjectiveIds,
      manifestPath: manifestAsset?.path,
      manifestSha256: manifestAsset?.sha256,
      projects,
      screenshots,
      status: passed ? "passed" : "unverified",
      detail: passed
        ? `runtime screenshots in ${VIEWPORT_PROJECTS.join(", ")}`
        : `no runtime screenshot in ${missing.join(", ")}`,
    };
  });

  const visual: VisualEvidence = {
    present: true,
    validated: problems.length === 0,
    problems,
    runId: report.runId,
    buildDigest: report.identity.buildDigest,
    planPath: VISUAL_PLAN_RELATIVE_PATH,
    planDigest: plan ? computeVisualPlanDigest(plan) : undefined,
    manifestPath: VISUAL_MANIFEST_RELATIVE_PATH,
    manifestPlanDigest: manifest?.planDigest,
    manifestSha256,
    sample: {
      id: manifest?.sample.id ?? plan?.sample.id,
      path: manifest?.sample.path ?? plan?.sample.path,
      sha256: manifest?.sample.sha256,
      width: manifest?.sample.width ?? plan?.sample.width,
      height: manifest?.sample.height ?? plan?.sample.height,
    },
    requiredAssets,
  };

  const knownMessages = new Set(report.issues.map((item) => item.message));
  const added: Issue[] = [];
  const addIssue = (message: string, evidence?: string[]): void => {
    if (knownMessages.has(message)) return;
    knownMessages.add(message);
    added.push(issue("verify:visual-evidence", "implement", message, evidence));
  };
  for (const problem of problems) {
    if (knownMessages.has(problem)) continue;
    knownMessages.add(problem);
    added.push(
      issue(
        "verify:visual-evidence",
        problem.startsWith("design/spec.json:") || !contract.plan ? "design" : "assets",
        problem,
      ),
    );
  }
  const buildBlocked = report.steps.some((step) => step.name === "build" && !step.ok);
  for (const asset of buildBlocked ? [] : requiredAssets) {
    if (asset.status === "passed") continue;
    const missing = VIEWPORT_PROJECTS.filter((project) => !asset.projects.includes(project));
    addIssue(
      `required asset ${asset.id} is not shown in runtime screenshots from verify run ${report.runId} in ${missing.join(", ")}; add or fix a passing browser test that displays it and captures it with game.evidence() in every viewport`,
      asset.screenshots.map((screenshot) => screenshot.path),
    );
  }

  const issues = [...report.issues, ...added];
  return {
    ...report,
    visual,
    issues,
    verdict: issues.length === 0 && report.verdict !== "fail" ? "pass" : "fail",
  };
}

export function visualCriticFields(report: VerifyReport): Record<string, string> {
  const visual = report.visual;
  if (!visual?.present) return {};
  const fields: Record<string, string> = {
    VISUAL_PLAN_PATH: visual.planPath,
    VISUAL_MANIFEST_PATH: visual.manifestPath,
    VISUAL_EVIDENCE: JSON.stringify(visual, null, 2),
  };
  if (visual.sample.path) fields.VISUAL_SAMPLE_PATH = visual.sample.path;
  return fields;
}

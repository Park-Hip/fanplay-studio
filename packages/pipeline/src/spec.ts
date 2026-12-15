import { existsSync, readFileSync } from "node:fs";
import type { PipelineConfig } from "./config.ts";
import type { GamePaths } from "./paths.ts";
import {
  validateVisualPlan,
  VISUAL_PLAN_RELATIVE_PATH,
  type VisualPlan,
} from "./visual-contract.ts";

/**
 * How an objective in `design/spec.json` is proven:
 * - `test`: a gameplay test titled `[<id>] ...` passes in every viewport;
 * - `playthrough`: the shared playthrough contract clears the stored solutions in every viewport;
 * - `visual`: the critic judges it from the screenshots.
 */
type VerifyKind = "test" | "playthrough" | "visual";
const VERIFY_KINDS: readonly VerifyKind[] = ["test", "playthrough", "visual"];

export interface Objective {
  id: string;
  action: string;
  expected: string;
  verify: VerifyKind;
}

interface SpecLevel {
  id: number;
  solution: readonly unknown[];
  [field: string]: unknown;
}

/** The machine-readable half of the design. `GAME_DESIGN.md` is the human-readable half. */
export interface GameSpec {
  schemaVersion: 1;
  title: { en: string; vi: string };
  summary: string;
  levels: SpecLevel[];
  objectives: Objective[];
}

/** The numbered sections every `GAME_DESIGN.md` has, in order (see the GDD template). */
export const GDD_SECTIONS = 9;

const OBJECTIVE_ID = /^AC[1-9][0-9]*$/;
const TITLE_MAX = 40;

function text(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/** Checks a parsed spec; returns it typed when every rule holds, plus every problem found. */
export function validateSpec(
  raw: unknown,
  limits: PipelineConfig["spec"],
): { spec: GameSpec | undefined; problems: string[] } {
  const problems: string[] = [];
  const root = asRecord(raw);
  if (!root) return { spec: undefined, problems: ["spec.json must be a JSON object"] };
  if (root.schemaVersion !== 1) problems.push("schemaVersion must be 1");

  const title = asRecord(root.title);
  for (const language of ["en", "vi"] as const) {
    const value = title?.[language];
    if (!text(value)) problems.push(`title.${language} must be a non-empty string`);
    else if (value.length > TITLE_MAX)
      problems.push(`title.${language} must be at most ${String(TITLE_MAX)} characters`);
  }
  if (!text(root.summary)) problems.push("summary must be a non-empty string");

  const levels = Array.isArray(root.levels) ? root.levels : [];
  if (levels.length < limits.minLevels) {
    problems.push(`levels must hold at least ${String(limits.minLevels)} levels`);
  }
  levels.forEach((entry: unknown, index) => {
    const level = asRecord(entry);
    const at = `levels[${String(index)}]`;
    if (!level) {
      problems.push(`${at} must be an object`);
      return;
    }
    if (level.id !== index + 1) problems.push(`${at}.id must be ${String(index + 1)}`);
    if (!Array.isArray(level.solution) || level.solution.length === 0) {
      problems.push(`${at}.solution must be a non-empty array of steps`);
    }
  });

  const objectives = Array.isArray(root.objectives) ? root.objectives : [];
  if (objectives.length < limits.minObjectives) {
    problems.push(`objectives must hold at least ${String(limits.minObjectives)} entries`);
  }
  const seen = new Set<string>();
  objectives.forEach((entry: unknown, index) => {
    const objective = asRecord(entry);
    const at = `objectives[${String(index)}]`;
    if (!objective) {
      problems.push(`${at} must be an object`);
      return;
    }
    const id = objective.id;
    if (typeof id !== "string" || !OBJECTIVE_ID.test(id)) {
      problems.push(`${at}.id must look like AC1, AC2, ...`);
    } else if (seen.has(id)) problems.push(`${at}.id ${id} is duplicated`);
    else seen.add(id);
    if (!text(objective.action)) problems.push(`${at}.action must be a non-empty string`);
    if (!text(objective.expected)) problems.push(`${at}.expected must be a non-empty string`);
    if (!VERIFY_KINDS.includes(objective.verify as VerifyKind)) {
      problems.push(`${at}.verify must be one of ${VERIFY_KINDS.join(", ")}`);
    }
  });
  if (!objectives.some((entry: unknown) => asRecord(entry)?.verify === "test")) {
    problems.push('at least one objective must have "verify": "test"');
  }
  return { spec: problems.length === 0 ? (raw as GameSpec) : undefined, problems };
}

/** Problems with `GAME_DESIGN.md`: missing, unfinished, or without the template's sections. */
export function gddProblems(markdown: string | undefined): string[] {
  if (markdown === undefined) return ["GAME_DESIGN.md is missing"];
  const problems: string[] = [];
  if (/\bTODO\b/.test(markdown)) problems.push("GAME_DESIGN.md still contains TODO");
  let from = 0;
  for (let section = 1; section <= GDD_SECTIONS; section += 1) {
    const match = new RegExp(`^## ${String(section)}\\. `, "m").exec(markdown.slice(from));
    if (!match) {
      problems.push(`GAME_DESIGN.md is missing section "## ${String(section)}. ..." (in order)`);
      continue;
    }
    from += match.index + match[0].length;
  }
  return problems;
}

export interface DesignGateOptions {
  /**
   * When true, a run must carry a visual plan. When false (the default, for
   * legacy callers such as `verify`), a missing plan is fine but a plan that
   * is present is still schema-checked.
   */
  requireVisualPlan?: boolean;
}

/**
 * Whether `text` names `id` as a full kebab-case identifier, not as a substring
 * of a longer word: a letter, digit or dash on either side means the id is only
 * part of another token (for example `tree` inside `street` or `treehouse`).
 * Ids reaching this helper passed `validateVisualPlan`, so they contain only
 * `[a-z0-9-]` and need no further escaping in the pattern.
 */
function namesAssetId(text: string, id: string): boolean {
  return new RegExp(`(?<![A-Za-z0-9-])${id}(?![A-Za-z0-9-])`).test(text);
}

/**
 * The visual objectives that prove required assets on screen: every required
 * asset id from the plan must appear as a full id in the action or expected
 * text of at least one `verify: "visual"` objective. One objective may name
 * several ids; naming only some of them still fails for the missing ones.
 */
function visualObjectiveProblems(
  spec: GameSpec | undefined,
  plan: VisualPlan | undefined,
): string[] {
  if (!spec || !plan) return [];
  const requiredIds = plan.assets.filter((asset) => asset.required).map((asset) => asset.id);
  if (requiredIds.length === 0) return [];
  const visualObjectives = spec.objectives.filter((objective) => objective.verify === "visual");
  const missingIds = requiredIds.filter(
    (id) =>
      !visualObjectives.some((objective) =>
        namesAssetId(`${objective.action}\n${objective.expected}`, id),
      ),
  );
  if (missingIds.length === 0) return [];
  return [
    `design/spec.json: objectives with "verify": "visual" must name every required visual asset id as a full id in action or expected (missing: ${missingIds.join(", ")}) so screenshots can prove those assets appear on screen`,
  ];
}

/**
 * The design gate: the GDD, the spec, and - when required or present - the
 * visual plan pass their checks. The visual plan check is schema-only
 * (`validateVisualPlan`): the sample image and manifest do not exist yet at
 * design time, because the pipeline creates them in a later step.
 */
export function designGate(
  paths: GamePaths,
  limits: PipelineConfig["spec"],
  options: DesignGateOptions = {},
): { spec: GameSpec | undefined; problems: string[] } {
  const gdd = existsSync(paths.gdd) ? readFileSync(paths.gdd, "utf8") : undefined;
  const problems = gddProblems(gdd);

  let spec: GameSpec | undefined;
  if (!existsSync(paths.spec)) {
    problems.push("design/spec.json is missing");
  } else {
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(paths.spec, "utf8"));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      problems.push(`design/spec.json is not valid JSON: ${message}`);
    }
    if (raw !== undefined) {
      const checked = validateSpec(raw, limits);
      spec = checked.spec;
      problems.push(...checked.problems.map((problem) => `design/spec.json: ${problem}`));
    }
  }

  let plan: VisualPlan | undefined;
  const visualPlanPath = paths.visualPlan;
  if (!existsSync(visualPlanPath)) {
    if (options.requireVisualPlan === true) {
      problems.push(`${VISUAL_PLAN_RELATIVE_PATH} is missing`);
    }
  } else {
    let rawPlan: unknown;
    try {
      rawPlan = JSON.parse(readFileSync(visualPlanPath, "utf8"));
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      problems.push(`${VISUAL_PLAN_RELATIVE_PATH} is not valid JSON: ${message}`);
    }
    if (rawPlan !== undefined) {
      const checkedPlan = validateVisualPlan(rawPlan);
      plan = checkedPlan.plan;
      problems.push(
        ...checkedPlan.problems.map((problem) => `${VISUAL_PLAN_RELATIVE_PATH}: ${problem}`),
      );
    }
  }

  problems.push(...visualObjectiveProblems(spec, plan));
  return { spec: problems.length === 0 ? spec : undefined, problems };
}

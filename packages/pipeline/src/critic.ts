import { VIEWPORT_PROJECTS, type ObjectiveStatus } from "./e2e-report.ts";
import { issue, type Issue } from "./issues.ts";
import type { GameSpec } from "./spec.ts";
import type { VerifyReport } from "./verify.ts";

export { prepareVisualEvidence, visualCriticFields } from "./visual-evidence.ts";
export type {
  VisualAssetEvidence,
  VisualEvidence,
  VisualRuntimeScreenshot,
  VisualSampleEvidence,
} from "./visual-evidence.ts";

const SCORE_KEYS = ["clarity", "rules_match_design", "layout", "feedback", "polish"] as const;
const CRITIC_OWNERS = ["design", "assets", "implement"] as const;
type ScoreKey = (typeof SCORE_KEYS)[number];

export interface Critique {
  buildDigest: string;
  verifyRunId: string;
  verdict: "ready" | "not_ready";
  scores: Record<ScoreKey, number>;
  summary: string;

  objectives: ObjectiveStatus[];
  issues: Issue[];

  notes: string[];
}

function record(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export function bindCritique(
  raw: unknown,
  report: VerifyReport,
  spec: GameSpec,
  minScore: number,
): Critique | string {
  const value = record(raw);
  if (value.build_digest !== report.identity.buildDigest) {
    return `critic reviewed build ${String(value.build_digest)}, not ${report.identity.buildDigest}`;
  }
  if (
    (report.visual?.present || value.verify_run_id !== undefined) &&
    value.verify_run_id !== report.runId
  ) {
    const shown =
      value.verify_run_id === undefined
        ? "missing"
        : typeof value.verify_run_id === "string"
          ? value.verify_run_id
          : "unknown";
    return `critic reviewed verify run ${shown}, not ${report.runId}`;
  }
  if (value.verdict !== "ready" && value.verdict !== "not_ready")
    return 'verdict must be "ready" or "not_ready"';
  const rawScores = record(value.scores);
  const scores = {} as Record<ScoreKey, number>;
  for (const key of SCORE_KEYS) {
    const score = rawScores[key];
    if (typeof score !== "number" || !Number.isInteger(score) || score < 1 || score > 5) {
      return `scores.${key} must be an integer from 1 to 5`;
    }
    scores[key] = score;
  }
  const summary = typeof value.summary === "string" ? value.summary.trim() : "";
  if (summary === "") return "summary must be a non-empty string";

  const notes: string[] = [];
  const known = new Set(report.evidence.map((item) => item.path));
  const cite = (paths: string[], where: string): string[] => {
    const kept = paths.filter((p) => known.has(p));
    if (kept.length < paths.length) notes.push(`${where}: dropped evidence not in this verify run`);
    return kept;
  };

  const issues: Issue[] = [];
  for (const [index, entry] of (Array.isArray(value.issues) ? value.issues : []).entries()) {
    const item = record(entry);
    if (item.severity !== "blocking") continue;
    if (!(CRITIC_OWNERS as readonly string[]).includes(String(item.owner))) {
      return `issues[${String(index)}].owner must be "design", "assets" or "implement", got ${String(item.owner)}`;
    }
    const owner = item.owner as (typeof CRITIC_OWNERS)[number];
    const message = typeof item.message === "string" ? item.message.trim() : "";
    if (message === "") continue;
    const evidence = cite(strings(item.evidence), `issues[${String(index)}]`);
    const visualForIssue = report.visual?.present ? report.visual : undefined;
    const assetIds =
      owner === "assets" && visualForIssue
        ? visualForIssue.requiredAssets
            .filter((asset) =>
              asset.screenshots.some((screenshot) => evidence.includes(screenshot.path)),
            )
            .map((asset) => asset.id)
        : [];
    issues.push(issue("critic", owner, message, evidence, assetIds));
  }

  const judged = new Map(
    (Array.isArray(value.objectives) ? value.objectives : []).map((entry) => {
      const item = record(entry);
      return [String(item.id), item] as const;
    }),
  );
  const visual = report.visual?.present ? report.visual : undefined;
  const runEvidencePrefix = `.playtest/verify/${report.runId}/evidence/`;
  const objectives: ObjectiveStatus[] = [];
  for (const objective of spec.objectives.filter((o) => o.verify === "visual")) {
    const item = judged.get(objective.id);
    const evidence = item ? cite(strings(item.evidence), objective.id) : [];
    const note = typeof item?.note === "string" ? item.note : "";
    let status: ObjectiveStatus["status"] =
      item?.verdict === "passed" ? "passed" : item?.verdict === "failed" ? "failed" : "unverified";
    if (status === "passed" && evidence.length === 0) {
      status = "unverified";
      notes.push(
        `${objective.id}: "passed" without a screenshot from this run counts as unverified`,
      );
    }
    const visualReasons: string[] = [];
    const citationGaps: { assetId: string; projects: string[]; paths: string[] }[] = [];
    if (status === "passed" && visual) {
      if (visual.runId !== report.runId || visual.buildDigest !== report.identity.buildDigest) {
        visualReasons.push("visual evidence is stale for this verify run or build");
      }
      if (!visual.validated || visual.problems.length > 0) {
        visualReasons.push("visual plan and manifest are not validated for this build");
      }
      if (visual.requiredAssets.length === 0) {
        visualReasons.push("visual evidence lists no required runtime assets");
      }
      for (const asset of visual.requiredAssets.filter((candidate) =>
        candidate.objectiveIds.includes(objective.id),
      )) {
        const qualifying = asset.screenshots.filter(
          (screenshot) =>
            screenshot.path.startsWith(runEvidencePrefix) && screenshot.path !== visual.sample.path,
        );
        const inventoryMissing = VIEWPORT_PROJECTS.filter(
          (project) => !qualifying.some((screenshot) => screenshot.project === project),
        );
        if (inventoryMissing.length > 0) {
          visualReasons.push(
            `${asset.id} lacks runtime screenshots in ${inventoryMissing.join(", ")}`,
          );
        }
        const citedMissing = VIEWPORT_PROJECTS.filter(
          (project) =>
            qualifying.some((screenshot) => screenshot.project === project) &&
            !qualifying.some(
              (screenshot) => screenshot.project === project && evidence.includes(screenshot.path),
            ),
        );
        if (inventoryMissing.length === 0 && citedMissing.length > 0) {
          citationGaps.push({
            assetId: asset.id,
            projects: citedMissing,
            paths: qualifying
              .filter((screenshot) => citedMissing.includes(screenshot.project))
              .map((screenshot) => screenshot.path),
          });
        }
      }
      if (visualReasons.length > 0) {
        status = "unverified";
        notes.push(`${objective.id}: ${visualReasons.join("; ")}`);
      } else if (citationGaps.length > 0) {
        const detail = citationGaps
          .map(
            (gap) => `${gap.assetId} in ${gap.projects.join(", ")}: cite ${gap.paths.join(", ")}`,
          )
          .join("; ");
        return `${objective.id} claims passed but does not cite runtime screenshots that are in this verify run inventory (${detail}). Keep the verdict only if those screenshots prove the objective; otherwise report unverified or failed with the cited screenshots.`;
      }
    }
    objectives.push({
      id: objective.id,
      verify: "visual",
      status,
      detail: note || `critic: ${status}`,
    });

    const reported =
      status === "failed" &&
      issues.some((item) => item.evidence?.some((p) => evidence.includes(p)) === true);
    if (status !== "passed" && !reported) {
      issues.push(
        issue(
          "critic",
          "implement",
          status === "failed"
            ? `${objective.id} (${objective.expected}) fails on screen: ${note}`
            : visualReasons.length > 0
              ? `${objective.id} (${objective.expected}) lacks proven runtime visibility: ${visualReasons.join("; ")}`
              : `${objective.id} (${objective.expected}) has no screenshot proving it; capture one with game.evidence() in a test`,
          evidence,
        ),
      );
    }
  }

  const low = SCORE_KEYS.filter((key) => scores[key] < minScore);
  if (low.length > 0 && !issues.some((item) => item.source === "critic")) {
    issues.push(
      issue(
        "critic",
        "implement",
        `scores below ${String(minScore)}: ${low.join(", ")}. ${summary}`,
      ),
    );
  }
  if (value.verdict === "not_ready" && issues.length === 0) {
    issues.push(issue("critic", "implement", `critic is not ready to ship: ${summary}`));
  }
  return {
    buildDigest: report.identity.buildDigest,
    verifyRunId: report.runId,
    verdict: issues.length === 0 ? "ready" : "not_ready",
    scores,
    summary,
    objectives,
    issues,
    notes,
  };
}

export function evidenceListing(report: VerifyReport): string {
  return report.evidence
    .map((item) => `- ${item.path} | ${item.project} | ${item.test} | ${item.name}`)
    .join("\n");
}

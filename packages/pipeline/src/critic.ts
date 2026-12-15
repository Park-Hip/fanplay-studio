import type { ObjectiveStatus } from "./e2e-report.ts";
import { issue, type Issue } from "./issues.ts";
import type { GameSpec } from "./spec.ts";
import type { VerifyReport } from "./verify.ts";

const SCORE_KEYS = ["clarity", "rules_match_design", "layout", "feedback", "polish"] as const;
type ScoreKey = (typeof SCORE_KEYS)[number];

/** The critic's report after the pipeline bound it to a build and dropped unprovable claims. */
export interface Critique {
  buildDigest: string;
  verifyRunId: string;
  verdict: "ready" | "not_ready";
  scores: Record<ScoreKey, number>;
  summary: string;
  /** Status of every `visual` objective, judged by the critic from the screenshots. */
  objectives: ObjectiveStatus[];
  issues: Issue[];
  /** What the binding step rejected: stale digest, unknown evidence, inconsistent verdicts. */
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

/**
 * Binds the critic's raw return to the verify run it reviewed. Like GCA's critic gate, the
 * schema and identity are checked in code; unlike GCA, a visual objective only counts as passed
 * when the critic cites a screenshot from this exact run.
 */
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
    const owner = item.owner === "design" ? "design" : "implement";
    const message = typeof item.message === "string" ? item.message.trim() : "";
    if (message === "") continue;
    issues.push(
      issue("critic", owner, message, cite(strings(item.evidence), `issues[${String(index)}]`)),
    );
  }

  const judged = new Map(
    (Array.isArray(value.objectives) ? value.objectives : []).map((entry) => {
      const item = record(entry);
      return [String(item.id), item] as const;
    }),
  );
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
    objectives.push({
      id: objective.id,
      verify: "visual",
      status,
      detail: note || `critic: ${status}`,
    });
    // A failed objective the critic already reported as a blocking issue on the same screenshot
    // is one problem, not two.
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

/** The evidence list as the critic reads it: one screenshot per line. */
export function evidenceListing(report: VerifyReport): string {
  return report.evidence
    .map((item) => `- ${item.path} | ${item.project} | ${item.test} | ${item.name}`)
    .join("\n");
}

import type { Objective } from "./spec.ts";

/** One test in one viewport project, flattened from Playwright's JSON report. */
export interface TestOutcome {
  file: string;
  title: string;
  project: string;
  status: "passed" | "failed" | "skipped";
  error?: string | undefined;
  screenshots: { name: string; path: string }[];
}

export interface ObjectiveStatus {
  id: string;
  verify: Objective["verify"];
  status: "passed" | "failed" | "unverified";
  /** Why, in one line: which tests, viewports or critic verdict decided the status. */
  detail: string;
}

interface JsonResult {
  status?: string;
  errors?: { message?: string }[];
  attachments?: { name?: string; path?: string; contentType?: string }[];
}
interface JsonTest {
  projectName?: string;
  status?: string;
  results?: JsonResult[];
}
interface JsonSpec {
  title?: string;
  file?: string;
  tests?: JsonTest[];
}
interface JsonSuite {
  title?: string;
  file?: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
}

const ESC = String.fromCharCode(27);

function stripAnsi(text: string): string {
  return text
    .split(ESC)
    .map((part, index) => (index === 0 ? part : part.replace(/^\[[0-9;]*m/, "")))
    .join("");
}

function firstLine(text: string | undefined): string | undefined {
  // Playwright colors its messages; strip ANSI codes before keeping the first line.
  const clean = stripAnsi(text ?? "").trim();
  return clean.length > 0 ? clean.split(/\r?\n/).slice(0, 6).join("\n") : undefined;
}

/** Flattens a Playwright JSON report into one outcome per test and project. */
export function parsePlaywrightReport(raw: unknown): TestOutcome[] {
  const outcomes: TestOutcome[] = [];
  const visit = (suite: JsonSuite, file: string) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        const results = test.results ?? [];
        const last = results.at(-1);
        const status =
          test.status === "expected" ? "passed" : test.status === "skipped" ? "skipped" : "failed";
        outcomes.push({
          file: spec.file ?? file,
          title: spec.title ?? "",
          project: test.projectName ?? "",
          status,
          error: status === "failed" ? firstLine(last?.errors?.[0]?.message) : undefined,
          screenshots: results.flatMap((result) =>
            (result.attachments ?? [])
              .filter((a) => a.contentType === "image/png" && a.path && a.name)
              .map((a) => ({ name: a.name ?? "", path: a.path ?? "" })),
          ),
        });
      }
    }
    for (const child of suite.suites ?? []) visit(child, child.file ?? file);
  };
  const root = raw as { suites?: JsonSuite[] };
  for (const suite of root.suites ?? []) visit(suite, suite.file ?? suite.title ?? "");
  return outcomes;
}

/** Objective ids a test title claims, from a leading `[AC1]` or `[AC1][AC2]` prefix. */
export function objectiveIds(title: string): string[] {
  const prefix = /^\s*((?:\[AC[1-9][0-9]*\]\s*)+)/.exec(title)?.[1] ?? "";
  return [...prefix.matchAll(/\[(AC[1-9][0-9]*)\]/g)].map((match) => match[1] ?? "");
}

function judge(
  runs: TestOutcome[],
  projects: readonly string[],
  label: string,
): Omit<ObjectiveStatus, "id" | "verify"> {
  if (runs.length === 0) return { status: "unverified", detail: `no ${label} ran` };
  const failed = runs.filter((run) => run.status === "failed");
  if (failed.length > 0) {
    return {
      status: "failed",
      detail: failed.map((run) => `${run.title} [${run.project}]`).join("; "),
    };
  }
  const missing = projects.filter(
    (project) => !runs.some((run) => run.project === project && run.status === "passed"),
  );
  if (missing.length > 0)
    return { status: "unverified", detail: `${label} did not pass in ${missing.join(", ")}` };
  return {
    status: "passed",
    detail: `${String(runs.length)} runs passed in ${projects.join(", ")}`,
  };
}

/**
 * Coverage of every objective in the spec. An objective without evidence stays `unverified`: it
 * is never dropped from the count, the gap GCA's accuracy metric left open.
 */
export function objectiveCoverage(
  objectives: readonly Objective[],
  outcomes: readonly TestOutcome[],
  projects: readonly string[],
): ObjectiveStatus[] {
  return objectives.map((objective) => {
    if (objective.verify === "visual") {
      return {
        id: objective.id,
        verify: "visual",
        status: "unverified",
        detail: "awaiting the critic",
      };
    }
    const runs =
      objective.verify === "playthrough"
        ? outcomes.filter((run) => run.title.includes("@playthrough"))
        : outcomes.filter((run) => objectiveIds(run.title).includes(objective.id));
    const label =
      objective.verify === "playthrough" ? "playthrough contract" : `test titled [${objective.id}]`;
    return { id: objective.id, verify: objective.verify, ...judge(runs, projects, label) };
  });
}

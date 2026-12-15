import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseProducerReturn, runAgent, type AgentCall, type AgentRun } from "./agents.ts";
import type { AgentName, PipelineConfig } from "./config.ts";
import { bindCritique, evidenceListing, type Critique } from "./critic.ts";
import type { ObjectiveStatus } from "./e2e-report.ts";
import { issue, type Issue } from "./issues.ts";
import { gamePaths, REF_DIR, type GamePaths } from "./paths.ts";
import { freeSlug, installWorkspace, localSlugs, scaffoldGame, slugify } from "./scaffold.ts";
import { designGate, type GameSpec } from "./spec.ts";
import { Journal } from "./state.ts";
import { verifyGame, type VerifyReport } from "./verify.ts";

type Verdict = "PASS" | "FAIL" | "BLOCKED";

export interface RunResult {
  runId: string;
  verdict: Verdict;
  reason: string;
  slug: string;
  gameDir: string;
  title: { en: string; vi: string } | undefined;
  rounds: number;
  objectives: ObjectiveStatus[];
  verify: Pick<VerifyReport, "runId" | "identity" | "tests" | "steps"> | undefined;
  critique: Pick<Critique, "verdict" | "scores" | "summary" | "notes"> | undefined;
  openIssues: Issue[];
  agents: { name: AgentName; durationMs: number; costUsd: number | undefined; outcome: string }[];
  startedAt: string;
  finishedAt: string;
}

/** Side effects the pipeline needs; tests replace them with fakes. */
export interface Runtime {
  takenSlugs(): Promise<Set<string>>;
  scaffold(slug: string, idea: string): Promise<string>;
  install(): Promise<void>;
  runAgent(call: AgentCall): Promise<AgentRun>;
  verify(dir: string, spec: GameSpec, timeoutMs: number): Promise<VerifyReport>;
}

const realRuntime: Runtime = {
  takenSlugs: localSlugs,
  scaffold: (slug, idea) => scaffoldGame(slug, idea),
  install: installWorkspace,
  runAgent,
  verify: verifyGame,
};

interface RunOptions {
  idea: string;
  slug?: string | undefined;
  issue?: number | undefined;
  config: PipelineConfig;
  runtime?: Runtime | undefined;
  log?: ((line: string) => void) | undefined;
}

/** Ends a lượt early with a verdict; any other error is a bug and propagates. */
class Stop extends Error {
  readonly verdict: Verdict;

  constructor(verdict: Verdict, message: string) {
    super(message);
    this.verdict = verdict;
  }
}

function issuesField(issues: readonly Issue[]): string {
  return JSON.stringify(
    issues.map(({ source, message, evidence }) => ({ source, message, evidence })),
    null,
    2,
  );
}

/** One lượt: idea -> design -> implement -> (verify -> critic -> owner-routed repair)* -> verdict. */
export async function runPipeline(options: RunOptions): Promise<RunResult> {
  const runtime = options.runtime ?? realRuntime;
  const config = options.config;
  const log =
    options.log ??
    ((line: string) => {
      process.stderr.write(`${line}\n`);
    });
  const runId = randomUUID();
  const startedAt = new Date().toISOString();
  const idea = options.idea.trim();
  if (idea.length === 0) throw new Error("The idea is empty.");

  const firstLine = idea.split(/\r?\n/).find((line) => line.trim().length > 0) ?? "game";
  const slug =
    options.slug ?? freeSlug(slugify(firstLine.replace(/^#+\s*/, "")), await runtime.takenSlugs());
  const dir = await runtime.scaffold(slug, idea);
  const paths = gamePaths(dir);
  const journal = new Journal(
    paths,
    {
      runId,
      slug,
      issue: options.issue,
      phase: "startup",
      round: 0,
      status: "running",
      buildDigest: undefined,
      verifyRunId: undefined,
    },
    log,
  );
  await journal.update({});
  await journal.event("scaffolded", { message: path.basename(dir) });
  await runtime.install();

  const agents: RunResult["agents"] = [];
  let spec: GameSpec | undefined;
  let report: VerifyReport | undefined;
  let critique: Critique | undefined;
  /** Blocking issues the critic raised last time: the next critic checks they are fixed. */
  let previousCritic: Issue[] = [];
  let open: Issue[] = [];
  let calls = 0;

  const call = async (name: AgentName, fields: Record<string, string>): Promise<AgentRun> => {
    calls += 1;
    const tag = `${String(calls).padStart(2, "0")}-${name}`;
    const writer = name;
    await journal.event("dispatch", {
      agent: name,
      mode: fields.MODE ?? "",
      message: `${name} ${fields.MODE ?? ""}`,
    });
    const run = await runtime.runAgent({
      name,
      writer,
      gameDir: dir,
      fields,
      returnPath: path.join(paths.returnsDir, `${tag}.json`),
      logPath: path.join(paths.logsDir, `${tag}.log`),
      limits: config.agents[name],
    });
    agents.push({
      name,
      durationMs: run.durationMs,
      costUsd: run.costUsd,
      outcome: run.problem ?? "returned",
    });
    await journal.event("returned", {
      agent: name,
      problem: run.problem,
      changed: run.ownership.changed,
      reverted: run.ownership.reverted,
      message:
        run.problem ??
        `${String(run.ownership.changed.length)} files changed${run.ownership.reverted.length > 0 ? `, ${String(run.ownership.reverted.length)} out-of-scope writes reverted` : ""}`,
    });
    return run;
  };

  const design = async (mode: "create" | "revise", issues: readonly Issue[]): Promise<string> => {
    await journal.update({ phase: "design" });
    let pending = [...issues];
    let currentMode = mode;
    for (let attempt = 0; attempt <= config.pipeline.designRetries; attempt += 1) {
      const run = await call("design-agent", {
        MODE: currentMode,
        GAME_DIR: dir,
        PROMPT_PATH: paths.prompt,
        GDD_PATH: paths.gdd,
        SPEC_PATH: paths.spec,
        VISUAL_PLAN_PATH: paths.visualPlan,
        REF_DIR,
        MIN_LEVELS: String(config.spec.minLevels),
        MIN_OBJECTIVES: String(config.spec.minObjectives),
        ...(pending.length > 0 ? { ISSUES: issuesField(pending) } : {}),
      });
      if (run.problem) throw new Stop("BLOCKED", run.problem);
      const returned = parseProducerReturn(run.returned);
      if (typeof returned === "string")
        throw new Stop("BLOCKED", `design-agent return: ${returned}`);
      if (returned.status === "blocked")
        throw new Stop("BLOCKED", `design-agent blocked: ${returned.summary}`);
      const gate = designGate(paths, config.spec, { requireVisualPlan: true });
      if (gate.spec) {
        spec = gate.spec;
        await syncTitle(paths, spec.title.en);
        await journal.event("design gate passed", { message: returned.summary });
        return returned.summary;
      }
      await journal.event("design gate blocked", {
        problems: gate.problems,
        message: gate.problems.join("; "),
      });
      pending = gate.problems.map((problem) => issue("gate:design", "design", problem));
      currentMode = "revise";
    }
    throw new Stop(
      "BLOCKED",
      `the design gate still fails: ${pending.map((i) => i.message).join("; ")}`,
    );
  };

  const implement = async (
    mode: "create" | "fix",
    issues: readonly Issue[],
    designChanges?: string,
  ): Promise<Issue[]> => {
    await journal.update({ phase: "implement" });
    const run = await call("implement-agent", {
      MODE: mode,
      GAME_DIR: dir,
      PROMPT_PATH: paths.prompt,
      GDD_PATH: paths.gdd,
      SPEC_PATH: paths.spec,
      REF_DIR,
      ...(report ? { VERIFY_REPORT: paths.verifyReport } : {}),
      ...(issues.length > 0 ? { ISSUES: issuesField(issues) } : {}),
      ...(designChanges ? { DESIGN_CHANGES: designChanges } : {}),
    });
    if (run.problem) throw new Stop("BLOCKED", run.problem);
    const returned = parseProducerReturn(run.returned);
    if (typeof returned === "string")
      throw new Stop("BLOCKED", `implement-agent return: ${returned}`);
    // Out-of-scope writes are already reverted; the fixer learns about them next round.
    const reverted = run.ownership.reverted.map((file) =>
      issue(
        "gate:ownership",
        "implement",
        `your write to ${file} was reverted: it is outside src/, e2e/ and public/ or a locked file`,
      ),
    );
    return [
      ...reverted,
      ...returned.issues.map((item) => issue("implement-agent", item.owner, item.message)),
    ];
  };

  const criticize = async (
    current: VerifyReport,
    previous: readonly Issue[],
  ): Promise<Critique> => {
    await journal.update({ phase: "critic" });
    if (!spec) throw new Error("no spec");
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const run = await call("critic-agent", {
        GAME_DIR: dir,
        GDD_PATH: paths.gdd,
        SPEC_PATH: paths.spec,
        REF_DIR,
        BUILD_DIGEST: current.identity.buildDigest,
        VERIFY_RUN_ID: current.runId,
        OBJECTIVES: JSON.stringify(current.objectives, null, 2),
        EVIDENCE: evidenceListing(current),
        ...(previous.length > 0 ? { PREVIOUS_ISSUES: issuesField(previous) } : {}),
      });
      if (run.problem) throw new Stop("BLOCKED", run.problem);
      const bound = bindCritique(run.returned, current, spec, config.critic.minScore);
      if (typeof bound !== "string") {
        await mkdir(path.dirname(paths.criticReport), { recursive: true });
        await writeFile(paths.criticReport, `${JSON.stringify(bound, null, 2)}\n`);
        await journal.event("critic", {
          verdict: bound.verdict,
          scores: bound.scores,
          message: `${bound.verdict}: ${bound.summary}`,
        });
        return bound;
      }
      await journal.event("critic return rejected", { message: bound });
    }
    throw new Stop("BLOCKED", "the critic twice returned a report the gate could not bind");
  };

  let verdict: Verdict;
  let reason: string;
  let round = 0;
  try {
    await design("create", []);
    let carried = await implement("create", []);
    for (;;) {
      await journal.update({ phase: "verify", round });
      if (!spec) throw new Error("no spec");
      report = await runtime.verify(dir, spec, config.pipeline.verifyTimeoutMinutes * 60_000);
      await journal.update({ buildDigest: report.identity.buildDigest, verifyRunId: report.runId });
      await journal.event("verified", {
        verdict: report.verdict,
        tests: report.tests,
        message: `${report.verdict}, ${String(report.tests.passed)} passed / ${String(report.tests.failed)} failed`,
      });
      open = [...carried, ...report.issues];
      const infra = open.filter((item) => item.owner === "infra");
      if (infra.length > 0)
        throw new Stop(
          "BLOCKED",
          `infrastructure problem, not the game: ${infra[0]?.message ?? ""}`,
        );
      critique = undefined;
      if (open.length === 0) {
        critique = await criticize(report, previousCritic);
        previousCritic = critique.issues;
        open = critique.issues;
      }
      if (open.length === 0) {
        verdict = "PASS";
        reason = `verified and approved by the critic after ${String(round)} repair round(s)`;
        break;
      }
      if (round >= config.pipeline.maxRepairRounds) {
        verdict = "FAIL";
        reason = `${String(open.length)} blocking issue(s) left after ${String(round)} repair round(s)`;
        break;
      }
      round += 1;
      await journal.update({ phase: "repair", round });
      const designIssues = open.filter((item) => item.owner === "design");
      const implementIssues = open.filter((item) => item.owner !== "design");
      const changes = designIssues.length > 0 ? await design("revise", designIssues) : undefined;
      carried = await implement("fix", implementIssues, changes);
    }
  } catch (error: unknown) {
    if (!(error instanceof Stop)) throw error;
    verdict = error.verdict;
    reason = error.message;
  }

  await journal.update({ phase: "done", status: verdict });
  await journal.event("finished", { verdict, message: `${verdict}: ${reason}` });
  const objectives = report
    ? report.objectives.map(
        (objective) => critique?.objectives.find((c) => c.id === objective.id) ?? objective,
      )
    : [];
  return {
    runId,
    verdict,
    reason,
    slug,
    gameDir: dir,
    title: spec?.title,
    rounds: round,
    objectives,
    verify: report && {
      runId: report.runId,
      identity: report.identity,
      tests: report.tests,
      steps: report.steps,
    },
    critique: critique && {
      verdict: critique.verdict,
      scores: critique.scores,
      summary: critique.summary,
      notes: critique.notes,
    },
    openIssues: verdict === "PASS" ? [] : open,
    agents,
    startedAt,
    finishedAt: new Date().toISOString(),
  };
}

/** The page title follows the design's English title; the pipeline owns index.html. */
async function syncTitle(paths: GamePaths, title: string): Promise<void> {
  const file = path.join(paths.dir, "index.html");
  const escaped = title.replace(
    /[&<>"]/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] ?? c,
  );
  await writeFile(
    file,
    (await readFile(file, "utf8")).replace(/<title>[^<]*<\/title>/, `<title>${escaped}</title>`),
  );
}

import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseProducerReturn, runAgent, type AgentCall, type AgentRun } from "./agents.ts";
import type { AgentName, PipelineConfig } from "./config.ts";
import { bindCritique, evidenceListing, type Critique } from "./critic.ts";
import type { ObjectiveStatus } from "./e2e-report.ts";
import { sha256 } from "./hash.ts";
import { issue, type Issue } from "./issues.ts";
import { gamePaths, REF_DIR, type GamePaths } from "./paths.ts";
import {
  createCloudflareClientFromEnv,
  generateProductionAssets,
  generateProductionSample,
  refinedPlanProblems,
  type ProductionOutputSize,
  type ProductionSample,
} from "./production-assets.ts";
import { freeSlug, installWorkspace, localSlugs, scaffoldGame, slugify } from "./scaffold.ts";
import { designGate, type GameSpec } from "./spec.ts";
import { Journal } from "./state.ts";
import { verifyGame, type VerifyReport } from "./verify.ts";
import { visualCriticFields } from "./visual-evidence.ts";
import {
  checkVisualContract,
  computeVisualPlanDigest,
  validateVisualPlan,
  type VisualPlan,
} from "./visual-contract.ts";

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

export interface Runtime {
  takenSlugs(): Promise<Set<string>>;
  scaffold(slug: string, idea: string): Promise<string>;
  install(): Promise<void>;
  runAgent(call: AgentCall): Promise<AgentRun>;
  generateSample(dir: string, plan: VisualPlan): Promise<ProductionSample>;
  generateAssets(
    dir: string,
    plan: VisualPlan,
    sample: ProductionSample,
    output: ProductionOutputSize,
  ): Promise<unknown>;
  verify(dir: string, spec: GameSpec, timeoutMs: number): Promise<VerifyReport>;
}

const realRuntime: Runtime = {
  takenSlugs: localSlugs,
  scaffold: (slug, idea) => scaffoldGame(slug, idea),
  install: installWorkspace,
  runAgent,
  generateSample: (dir, plan) =>
    generateProductionSample(dir, plan, createCloudflareClientFromEnv()),
  generateAssets: (dir, plan, sample, output) =>
    generateProductionAssets(dir, plan, sample, createCloudflareClientFromEnv(), output),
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

class Stop extends Error {
  readonly verdict: Verdict;
  readonly phase: string | undefined;

  constructor(verdict: Verdict, message: string, phase?: string) {
    super(message);
    this.verdict = verdict;
    this.phase = phase;
  }
}

function scrubSecrets(message: string): string {
  let result = message;
  for (const name of ["CLOUDFLARE_ACCOUNT_ID", "CLOUDFLARE_API_TOKEN"]) {
    const value = process.env[name]?.trim();
    if (value) result = result.split(value).join("[redacted]");
  }
  return result.replace(/\s+/g, " ").trim();
}

function issuesField(issues: readonly Issue[]): string {
  return JSON.stringify(
    issues.map(({ source, message, evidence }) => ({ source, message, evidence })),
    null,
    2,
  );
}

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
  let visualPlan: VisualPlan | undefined;
  let report: VerifyReport | undefined;
  let critique: Critique | undefined;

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
        const checkedPlan = validateVisualPlan(
          JSON.parse(await readFile(paths.visualPlan, "utf8")) as unknown,
        );
        visualPlan = checkedPlan.plan;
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
      ...(existsSync(paths.visualManifest) ? { VISUAL_MANIFEST_PATH: paths.visualManifest } : {}),
      ...(report ? { VERIFY_REPORT: paths.verifyReport } : {}),
      ...(issues.length > 0 ? { ISSUES: issuesField(issues) } : {}),
      ...(designChanges ? { DESIGN_CHANGES: designChanges } : {}),
    });
    if (run.problem) throw new Stop("BLOCKED", run.problem);
    const returned = parseProducerReturn(run.returned);
    if (typeof returned === "string")
      throw new Stop("BLOCKED", `implement-agent return: ${returned}`);

    const reverted = run.ownership.reverted.map((file) =>
      issue(
        "gate:ownership",
        "implement",
        `your write to ${file} was reverted: it is outside src/, e2e/ and public/, it is in pipeline-owned public/generated/, or it is a locked file`,
      ),
    );
    return [
      ...reverted,
      ...returned.issues.map((item) => issue("implement-agent", item.owner, item.message)),
    ];
  };

  const assetsStop = (message: string): Stop =>
    new Stop("BLOCKED", `production assets blocked: ${message}`, "assets");

  const produceAssets = async (): Promise<void> => {
    if (!visualPlan) throw assetsStop("no validated visual plan");
    const planned = visualPlan;
    await journal.update({ phase: "assets" });
    let sample: ProductionSample;
    try {
      sample = await runtime.generateSample(dir, planned);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw assetsStop(
        `sample generation failed for ${planned.sample.id}: ${scrubSecrets(message)}`,
      );
    }
    await journal.event("production sample generated", {
      message: `${sample.path} ${String(sample.width)}x${String(sample.height)}`,
    });

    const sampleAbsolute = path.join(dir, planned.sample.path);
    const planSnapshot = await readFile(paths.visualPlan);
    const gddSnapshot = await readFile(paths.gdd);
    const specSnapshot = await readFile(paths.spec);
    const sampleSnapshot = await readFile(sampleAbsolute);
    const restoreFrozen = async (): Promise<void> => {
      await writeFile(paths.visualPlan, planSnapshot);
      await writeFile(paths.gdd, gddSnapshot);
      await writeFile(paths.spec, specSnapshot);
      await writeFile(sampleAbsolute, sampleSnapshot);
    };

    let refined: VisualPlan | undefined;
    let pendingProblems: string[] = [];
    for (
      let attempt = 0;
      attempt <= config.pipeline.designRetries && refined === undefined;
      attempt += 1
    ) {
      const run = await call("design-agent", {
        MODE: "crop-refine",
        GAME_DIR: dir,
        VISUAL_PLAN_PATH: paths.visualPlan,
        SAMPLE_PATH: sampleAbsolute,
        ...(pendingProblems.length > 0
          ? {
              ISSUES: issuesField(
                pendingProblems.map((problem) => issue("gate:assets", "design", problem)),
              ),
            }
          : {}),
      });
      if (run.problem) throw assetsStop(`crop refinement failed: ${run.problem}`);
      const returned = parseProducerReturn(run.returned);
      if (typeof returned === "string") throw assetsStop(`crop refinement return: ${returned}`);
      if (returned.status === "blocked")
        throw assetsStop(`crop refinement blocked by design-agent: ${returned.summary}`);

      const problems: string[] = [];
      if (run.ownership.reverted.length > 0) {
        problems.push(
          `out-of-scope writes were reverted during crop refinement: ${run.ownership.reverted.join(", ")}`,
        );
      }
      let currentPlan: VisualPlan | undefined;
      let rawPlan: unknown;
      try {
        rawPlan = JSON.parse(await readFile(paths.visualPlan, "utf8")) as unknown;
      } catch (error: unknown) {
        const message = error instanceof Error ? error.message : String(error);
        problems.push(`design/visual-plan.json is not valid JSON: ${message}`);
      }
      if (rawPlan !== undefined) {
        const checked = validateVisualPlan(rawPlan);
        currentPlan = checked.plan;
        problems.push(...checked.problems.map((problem) => `design/visual-plan.json: ${problem}`));
        if (checked.plan) problems.push(...refinedPlanProblems(planned, checked.plan));
      }
      const gate = designGate(paths, config.spec, { requireVisualPlan: true });
      for (const problem of gate.problems) {
        if (!problems.includes(problem)) problems.push(problem);
      }
      const frozenFiles: { label: string; file: string; snapshot: Buffer }[] = [
        { label: "GAME_DESIGN.md", file: paths.gdd, snapshot: gddSnapshot },
        { label: "design/spec.json", file: paths.spec, snapshot: specSnapshot },
        { label: planned.sample.path, file: sampleAbsolute, snapshot: sampleSnapshot },
      ];
      for (const frozen of frozenFiles) {
        try {
          const current = await readFile(frozen.file);
          if (sha256(current) !== sha256(frozen.snapshot)) {
            problems.push(`${frozen.label} is frozen during crop refinement and must not change`);
          }
        } catch (error: unknown) {
          const message = error instanceof Error ? error.message : String(error);
          problems.push(`${frozen.label} could not be read after crop refinement: ${message}`);
        }
      }

      if (problems.length === 0 && currentPlan) {
        refined = currentPlan;
        break;
      }
      pendingProblems = problems;
      await restoreFrozen();
      await journal.event("crop refinement rejected", {
        problems,
        message: problems.join("; "),
      });
    }
    if (!refined) {
      throw assetsStop(
        `crop refinement still fails after ${String(config.pipeline.designRetries + 1)} attempt(s): ${pendingProblems.join("; ")}`,
      );
    }
    visualPlan = refined;
    try {
      await runtime.generateAssets(dir, refined, sample, {
        width: config.pipeline.assetOutputWidth,
        height: config.pipeline.assetOutputHeight,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      throw assetsStop(scrubSecrets(message));
    }
    const contract = await checkVisualContract(dir);
    if (!contract.present || contract.problems.length > 0) {
      throw assetsStop(
        `checkVisualContract failed: ${contract.problems.join("; ") || "visual contract is not present"}`,
      );
    }
    await journal.event("production assets published", {
      message: `${String(refined.assets.length)} asset(s) from ${sample.path}`,
    });
  };

  const ensureProductionAssets = async (): Promise<void> => {
    if (!visualPlan) return;
    const contract = await checkVisualContract(dir);
    if (
      contract.present &&
      contract.problems.length === 0 &&
      contract.manifest?.planDigest === computeVisualPlanDigest(visualPlan)
    ) {
      await journal.event("production assets match plan", { message: paths.visualManifest });
      return;
    }
    await produceAssets();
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
        ...visualCriticFields(current),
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
  let stopPhase: string | undefined;
  let round = 0;
  try {
    await design("create", []);
    await ensureProductionAssets();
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
      await ensureProductionAssets();
      carried = await implement("fix", implementIssues, changes);
    }
  } catch (error: unknown) {
    if (!(error instanceof Stop)) throw error;
    verdict = error.verdict;
    reason = error.message;
    stopPhase = error.phase;
  }

  if (stopPhase) {
    await journal.event("stopped", { stopPhase, verdict, message: reason });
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

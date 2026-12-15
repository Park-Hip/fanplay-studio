import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { loadConfig } from "./config.ts";
import { deliver, type Delivery } from "./deliver.ts";
import { gameDir, gamePaths, UsageError } from "./paths.ts";
import { runPipeline, type RunResult } from "./pipeline.ts";
import { preflight } from "./preflight.ts";
import { issueComment, objectivesTable } from "./report.ts";
import { installWorkspace, scaffoldGame } from "./scaffold.ts";
import { designGate } from "./spec.ts";
import { verifyGame } from "./verify.ts";

const USAGE = `Usage: pnpm fanplay <command>

  run --idea-file <f> [--slug <s>] [--issue <n>] [--out <f>] [--deliver]
      One lượt: design, implement, verify, critic, repair. --deliver pushes a branch, opens a PR
      and publishes the playtest (needs GH_TOKEN, GITHUB_REPOSITORY, FANPLAY_PAGES_URL).
  new <slug> --idea-file <f>     Scaffold games/<slug> from templates/game without agents.
  verify <slug>                  Check, build and play games/<slug>; prints objective coverage.
  comment --result <f> [--run-url <u>]   Print the end-of-lượt issue comment.
  preflight                      Prove the agent models (and with --deliver, GitHub) answer.
`;

interface Outcome {
  result: RunResult | undefined;
  delivery: Delivery | undefined;
}

function env(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new UsageError(`${name} is required for --deliver.`);
  return value;
}

async function readIdea(file: string | undefined): Promise<string> {
  if (!file) throw new UsageError("--idea-file is required.");
  return readFile(file, "utf8");
}

async function main(argv: string[]): Promise<number> {
  const [command, ...rest] = argv;
  const { values, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      "idea-file": { type: "string" },
      slug: { type: "string" },
      issue: { type: "string" },
      out: { type: "string" },
      deliver: { type: "boolean", default: false },
      result: { type: "string" },
      "run-url": { type: "string" },
    },
  });
  const issue = values.issue === undefined ? undefined : Number(values.issue);
  if (issue !== undefined && (!Number.isInteger(issue) || issue <= 0))
    throw new UsageError("--issue must be a positive integer.");

  switch (command) {
    case "run": {
      const idea = await readIdea(values["idea-file"]);
      const target = values.deliver
        ? { repo: env("GITHUB_REPOSITORY"), token: env("GH_TOKEN") }
        : undefined;
      const problems = await preflight(loadConfig(), target);
      if (problems.length > 0) throw new Error(`Preflight failed:\n- ${problems.join("\n- ")}`);
      const outcome: Outcome = { result: undefined, delivery: undefined };
      outcome.result = await runPipeline({ idea, slug: values.slug, issue, config: loadConfig() });
      // A BLOCKED lượt has no game worth a PR; its files stay in the run's artifact.
      if (target && outcome.result.verdict !== "BLOCKED") {
        outcome.delivery = await deliver(outcome.result, {
          ...target,
          pagesUrl: env("FANPLAY_PAGES_URL"),
          runUrl: process.env.RUN_URL,
          issue,
        });
      }
      if (values.out) await writeFile(values.out, `${JSON.stringify(outcome, null, 2)}\n`);
      process.stdout.write(
        `${JSON.stringify({ verdict: outcome.result.verdict, reason: outcome.result.reason, slug: outcome.result.slug, ...outcome.delivery }, null, 2)}\n`,
      );
      return outcome.result.verdict === "PASS" ? 0 : 1;
    }
    case "new": {
      const slug = positionals[0];
      if (!slug) throw new UsageError("new needs a <slug>.");
      const dir = await scaffoldGame(slug, await readIdea(values["idea-file"]));
      await installWorkspace();
      process.stdout.write(`${dir}\n`);
      return 0;
    }
    case "verify": {
      const slug = positionals[0];
      if (!slug) throw new UsageError("verify needs a <slug>.");
      const dir = gameDir(slug);
      const gate = designGate(gamePaths(dir), loadConfig().spec);
      if (!gate.spec)
        throw new UsageError(
          `The design of ${slug} does not pass its gate:\n- ${gate.problems.join("\n- ")}`,
        );
      const report = await verifyGame(
        dir,
        gate.spec,
        loadConfig().pipeline.verifyTimeoutMinutes * 60_000,
      );
      process.stdout.write(`${objectivesTable(report.objectives)}\n\n`);
      for (const item of report.issues) process.stdout.write(`- [${item.owner}] ${item.message}\n`);
      process.stdout.write(
        `\n${report.verdict.toUpperCase()} (visual objectives need the critic) - ${path.relative(process.cwd(), gamePaths(dir).verifyReport)}\n`,
      );
      return report.verdict === "pass" ? 0 : 1;
    }
    case "comment": {
      const file = values.result;
      const outcome: Outcome =
        file && existsSync(file)
          ? (JSON.parse(await readFile(file, "utf8")) as Outcome)
          : { result: undefined, delivery: undefined };
      process.stdout.write(issueComment(outcome.result, outcome.delivery, values["run-url"]));
      return 0;
    }
    case "preflight": {
      const target = values.deliver
        ? { repo: env("GITHUB_REPOSITORY"), token: env("GH_TOKEN") }
        : undefined;
      const problems = await preflight(loadConfig(), target);
      for (const problem of problems) process.stderr.write(`- ${problem}\n`);
      process.stdout.write(problems.length === 0 ? "Preflight OK\n" : "");
      return problems.length === 0 ? 0 : 1;
    }
    default:
      process.stdout.write(USAGE);
      return command === undefined || command === "help" ? 0 : 2;
  }
}

main(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  },
);

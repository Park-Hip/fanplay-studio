import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { resolveCiScope, runCiScope } from "./ci-scope.ts";
import { checkContract, CONTRACT_FILES } from "./contract.ts";
import { checkGamePr } from "./game-pr.ts";
import { formatGateEvalReport, runGateEval } from "./gate-eval.ts";
import { mergeGamePr } from "./merge-pr.ts";
import { createGame } from "./new-game.ts";
import { runNext } from "./next.ts";
import { packageGame } from "./package-game.ts";
import { previewSiteFromEnv, publishPreview } from "./preview.ts";
import { issueRef, writePrBody } from "./pr-body.ts";
import { checkQuarantine, formatQuarantineReport, runQuarantineSuites } from "./quarantine.ts";
import { runStep } from "./run.ts";
import { formatVerifySummary, readVerifyReport, reportPath, verifyGame } from "./verify.ts";
import {
  assertSlug,
  gameDir,
  listGames,
  readManifest,
  ROOT,
  TEMPLATE_DIR,
  UsageError,
} from "./workspace.ts";

const USAGE = `Fanplay game factory

  pnpm factory new <slug> --title "<title>"   Create games/<slug> from the template
  pnpm factory verify <slug|template>         Typecheck, build, readiness check, e2e → PASS/FAIL/BLOCKED
  pnpm factory package <slug>                 Zip the verified build for the Developer Portal
  pnpm factory preview <slug>                 Publish the verified build to the preview site
  pnpm factory sync-contract <slug>           Copy the template's contract files into a game
  pnpm factory check-contracts                Fail if any game's contract files differ from the template
  pnpm factory check-quarantine               Validate @quarantine metadata and 7-day expiry across e2e suites
  pnpm factory run-quarantine                 Run active @quarantine Playwright suites and report results
  pnpm factory eval-gates                     Run the 4-case anti-cheating gate regression eval suite
  pnpm factory ci-scope [--event <name>] [--base <ref>] [--head <ref>] [--run]
                                              Resolve (or --run) E2E scope for a PR diff
  pnpm factory list                           Games, status and last verdict
  pnpm factory pr-body <slug> --issue <n> --summary "<change>" [--replaced-test "<old>=><new>"] --output <file>
  pnpm factory pr-check <pr>                   Check game PR metadata, scope, test gate and CI for Reviewer
  pnpm factory merge-pr <pr> [--apply]         Check a game PR and optionally merge it and close the issue
  pnpm factory next <slug> [--timeout <sec>] [--interval <sec>] [--json]
                                               Wait for CI if running and print the next handoff message

Exit codes: 0 PASS/ok, 1 FAIL, 2 usage error, 3 BLOCKED.`;

async function main(): Promise<number> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      title: { type: "string" },
      help: { type: "boolean", short: "h" },
      event: { type: "string" },
      base: { type: "string" },
      head: { type: "string" },
      run: { type: "boolean" },
      issue: { type: "string" },
      summary: { type: "string" },
      output: { type: "string" },
      "replaced-test": { type: "string", multiple: true },
      apply: { type: "boolean" },
      timeout: { type: "string" },
      interval: { type: "string" },
      json: { type: "boolean" },
    },
  });
  const [command, target] = positionals;

  if (values.help === true || command === undefined) {
    console.log(USAGE);
    return command === undefined && values.help !== true ? 2 : 0;
  }

  switch (command) {
    case "new": {
      if (target === undefined)
        throw new UsageError('Usage: pnpm factory new <slug> --title "<title>"');
      const dir = await createGame({ slug: target, title: values.title ?? "" });
      console.log(`Created ${path.relative(ROOT, dir)}. Installing dependencies…`);
      const install = await runStep("install", "pnpm install", ROOT);
      if (install.exitCode !== 0) return 3;
      // Generated files (BRIEF tables, the title in i18n.ts) must pass the same format check as CI.
      const relative = JSON.stringify(path.relative(ROOT, dir).split(path.sep).join("/"));
      const format = await runStep(
        "format",
        `pnpm exec prettier --write --log-level warn ${relative}`,
        ROOT,
      );
      if (format.exitCode !== 0) return 1;
      console.log(
        `\nNext: fill in ${path.relative(ROOT, path.join(dir, "BRIEF.md"))}, then build the game.`,
      );
      return 0;
    }
    case "verify": {
      if (target === undefined) throw new UsageError("Usage: pnpm factory verify <slug|template>");
      const isTemplate = target === "template";
      if (!isTemplate) assertSlug(target);
      const dir = isTemplate ? TEMPLATE_DIR : gameDir(target);
      if (!isTemplate) await readManifest(target);
      const report = await verifyGame(dir, isTemplate ? "template" : target);
      console.log(`\n${formatVerifySummary(report)}`);
      console.log(`Report: ${path.relative(ROOT, reportPath(dir, "md"))}`);
      return { PASS: 0, FAIL: 1, BLOCKED: 3 }[report.verdict];
    }
    case "package": {
      if (target === undefined) throw new UsageError("Usage: pnpm factory package <slug>");
      assertSlug(target);
      await readManifest(target);
      const zip = await packageGame(gameDir(target), target);
      console.log(`Packaged ${path.relative(ROOT, zip)}`);
      return 0;
    }
    case "preview": {
      if (target === undefined) throw new UsageError("Usage: pnpm factory preview <slug>");
      assertSlug(target);
      await readManifest(target);
      const preview = await publishPreview(gameDir(target), target, previewSiteFromEnv());
      console.log(`Published ${target} @ ${preview.version} to ${preview.dir}`);
      if (preview.url) console.log(`Play: ${preview.url}`);
      return 0;
    }
    case "sync-contract": {
      if (target === undefined) throw new UsageError("Usage: pnpm factory sync-contract <slug>");
      assertSlug(target);
      await readManifest(target);
      for (const file of CONTRACT_FILES) {
        const destination = path.join(gameDir(target), file);
        await mkdir(path.dirname(destination), { recursive: true });
        await copyFile(path.join(TEMPLATE_DIR, file), destination);
        console.log(`Synced ${file}`);
      }
      return 0;
    }
    case "check-contracts": {
      // CI runs this on every PR: `verify` also checks the contract, but only for one game.
      let drifted = 0;
      for (const slug of await listGames()) {
        const drift = await checkContract(gameDir(slug), TEMPLATE_DIR);
        if (drift.length === 0) continue;
        drifted += 1;
        const files = drift.map((d) => `${d.file} (${d.problem})`).join(", ");
        console.error(`${slug}: ${files}. Run \`pnpm factory sync-contract ${slug}\`.`);
      }
      if (drifted === 0) console.log("Contract files of every game match the template.");
      return drifted === 0 ? 0 : 1;
    }
    case "check-quarantine": {
      const report = await checkQuarantine();
      const text = formatQuarantineReport(report);
      if (report.violations.length > 0) console.error(text);
      else console.log(text);
      return report.violations.length === 0 ? 0 : 1;
    }
    case "run-quarantine": {
      return await runQuarantineSuites();
    }
    case "eval-gates": {
      const report = await runGateEval();
      const text = formatGateEvalReport(report);
      if (report.passed) console.log(text);
      else console.error(text);
      return report.passed ? 0 : 1;
    }
    case "ci-scope": {
      if (target !== undefined) {
        throw new UsageError(
          "Usage: pnpm factory ci-scope [--event <name>] [--base <ref>] [--head <ref>] [--run]",
        );
      }
      const options = { eventName: values.event, base: values.base, head: values.head };
      if (values.run === true) {
        const { exitCode } = await runCiScope(options);
        return exitCode === 0 ? 0 : 1;
      }
      console.log(JSON.stringify(await resolveCiScope(options)));
      return 0;
    }
    case "list": {
      const slugs = await listGames();
      if (slugs.length === 0)
        console.log('No games yet. Create one with: pnpm factory new <slug> --title "<title>"');
      for (const slug of slugs) {
        const manifest = await readManifest(slug);
        const report = await readVerifyReport(gameDir(slug));
        const verdict = report ? `${report.verdict} at ${report.verifiedAt}` : "not verified";
        console.log(
          `${slug.padEnd(28)} ${manifest.status.padEnd(10)} ${verdict}  ${manifest.title}`,
        );
      }
      return 0;
    }
    case "pr-body": {
      if (!target || !values.issue || !values.summary || !values.output) {
        throw new UsageError(
          'Usage: pnpm factory pr-body <slug> --issue <n> --summary "<change>" [--replaced-test "<old>=><new>"] --output <file>',
        );
      }
      await writePrBody(
        target,
        issueRef(values.issue),
        values.summary,
        values.output,
        values["replaced-test"] ?? [],
      );
      return 0;
    }
    case "pr-check": {
      console.log(JSON.stringify(await checkGamePr(issueRef(target ?? ""))));
      return 0;
    }
    case "merge-pr": {
      await mergeGamePr(issueRef(target ?? ""), values.apply === true);
      return 0;
    }
    case "next": {
      if (target === undefined) {
        throw new UsageError(
          "Usage: pnpm factory next <slug> [--timeout <sec>] [--interval <sec>] [--json]",
        );
      }
      const parseSeconds = (flag: string, raw: string | undefined): number | undefined => {
        if (raw === undefined) return undefined;
        const parsed = Number(raw);
        if (raw.trim() === "" || !Number.isFinite(parsed)) {
          throw new UsageError(`${flag} requires a numeric value in seconds.`);
        }
        return parsed;
      };
      const result = await runNext(target, {
        timeoutSeconds: parseSeconds("--timeout", values.timeout),
        intervalSeconds: parseSeconds("--interval", values.interval),
      });
      console.log(values.json === true ? JSON.stringify(result, null, 2) : result.output);
      return 0;
    }
    default:
      throw new UsageError(`Unknown command "${command}".\n\n${USAGE}`);
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    if (error instanceof UsageError) {
      console.error(error.message);
      process.exitCode = 2;
    } else {
      console.error(error);
      process.exitCode = 1;
    }
  },
);

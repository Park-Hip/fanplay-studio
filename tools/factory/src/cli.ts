import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { resolveCiScope, runCiScope } from "./ci-scope.ts";
import { USAGE } from "./cli-usage.ts";
import { checkContract, CONTRACT_FILES } from "./contract.ts";
import { exportMausbotLogs } from "./export-log.ts";
import { checkGamePr } from "./game-pr.ts";
import { formatGateEvalReport, runGateEval } from "./gate-eval.ts";
import { createGame } from "./new-game.ts";
import { runNext } from "./next.ts";
import { packageGame } from "./package-game.ts";
import { previewSiteFromEnv, publishPreview } from "./preview.ts";
import { buildPrBody, issueRef, writePrBody } from "./pr-body.ts";
import { checkPrPolicy } from "./pr-policy.ts";
import { runReport } from "./report.ts";
import { runStep } from "./run.ts";
import { formatTickAllOutput, formatTickOutput, runTick, runTickAll } from "./tick.ts";
import { formatVerifySummary, readVerifyReport, reportPath, verifyGame } from "./verify.ts";
import {
  formatVerifyStatus,
  readVerifyStatus,
  stopVerify,
  VerifyBusyError,
} from "./verify-session.ts";
import {
  assertSlug,
  gameDir,
  listGames,
  readManifest,
  ROOT,
  TEMPLATE_DIR,
  UsageError,
} from "./workspace.ts";

async function main(): Promise<number> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      title: { type: "string" },
      help: { type: "boolean", short: "h" },
      event: { type: "string" },
      base: { type: "string" },
      head: { type: "string" },
      "base-ref": { type: "string" },
      "head-ref": { type: "string" },
      "pr-body-file": { type: "string" },
      pr: { type: "string" },
      repo: { type: "string" },
      run: { type: "boolean" },
      issue: { type: "string" },
      summary: { type: "string" },
      output: { type: "string" },
      stdout: { type: "boolean" },
      "allow-merged": { type: "boolean" },
      "replaced-test": { type: "string", multiple: true },
      "mausbot-log": { type: "string" },
      pause: { type: "string", multiple: true },
      thread: { type: "string" },
      "mausbot-dir": { type: "string" },
      "out-dir": { type: "string" },
      usage: { type: "string", multiple: true },
      spans: { type: "string", multiple: true },
      "messages-db": { type: "string" },
      chat: { type: "string" },
      operator: { type: "string", multiple: true },
      timeout: { type: "string" },
      interval: { type: "string" },
      "dry-run": { type: "boolean" },
      all: { type: "boolean" },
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
    case "verify":
    case "verify-status":
    case "verify-stop": {
      if (target === undefined) throw new UsageError("Usage: pnpm factory verify <slug|template>");
      const isTemplate = target === "template";
      if (!isTemplate) assertSlug(target);
      const dir = isTemplate ? TEMPLATE_DIR : gameDir(target);
      if (!isTemplate) await readManifest(target);
      if (command !== "verify") {
        const status = command === "verify-stop" ? await stopVerify(dir) : readVerifyStatus(dir);
        console.log(
          values.json === true
            ? JSON.stringify(status ?? null, null, 2)
            : formatVerifyStatus(status),
        );
        return status?.state === "BLOCKED" ? 3 : 0;
      }
      const timeout = values.timeout === undefined ? 1200 : Number(values.timeout);
      if (!Number.isFinite(timeout) || timeout <= 0)
        throw new UsageError("--timeout requires a positive number of seconds.");
      const report = await verifyGame(dir, isTemplate ? "template" : target, {
        timeoutMs: timeout * 1000,
      });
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
    case "pr-policy": {
      const prNumber =
        values.pr !== undefined
          ? issueRef(values.pr)
          : target !== undefined
            ? issueRef(target)
            : undefined;
      const result = await checkPrPolicy({
        eventName: values.event,
        prNumber,
        repo: values.repo,
        baseRef: values["base-ref"],
        headRef: values["head-ref"],
        baseSha: values.base,
        headSha: values.head,
        bodyFile: values["pr-body-file"],
      });
      if (result.status === "skipped") {
        console.log(`PR policy skipped: ${result.reason}.`);
      } else if (result.kind === "sync") {
        console.log(
          `PR policy PASS (sync): ${result.headRef} -> ${result.baseRef} @ ${result.headSha}`,
        );
      } else {
        console.log(
          `PR policy PASS: ${result.slug} #${result.issue} (${result.headRef} -> ${result.baseRef} @ ${result.headSha})`,
        );
      }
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
      if (!target || !values.issue || !values.summary) {
        throw new UsageError(
          'Usage: pnpm factory pr-body <slug> --issue <n> --summary "<change>" [--replaced-test "<old>=><new>"] [--output <file> | --stdout]',
        );
      }
      if (values.stdout === true && values.output !== undefined) {
        throw new UsageError("Cannot combine --stdout and --output.");
      }
      if (values.stdout === true) {
        const body = await buildPrBody(
          target,
          issueRef(values.issue),
          values.summary,
          values["replaced-test"] ?? [],
        );
        process.stdout.write(body);
        return 0;
      }
      const written = await writePrBody(
        target,
        issueRef(values.issue),
        values.summary,
        values.output,
        values["replaced-test"] ?? [],
      );
      console.log(`Wrote ${path.relative(ROOT, written) || written}`);
      return 0;
    }
    case "pr-check": {
      console.log(
        JSON.stringify(
          await checkGamePr(issueRef(target ?? ""), undefined, {
            allowMerged: values["allow-merged"] === true,
          }),
        ),
      );
      return 0;
    }
    case "report": {
      if (target === undefined) {
        throw new UsageError(
          'Usage: pnpm factory report <slug> [--mausbot-log <path>] [--pause "<start>..<end>"] [--json]',
        );
      }
      const result = await runReport(target, {
        mausbotLogPath: values["mausbot-log"],
        pauseSpecs: values.pause,
      });
      for (const warning of result.report.cost?.warnings ?? []) {
        console.warn(`[factory report] WARNING: ${warning}`);
      }
      console.log(values.json === true ? JSON.stringify(result.report, null, 2) : result.markdown);
      return 0;
    }
    case "export-log": {
      if (target === undefined) {
        throw new UsageError(
          "Usage: pnpm factory export-log <slug> [--thread <id>] [--mausbot-dir <dir>] [--out-dir <dir>] [--json]",
        );
      }
      const exported = await exportMausbotLogs(target, {
        threadId: values.thread,
        mausbotDir: values["mausbot-dir"],
        outDir: values["out-dir"] ?? values.output,
        usagePaths: values.usage,
        spansPaths: values.spans,
        messagesDbPath: values["messages-db"],
        chatPath: values.chat,
        operatorNames: values.operator,
      });
      if (values.json === true) {
        console.log(JSON.stringify(exported, null, 2));
      } else {
        console.log(
          `Exported ${target} logs to ${path.relative(ROOT, exported.outDir) || exported.outDir} (${exported.usageTurns} turns, ${exported.spanRecords} spans, ${exported.chatEntries} chat items, ${exported.redactions} redactions).`,
        );
      }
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
    case "tick": {
      if (values.all === true) {
        if (target !== undefined || values.thread !== undefined) {
          throw new UsageError("Cannot combine --all with <slug> or --thread.");
        }
        const summary = await runTickAll({ dryRun: values["dry-run"] === true });
        for (const err of summary.errors) {
          console.error(`[factory tick] ${err.slug}: ${err.error}`);
        }
        console.log(formatTickAllOutput(summary, values.json === true));
        return summary.exitCode;
      }
      if (target === undefined) {
        throw new UsageError(
          "Usage: pnpm factory tick <slug> [--thread <threadId>] [--dry-run] [--json]",
        );
      }
      const result = await runTick(target, {
        threadId: values.thread,
        dryRun: values["dry-run"] === true,
      });
      console.log(formatTickOutput(result, values.json === true));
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
    if (error instanceof VerifyBusyError) {
      console.error(error.message);
      process.exitCode = 3;
    } else if (error instanceof UsageError) {
      console.error(error.message);
      process.exitCode = 2;
    } else {
      console.error(error);
      process.exitCode = 1;
    }
  },
);

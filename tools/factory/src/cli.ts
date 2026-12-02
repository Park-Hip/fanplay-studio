import { existsSync } from "node:fs";
import { copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { CONTRACT_FILES } from "./contract.ts";
import { createGame } from "./new-game.ts";
import { packageGame } from "./package-game.ts";
import { runStep } from "./run.ts";
import { formatVerifyReport, readVerifyReport, reportPath, verifyGame } from "./verify.ts";
import {
  assertSlug,
  gameDir,
  GAMES_DIR,
  readManifest,
  ROOT,
  TEMPLATE_DIR,
  UsageError,
} from "./workspace.ts";

const USAGE = `Fanplay game factory

  pnpm factory new <slug> --title "<title>"   Create games/<slug> from the template
  pnpm factory verify <slug|template>         Typecheck, build, readiness check, e2e → PASS/FAIL/BLOCKED
  pnpm factory package <slug>                 Zip the verified build for the Developer Portal
  pnpm factory sync-contract <slug>           Copy the template's contract files into a game
  pnpm factory list                           Games, status and last verdict

Exit codes: 0 PASS/ok, 1 FAIL, 2 usage error, 3 BLOCKED.`;

async function main(): Promise<number> {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { title: { type: "string" }, help: { type: "boolean", short: "h" } },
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
      console.log(`\n${formatVerifyReport(report)}`);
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
    case "list": {
      // git does not keep empty folders, so games/ is missing until the first game exists.
      const entries = existsSync(GAMES_DIR)
        ? await readdir(GAMES_DIR, { withFileTypes: true })
        : [];
      const slugs = entries
        .filter(
          (entry) =>
            entry.isDirectory() && existsSync(path.join(GAMES_DIR, entry.name, "game.json")),
        )
        .map((entry) => entry.name)
        .sort();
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

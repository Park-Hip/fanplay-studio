import { parseArgs } from "node:util";
import { loadAllowList } from "./allow.ts";
import { checkBuild, formatReport } from "./check.ts";

const USAGE = `Usage: playables-check <build-dir> [--strict] [--allow <file>] [--json]

Statically checks a built game against the YouTube Playables certification rules.
  --strict        fail on unacknowledged warnings too
  --allow <file>  reviewed exceptions to warnings (readiness.allow.json)
  --json          print the report as JSON`;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    strict: { type: "boolean", default: false },
    allow: { type: "string" },
    json: { type: "boolean", default: false },
    help: { type: "boolean", short: "h", default: false },
  },
});

const [dir] = positionals;
if (values.help || dir === undefined || positionals.length > 1) {
  console.log(USAGE);
  process.exit(values.help ? 0 : 2);
}

const allow = values.allow === undefined ? [] : await loadAllowList(values.allow);
const report = await checkBuild(dir, { strict: values.strict, allow });
console.log(values.json ? JSON.stringify(report, null, 2) : formatReport(report));
process.exitCode = report.passed ? 0 : 1;

import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { applyAllowList, type AllowEntry } from "./allow.ts";
import {
  ALLOWED_URL_HOSTS,
  CODE_PATTERNS,
  FILE_NAME_PATTERN,
  LIMITS,
  SDK_SCRIPT_PATTERN,
  type Severity,
} from "./rules.ts";

export interface Finding {
  rule: string;
  severity: Severity;
  message: string;
  /** Path relative to the build root, with forward slashes. */
  file?: string;
  /** Reason from the allow list when a reviewed exception covers this warning. */
  acknowledged?: string;
}

export interface Report {
  root: string;
  fileCount: number;
  totalBytes: number;
  findings: Finding[];
  /** `true` when there is no error (and, in strict mode, no unacknowledged warning). */
  passed: boolean;
}

export interface CheckOptions {
  /** Treat unacknowledged warnings as failures. */
  strict?: boolean;
  /** Reviewed exceptions, usually loaded from `readiness.allow.json`. */
  allow?: readonly AllowEntry[];
}

interface BuildFile {
  relative: string;
  absolute: string;
  bytes: number;
}

async function listFiles(root: string): Promise<BuildFile[]> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const absolute = path.join(entry.parentPath, entry.name);
      return { absolute, relative: path.relative(root, absolute).split(path.sep).join("/") };
    });
  return Promise.all(
    files.map(async (file) => ({ ...file, bytes: (await stat(file.absolute)).size })),
  );
}

const formatBytes = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MiB`
    : `${(bytes / 1024).toFixed(1)} KiB`;

function checkBundle(files: BuildFile[], totalBytes: number, findings: Finding[]) {
  if (files.length > LIMITS.maxFiles) {
    findings.push({
      rule: "max-files",
      severity: "error",
      message: `${files.length} files; the limit is ${LIMITS.maxFiles}.`,
    });
  }
  if (totalBytes >= LIMITS.maxTotalBytes) {
    findings.push({
      rule: "max-total-size",
      severity: "error",
      message: `Bundle is ${formatBytes(totalBytes)}; it MUST be under ${formatBytes(LIMITS.maxTotalBytes)}.`,
    });
  }
  if (totalBytes >= LIMITS.maxInitialBytes) {
    findings.push({
      rule: "initial-bundle",
      severity: "warning",
      message: `Bundle is ${formatBytes(totalBytes)}. Whatever loads before gameReady() MUST stay under ${formatBytes(LIMITS.maxInitialBytes)}; confirm with the Playables bundle analyzer.`,
    });
  } else if (totalBytes >= LIMITS.softInitialBytes) {
    findings.push({
      rule: "initial-bundle",
      severity: "warning",
      message: `Bundle is ${formatBytes(totalBytes)}; the initial load SHOULD stay under ${formatBytes(LIMITS.softInitialBytes)}.`,
    });
  }
  for (const file of files) {
    if (file.bytes >= LIMITS.maxFileBytes) {
      findings.push({
        rule: "max-file-size",
        severity: "error",
        file: file.relative,
        message: `${formatBytes(file.bytes)}; each file MUST be under ${formatBytes(LIMITS.maxFileBytes)}.`,
      });
    } else if (file.bytes >= LIMITS.softFileBytes) {
      findings.push({
        rule: "max-file-size",
        severity: "warning",
        file: file.relative,
        message: `${formatBytes(file.bytes)}; files SHOULD be under ${formatBytes(LIMITS.softFileBytes)}.`,
      });
    }
    const badSegment = file.relative.split("/").find((segment) => !FILE_NAME_PATTERN.test(segment));
    if (badSegment !== undefined) {
      findings.push({
        rule: "file-name",
        severity: "error",
        file: file.relative,
        message: `"${badSegment}" has characters other than letters, digits, "_", "-" and ".".`,
      });
    }
    if (file.relative.endsWith(".wasm")) {
      findings.push({
        rule: "no-webassembly",
        severity: "warning",
        file: file.relative,
        message: "WebAssembly can get a game rejected.",
      });
    }
  }
}

const SCRIPT_TAG = /<script\b([^>]*)>/gi;
const SRC_ATTR = /\bsrc\s*=\s*["']([^"']*)["']/i;
const URL_ATTR = /\b(?:src|href|poster|data)\s*=\s*["']([^"']*)["']/gi;
const CSS_URL = /url\(\s*["']?([^"')]+)["']?\s*\)/gi;
const URL_LITERAL = /\bhttps?:\/\/([a-z0-9.-]+\.[a-z]{2,})/gi;

function checkReference(ref: string, file: string, findings: Finding[]) {
  if (ref === "" || ref.startsWith("#") || ref.startsWith("data:") || ref.startsWith("blob:")) {
    return;
  }
  if (SDK_SCRIPT_PATTERN.test(ref)) return;
  if (/^(?:https?:)?\/\//i.test(ref)) {
    findings.push({
      rule: "no-external-resource",
      severity: "error",
      file,
      message: `References ${ref}. Every asset MUST be bundled; only the Playables SDK may load from outside.`,
    });
  } else if (ref.startsWith("/")) {
    findings.push({
      rule: "relative-paths",
      severity: "error",
      file,
      message: `References "${ref}". File references MUST be relative.`,
    });
  }
}

function checkEntry(html: string, findings: Finding[]) {
  const scripts = [...html.matchAll(SCRIPT_TAG)].map((match) => match[1] ?? "");
  const sdkIndex = scripts.findIndex((attrs) =>
    SDK_SCRIPT_PATTERN.test(SRC_ATTR.exec(attrs)?.[1] ?? ""),
  );
  if (sdkIndex === -1) {
    findings.push({
      rule: "sdk-script",
      severity: "error",
      file: "index.html",
      message: 'Missing <script src="https://www.youtube.com/game_api/v1"></script>.',
    });
  } else if (sdkIndex > 0) {
    findings.push({
      rule: "sdk-script",
      severity: "error",
      file: "index.html",
      message: "The Playables SDK script MUST load before any other script.",
    });
  } else if (/\b(?:async|defer|type\s*=\s*["']module["'])/i.test(scripts[0] ?? "")) {
    findings.push({
      rule: "sdk-script",
      severity: "error",
      file: "index.html",
      message:
        "The Playables SDK script must be a plain blocking script (no async, defer or module).",
    });
  }
}

function checkCode(source: string, file: string, findings: Finding[]) {
  for (const { rule, severity, pattern, message } of CODE_PATTERNS) {
    const count = source.match(pattern)?.length ?? 0;
    if (count > 0) {
      findings.push({ rule, severity, file, message: `${message} (${count}x)` });
    }
  }
  const hosts = new Set(
    [...source.matchAll(URL_LITERAL)]
      .map((match) => (match[1] ?? "").toLowerCase())
      .filter((host) => !ALLOWED_URL_HOSTS.has(host)),
  );
  if (hosts.size > 0) {
    findings.push({
      rule: "no-external-network",
      severity: "warning",
      file,
      message: `Mentions external hosts: ${[...hosts].sort().join(", ")}. Network calls outside Google/YouTube are forbidden; confirm these are not fetched.`,
    });
  }
}

export async function checkBuild(root: string, options: CheckOptions = {}): Promise<Report> {
  const files = await listFiles(root);
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0);
  const findings: Finding[] = [];

  checkBundle(files, totalBytes, findings);

  const entry = files.find((file) => file.relative === "index.html");
  if (!entry) {
    findings.push({
      rule: "entry",
      severity: "error",
      message: "No index.html at the root of the build.",
    });
  }

  for (const file of files) {
    const extension = path.extname(file.relative).toLowerCase();
    if (![".html", ".css", ".js", ".mjs"].includes(extension)) continue;
    const source = await readFile(file.absolute, "utf8");
    if (extension === ".html") {
      if (file === entry) checkEntry(source, findings);
      for (const match of source.matchAll(URL_ATTR))
        checkReference(match[1] ?? "", file.relative, findings);
    }
    if (extension === ".css" || extension === ".html") {
      for (const match of source.matchAll(CSS_URL))
        checkReference(match[1] ?? "", file.relative, findings);
    }
    if (extension === ".js" || extension === ".mjs") checkCode(source, file.relative, findings);
  }

  const resolved = applyAllowList(findings, options.allow ?? []);
  const passed = !resolved.some(
    (finding) =>
      finding.severity === "error" ||
      (options.strict === true && finding.acknowledged === undefined),
  );
  return { root, fileCount: files.length, totalBytes, findings: resolved, passed };
}

export function formatReport(report: Report): string {
  const lines = [
    `Playables Readiness Check: ${report.root}`,
    `${report.fileCount} files, ${formatBytes(report.totalBytes)}`,
    "",
  ];
  const groups: [string, Finding[]][] = [
    ["Errors", report.findings.filter((f) => f.severity === "error")],
    ["Warnings", report.findings.filter((f) => f.severity === "warning" && !f.acknowledged)],
    ["Acknowledged", report.findings.filter((f) => f.severity === "warning" && f.acknowledged)],
  ];
  for (const [label, findings] of groups) {
    if (findings.length === 0) continue;
    lines.push(`${label} (${findings.length}):`);
    for (const finding of findings) {
      const where = finding.file ? `${finding.file}: ` : "";
      lines.push(`  [${finding.rule}] ${where}${finding.message}`);
      if (finding.acknowledged) lines.push(`      reason: ${finding.acknowledged}`);
    }
    lines.push("");
  }
  lines.push(report.passed ? "PASSED" : "FAILED");
  return lines.join("\n");
}

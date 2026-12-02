import { readFile } from "node:fs/promises";
import type { Finding } from "./check.ts";

/**
 * A reviewed exception to a warning, kept in the game's `readiness.allow.json`.
 *
 * Exceptions are small, explicit and reviewed decisions: each needs a reason, only warnings can
 * be acknowledged (a MUST rule can never be waived), and an entry that no longer matches anything
 * is reported so stale exceptions get deleted.
 */
export interface AllowEntry {
  rule: string;
  /** Build-relative path; `*` matches within one path segment. Omit to match any file. */
  file?: string;
  reason: string;
}

function isAllowEntry(value: unknown): value is AllowEntry {
  const entry = value as Partial<AllowEntry> | null;
  return (
    typeof entry === "object" &&
    entry !== null &&
    typeof entry.rule === "string" &&
    typeof entry.reason === "string" &&
    entry.reason.trim().length >= 10 &&
    (entry.file === undefined || typeof entry.file === "string")
  );
}

export async function loadAllowList(file: string): Promise<AllowEntry[]> {
  const parsed = JSON.parse(await readFile(file, "utf8")) as { acknowledged?: unknown };
  const entries = parsed.acknowledged ?? [];
  if (!Array.isArray(entries)) throw new Error(`${file}: "acknowledged" must be an array.`);
  entries.forEach((entry: unknown, index) => {
    if (!isAllowEntry(entry)) {
      throw new Error(
        `${file}: acknowledged[${index}] needs "rule" and a "reason" of at least 10 characters.`,
      );
    }
  });
  return entries as AllowEntry[];
}

function globToRegExp(glob: string): RegExp {
  const escaped = glob.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*");
  return new RegExp(`^${escaped}$`);
}

/** Marks acknowledged warnings and reports entries that are invalid or no longer needed. */
export function applyAllowList(findings: Finding[], entries: readonly AllowEntry[]): Finding[] {
  const used = new Set<AllowEntry>();
  const result = findings.map((finding) => {
    const entry = entries.find(
      (candidate) =>
        candidate.rule === finding.rule &&
        (candidate.file === undefined ||
          (finding.file !== undefined && globToRegExp(candidate.file).test(finding.file))),
    );
    if (!entry) return finding;
    used.add(entry);
    if (finding.severity === "error") {
      return { ...finding, message: `${finding.message} (MUST rules cannot be acknowledged)` };
    }
    return { ...finding, acknowledged: entry.reason };
  });
  for (const entry of entries) {
    if (!used.has(entry)) {
      result.push({
        rule: "stale-allow-entry",
        severity: "warning",
        message: `Acknowledgement for "${entry.rule}"${entry.file ? ` on ${entry.file}` : ""} matches nothing; delete it.`,
      });
    }
  }
  return result;
}

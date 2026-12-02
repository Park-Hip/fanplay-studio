/**
 * Thresholds and patterns from the YouTube Playables certification requirements.
 *
 * @see https://developers.google.com/youtube/gaming/playables/certification/requirements_stability
 * @see https://developers.google.com/youtube/gaming/playables/certification/requirements_integration
 * @see docs/engineering/playables-checklist.md
 */

const KiB = 1024;
const MiB = 1024 * KiB;

export const LIMITS = {
  /** MUST: total files at most 8000. */
  maxFiles: 8000,
  /** MUST: total bundle < 250 MiB (exceptions only via the certification FAQ). */
  maxTotalBytes: 250 * MiB,
  /** MUST: initial bundle < 30 MiB. Only measurable at runtime, so the total is used as a proxy. */
  maxInitialBytes: 30 * MiB,
  /** SHOULD: initial bundle < 15 MiB. */
  softInitialBytes: 15 * MiB,
  /** MUST: each file < 30 MiB. */
  maxFileBytes: 30 * MiB,
  /** SHOULD: each file < 512 KiB. */
  softFileBytes: 512 * KiB,
} as const;

/** MUST: file names contain only alphanumerics plus `_`, `-` and `.`. */
export const FILE_NAME_PATTERN = /^[A-Za-z0-9_.-]+$/;

/** The SDK script. MUST be loaded before any game code. */
export const SDK_SCRIPT_PATTERN = /^https:\/\/www\.youtube\.com\/game_api\/v[01]\/?$/;

export type Severity = "error" | "warning";

export interface CodePattern {
  rule: string;
  severity: Severity;
  pattern: RegExp;
  message: string;
}

/**
 * Heuristic scans of shipped JavaScript. They are warnings because third-party engines often
 * contain these APIs in code paths a game never runs; a human must confirm each one.
 */
export const CODE_PATTERNS: readonly CodePattern[] = [
  {
    rule: "no-eval",
    severity: "warning",
    pattern: /\beval\s*\(|\bnew\s+Function\s*\(/g,
    message: "eval() / new Function() can get a game rejected.",
  },
  {
    rule: "no-web-worker",
    severity: "warning",
    pattern: /\bnew\s+(?:Shared)?Worker\s*\(/g,
    message: "Web Workers can get a game rejected.",
  },
  {
    rule: "no-navigator-language",
    severity: "warning",
    pattern: /\bnavigator\.languages?\b/g,
    message: "Use ytgame.system.getLanguage(), never navigator.language.",
  },
  {
    rule: "no-other-save-mechanism",
    severity: "warning",
    pattern: /\b(?:localStorage|sessionStorage|indexedDB)\b|\bdocument\.cookie\b/g,
    message: "Progress MUST only be saved through ytgame.game.saveData().",
  },
  {
    rule: "no-page-visibility",
    severity: "warning",
    pattern: /\bvisibilitychange\b|\bdocument\.hidden\b|\bvisibilityState\b/g,
    message: "Pause only on ytgame.system.onPause(), not the Page Visibility API.",
  },
];

/** Hosts a game may legitimately reference. Anything else is flagged for review. */
export const ALLOWED_URL_HOSTS = new Set(["www.youtube.com", "youtube.com", "www.w3.org"]);

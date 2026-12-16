const KiB = 1024;
const MiB = 1024 * KiB;

export const LIMITS = {
  maxFiles: 8000,

  maxTotalBytes: 250 * MiB,

  maxInitialBytes: 30 * MiB,

  softInitialBytes: 15 * MiB,

  maxFileBytes: 30 * MiB,

  softFileBytes: 512 * KiB,
} as const;

export const FILE_NAME_PATTERN = /^[A-Za-z0-9_.-]+$/;

export const SDK_SCRIPT_PATTERN = /^https:\/\/www\.youtube\.com\/game_api\/v[01]\/?$/;

export type Severity = "error" | "warning";

interface CodePattern {
  rule: string;
  severity: Severity;
  pattern: RegExp;
  message: string;
}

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

export const ALLOWED_URL_HOSTS = new Set(["www.youtube.com", "youtube.com", "www.w3.org"]);

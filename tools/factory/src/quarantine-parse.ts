export const MAX_QUARANTINE_DAYS = 7;

export const QUARANTINE_FORMAT_EXAMPLE =
  'test("...", { tag: "@quarantine", annotation: { type: "quarantine", description: "issue=#123 created=YYYY-MM-DD expires=YYYY-MM-DD" } }, async ({ game }) => { ... })';

export interface QuarantineEntry {
  file: string;
  line: number;
  title: string;
  issue: number;
  created: string;
  expires: string;
  daysRemaining: number;
}

export interface QuarantineViolation {
  file: string;
  line: number;
  title: string | null;
  reason: string;
}

export interface ParsedQuarantineFile {
  entries: QuarantineEntry[];
  violations: QuarantineViolation[];
}

export function parseUtcDay(isoDate: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return null;
  }
  return Math.floor(utc.getTime() / 86_400_000);
}

export function validateQuarantineDescription(
  description: string,
  today: string,
): { issue: number; created: string; expires: string; daysRemaining: number } | string {
  const todayDay = parseUtcDay(today);
  if (todayDay === null) return `Invalid reference date "${today}" (expected YYYY-MM-DD).`;
  const trimmed = description.trim();
  if (!trimmed) {
    return 'Empty quarantine metadata description. Expected "issue=#<n> created=YYYY-MM-DD expires=YYYY-MM-DD".';
  }
  const fields = new Map<string, string>();
  for (const part of trimmed.split(/\s+/)) {
    const eq = part.indexOf("=");
    if (eq <= 0 || eq === part.length - 1) {
      return `Malformed quarantine metadata token "${part}". Expected "issue=#<n> created=YYYY-MM-DD expires=YYYY-MM-DD".`;
    }
    const key = part.slice(0, eq);
    const val = part.slice(eq + 1);
    if (!["issue", "created", "expires", "until"].includes(key)) {
      return `Unknown quarantine metadata key "${key}". Allowed keys: issue, created, expires.`;
    }
    if (
      fields.has(key) ||
      (key === "until" && fields.has("expires")) ||
      (key === "expires" && fields.has("until"))
    ) {
      return `Duplicate quarantine metadata key "${key}".`;
    }
    fields.set(key, val);
  }
  const issueRaw = fields.get("issue");
  if (!issueRaw || !/^#[1-9]\d*$/.test(issueRaw)) {
    return `Missing or invalid tracking issue (${issueRaw ?? "none"}). Expected "issue=#<n>" (e.g. "issue=#42").`;
  }
  const created = fields.get("created");
  const expires = fields.get("expires") ?? fields.get("until");
  if (!created || !expires) {
    return 'Quarantine metadata must include both "created=YYYY-MM-DD" and "expires=YYYY-MM-DD".';
  }
  const createdDay = parseUtcDay(created);
  if (createdDay === null) {
    return `Invalid calendar date for created="${created}" (expected YYYY-MM-DD).`;
  }
  const expiresDay = parseUtcDay(expires);
  if (expiresDay === null) {
    return `Invalid calendar date for expires="${expires}" (expected YYYY-MM-DD).`;
  }
  if (expiresDay < createdDay) {
    return `Invalid quarantine window: expires (${expires}) is earlier than created (${created}).`;
  }
  const windowDays = expiresDay - createdDay;
  if (windowDays > MAX_QUARANTINE_DAYS) {
    return `Quarantine window is ${windowDays} days (${created} -> ${expires}); maximum allowed is ${MAX_QUARANTINE_DAYS} days.`;
  }
  if (createdDay > todayDay) {
    return `Quarantine created date (${created}) cannot be in the future (today is ${today}).`;
  }
  if (todayDay > expiresDay) {
    return `Quarantine expired ${todayDay - expiresDay} day(s) ago on ${expires} (today is ${today}, tracking issue ${issueRaw}). Fix the flaky test and remove @quarantine.`;
  }
  return {
    issue: Number(issueRaw.slice(1)),
    created,
    expires,
    daysRemaining: expiresDay - todayDay,
  };
}

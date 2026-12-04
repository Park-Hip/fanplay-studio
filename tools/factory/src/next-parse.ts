export type NextAction =
  | "BUILD_ISSUE"
  | "FIX_CI"
  | "REVIEW_PR"
  | "FIX_REVIEW"
  | "DIAGNOSE"
  | "MERGE_PR"
  | "SHIP_GAME"
  | "ESCALATE_HUMAN";

export type HandoffVerdict = "PASS" | "FAIL" | "BLOCKED";
export type HandoffCi = "xanh" | "đỏ" | "đang chạy";

export interface Mentions {
  chief: string;
  builder: string;
  reviewer: string;
}

export interface IssueSnapshot {
  number: number;
  title: string;
  state: "open" | "closed";
  body: string | null;
  url: string;
}

export interface RawComment {
  id: number;
  body: string;
  html_url?: string;
  created_at?: string;
  user: { login: string };
}

export type CiOutcome =
  | { status: "green"; runUrl: string }
  | { status: "red"; jobName: string; logLines: string[]; runUrl: string }
  | { status: "timeout"; runUrl: string | null };

export type OpenPrEvaluation =
  | {
      valid: false;
      number: number;
      url: string;
      sha: string;
      issue: number | null;
      reason: string;
    }
  | {
      valid: true;
      number: number;
      url: string;
      sha: string;
      headRef: string;
      issue: number;
      issueUrl: string;
      authorLogin: string;
      ci: CiOutcome;
      prComments: readonly RawComment[];
      issueComments: readonly RawComment[];
    };

export interface GameSnapshot {
  repo: string;
  slug: string;
  gameBranchSha: string;
  gameBranchUrl: string;
  issues: readonly IssueSnapshot[];
  externalIssueStates?: ReadonlyMap<number, "open" | "closed"> | undefined;
  openPrCount: number;
  openPrNumbers: readonly number[];
  openPr: OpenPrEvaluation | null;
  configuredReviewerLogin?: string | null | undefined;
}

export interface NextDecision {
  action: NextAction;
  slug: string;
  issue: number | null;
  issueTitle?: string | undefined;
  issueUrl?: string | undefined;
  pr: number | null;
  headRef?: string | undefined;
  targetUrl: string;
  sha: string;
  verdict: HandoffVerdict;
  ci: HandoffCi;
  reason: string;
  jobName?: string | undefined;
  logLines?: string[] | undefined;
  commentUrl?: string | undefined;
  diagnosisUrl?: string | undefined;
}

export interface ParsedVerdict {
  comment: RawComment;
  kind: HandoffVerdict;
  sha: string | null;
  strictLine2Sha: string | null;
  url: string;
}

const ANSI_PATTERN = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*m`, "g");
const LOG_PREFIX_PATTERN = /^[^\t]+\t[^\t]+\t\d{4}-\d{2}-\d{2}T[\d:.]+Z ?/;

export function mentionsFromEnv(env: NodeJS.ProcessEnv = process.env): Mentions {
  const pick = (key: string, fallback: string): string => {
    const val = env[key]?.trim();
    return val !== undefined && val !== "" ? val : fallback;
  };
  return {
    chief: pick("FACTORY_CHIEF_MENTION", "@Chief"),
    builder: pick("FACTORY_BUILDER_MENTION", "@Builder"),
    reviewer: pick("FACTORY_REVIEWER_MENTION", "@Reviewer"),
  };
}

export function parseIssueDependencies(body: string | null): number[] {
  if (!body) return [];
  const deps = new Set<number>();
  const linePattern =
    /^[\t ]*(?:[-*][\t ]+)?(?:\*\*)?(?:Phụ thuộc|Depends on)(?:\*\*)?[\t ]*:[\t ]*(.+)$/gim;
  let match: RegExpExecArray | null;
  while ((match = linePattern.exec(body.replaceAll("\r\n", "\n"))) !== null) {
    const line = match[1] ?? "";
    const refPattern = /#([1-9]\d*)/g;
    let ref: RegExpExecArray | null;
    while ((ref = refPattern.exec(line)) !== null) {
      deps.add(Number(ref[1]));
    }
  }
  return [...deps];
}

export function cleanFailureLog(rawLog: string, maxLines = 30): string[] {
  const cleaned = rawLog
    .replaceAll("\r\n", "\n")
    .split("\n")
    .map((line) => line.replace(LOG_PREFIX_PATTERN, "").replace(ANSI_PATTERN, "").trimEnd());
  const compact: string[] = [];
  for (const line of cleaned) {
    if (line === "" && (compact.length === 0 || compact.at(-1) === "")) continue;
    compact.push(line);
  }
  if (compact.at(-1) === "") compact.pop();
  return compact.slice(-maxLines);
}

export function compareComments(a: RawComment, b: RawComment): number {
  const timeA = a.created_at ? Date.parse(a.created_at) : Number.NaN;
  const timeB = b.created_at ? Date.parse(b.created_at) : Number.NaN;
  if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) return timeA - timeB;
  return a.id - b.id;
}

export function extractVerdicts(
  comments: readonly RawComment[],
  isReviewer: (login: string) => boolean,
  fallbackBaseUrl: string,
): ParsedVerdict[] {
  const parsed: ParsedVerdict[] = [];
  for (const comment of [...comments].sort(compareComments)) {
    if (!isReviewer(comment.user.login)) continue;
    const trimmed = comment.body.trimStart();
    const lines = trimmed.split(/\r?\n/);
    const header = /^VERDICT:\s*(PASS|FAIL|BLOCKED)\s*$/.exec(lines[0] ?? "");
    if (!header?.[1]) continue;
    const kind = header[1] as HandoffVerdict;
    const strict = /^SHA:\s*([0-9a-fA-F]{40})\s*$/.exec(lines[1] ?? "")?.[1]?.toLowerCase() ?? null;
    const anySha = /^SHA:\s*([0-9a-fA-F]{7,40})\s*$/m.exec(trimmed)?.[1]?.toLowerCase() ?? null;
    parsed.push({
      comment,
      kind,
      sha: anySha,
      strictLine2Sha: strict,
      url: comment.html_url ?? `${fallbackBaseUrl}#issuecomment-${comment.id}`,
    });
  }
  return parsed;
}

export function extractLatestDiagnosis(
  prComments: readonly RawComment[],
  issueComments: readonly RawComment[],
  isReviewer: (login: string) => boolean,
  prUrl: string,
  issueUrl: string,
): { comment: RawComment; url: string } | null {
  const seen = new Set<number>();
  const combined: { comment: RawComment; url: string }[] = [];
  for (const [list, base] of [
    [issueComments, issueUrl],
    [prComments, prUrl],
  ] as const) {
    for (const comment of list) {
      if (seen.has(comment.id) || !isReviewer(comment.user.login)) continue;
      if (!comment.body.trimStart().startsWith("DIAGNOSIS:")) continue;
      seen.add(comment.id);
      combined.push({ comment, url: comment.html_url ?? `${base}#issuecomment-${comment.id}` });
    }
  }
  combined.sort((a, b) => compareComments(a.comment, b.comment));
  return combined.at(-1) ?? null;
}

export type NextAction =
  | "BUILD_ISSUE"
  | "FIX_PR"
  | "FIX_CI"
  | "REVIEW_PR"
  | "FIX_REVIEW"
  | "DIAGNOSE"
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
  html_url?: string | undefined;
  created_at?: string | undefined;
  user: { login: string };
}

export interface RawReview {
  id: number;
  state: string;
  body: string | null;
  commit_id: string | null;
  submitted_at?: string | null | undefined;
  html_url?: string | undefined;
  user: { login: string } | null;
}

export interface CiRunRecord {
  id?: number | undefined;
  headSha: string;
  conclusion: string | null;
  updatedAt?: string | undefined;
  url?: string | undefined;
}

export interface PriorDispatchRecord {
  action: NextAction;
  issue?: number | null | undefined;
  pr?: number | null | undefined;
}

export type CiOutcome =
  | { status: "green"; runUrl: string }
  | { status: "red"; jobName: string; logLines: string[]; runUrl: string }
  | { status: "timeout"; runUrl: string | null };

export type OpenPrEvaluation =
  | {
      valid: false;
      fixable: boolean;
      number: number;
      url: string;
      sha: string;
      headRef?: string | undefined;
      issue: number | null;
      issueUrl?: string | undefined;
      authorLogin?: string | undefined;
      headCommitMs?: number | undefined;
      reason: string;
      ciRuns?: readonly CiRunRecord[] | undefined;
      prComments?: readonly RawComment[] | undefined;
      issueComments?: readonly RawComment[] | undefined;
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
      headCommitMs?: number | undefined;
      autoMergeEnabled?: boolean | undefined;
      /** Changed files only the maintainer's Code Owner review can approve (ADR-010). */
      maintainerOwnedPaths?: readonly string[] | undefined;
      ci: CiOutcome;
      ciRuns?: readonly CiRunRecord[] | undefined;
      reviews: readonly RawReview[];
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
  issueCommentsByNumber?: ReadonlyMap<number, readonly RawComment[]> | undefined;
  issuesWithPriorPrs?: ReadonlySet<number> | undefined;
  priorDispatches?: readonly PriorDispatchRecord[] | undefined;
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
  rework?: boolean | undefined;
  jobName?: string | undefined;
  logLines?: string[] | undefined;
  commentUrl?: string | undefined;
  diagnosisUrl?: string | undefined;
}

export interface ParsedReview {
  review: RawReview;
  kind: "APPROVED" | "CHANGES_REQUESTED";
  commitId: string | null;
  timestampMs: number;
  url: string;
}

export interface ParsedDiagnosis {
  comment: RawComment;
  timestampMs: number;
  url: string;
}

export interface ParsedBlocked {
  comment: RawComment;
  summary: string;
  sha: string | null;
  byReviewer: boolean;
  timestampMs: number;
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

export function isNewerEvent(aMs: number, aId: number, bMs: number, bId: number): boolean {
  if (!Number.isNaN(aMs) && !Number.isNaN(bMs) && aMs !== bMs) return aMs > bMs;
  return aId > bId;
}

export function compareComments(a: RawComment, b: RawComment): number {
  const timeA = a.created_at ? Date.parse(a.created_at) : Number.NaN;
  const timeB = b.created_at ? Date.parse(b.created_at) : Number.NaN;
  if (!Number.isNaN(timeA) && !Number.isNaN(timeB) && timeA !== timeB) return timeA - timeB;
  return a.id - b.id;
}

export function extractReviews(
  reviews: readonly RawReview[],
  isReviewer: (login: string) => boolean,
  fallbackPrUrl: string,
): ParsedReview[] {
  const parsed: ParsedReview[] = [];
  for (const review of reviews) {
    const login = review.user?.login;
    if (!login || !isReviewer(login)) continue;
    const state = review.state.toUpperCase();
    if (state !== "APPROVED" && state !== "CHANGES_REQUESTED") continue;
    const timestampMs = review.submitted_at ? Date.parse(review.submitted_at) : Number.NaN;
    const commitId = review.commit_id?.trim().toLowerCase() ?? null;
    parsed.push({
      review,
      kind: state,
      commitId: commitId !== "" ? commitId : null,
      timestampMs,
      url: review.html_url ?? `${fallbackPrUrl}#pullrequestreview-${review.id}`,
    });
  }
  parsed.sort((a, b) =>
    !Number.isNaN(a.timestampMs) && !Number.isNaN(b.timestampMs) && a.timestampMs !== b.timestampMs
      ? a.timestampMs - b.timestampMs
      : a.review.id - b.review.id,
  );
  return parsed;
}

export function extractLatestDiagnosis(
  prComments: readonly RawComment[],
  issueComments: readonly RawComment[],
  isReviewer: (login: string) => boolean,
  prUrl: string,
  issueUrl: string,
): ParsedDiagnosis | null {
  const seen = new Set<number>();
  const combined: ParsedDiagnosis[] = [];
  for (const [list, base] of [
    [issueComments, issueUrl],
    [prComments, prUrl],
  ] as const) {
    for (const comment of list) {
      if (seen.has(comment.id) || !isReviewer(comment.user.login)) continue;
      if (!comment.body.trimStart().startsWith("DIAGNOSIS:")) continue;
      seen.add(comment.id);
      const timestampMs = comment.created_at ? Date.parse(comment.created_at) : Number.NaN;
      combined.push({
        comment,
        timestampMs,
        url: comment.html_url ?? `${base}#issuecomment-${comment.id}`,
      });
    }
  }
  combined.sort((a, b) => compareComments(a.comment, b.comment));
  return combined.at(-1) ?? null;
}

export function extractLatestBlocked(
  prComments: readonly RawComment[],
  issueComments: readonly RawComment[],
  isReviewer: (login: string) => boolean,
  prUrl: string,
  issueUrl: string,
  headSha: string | null,
  headCommitMs?: number,
): ParsedBlocked | null {
  const seen = new Set<number>();
  const combined: ParsedBlocked[] = [];
  const headLower = headSha?.toLowerCase() ?? null;
  for (const [list, base] of [
    [issueComments, issueUrl],
    [prComments, prUrl],
  ] as const) {
    for (const comment of list) {
      if (seen.has(comment.id)) continue;
      const trimmed = comment.body.trimStart();
      if (!trimmed.startsWith("BLOCKED:")) continue;
      seen.add(comment.id);
      const timestampMs = comment.created_at ? Date.parse(comment.created_at) : Number.NaN;
      const sha = /^SHA:\s*([0-9a-fA-F]{7,40})\s*$/m.exec(trimmed)?.[1]?.toLowerCase() ?? null;
      if (headLower !== null && sha !== null && !headLower.startsWith(sha)) continue;
      if (
        headCommitMs !== undefined &&
        Number.isFinite(headCommitMs) &&
        !Number.isNaN(timestampMs) &&
        headCommitMs > timestampMs
      ) {
        continue;
      }
      const firstLine = trimmed.split(/\r?\n/, 1)[0] ?? "";
      const summary = firstLine.slice("BLOCKED:".length).trim() || "BLOCKED";
      combined.push({
        comment,
        summary,
        sha,
        byReviewer: isReviewer(comment.user.login),
        timestampMs,
        url: comment.html_url ?? `${base}#issuecomment-${comment.id}`,
      });
    }
  }
  combined.sort((a, b) => compareComments(a.comment, b.comment));
  return combined.at(-1) ?? null;
}

export function countConsecutiveCiFailures(runs: readonly CiRunRecord[]): {
  count: number;
  latestFailedMs: number;
  latestFailedId: number;
} {
  const ignored = new Set(["cancelled", "skipped", "neutral"]);
  const decisive = runs
    .filter((r) => r.conclusion !== null && !ignored.has(r.conclusion.toLowerCase()))
    .map((r, idx) => ({
      id: r.id ?? idx + 1,
      conclusion: r.conclusion?.toLowerCase() ?? "",
      ms: r.updatedAt ? Date.parse(r.updatedAt) : Number.NaN,
    }))
    .sort((a, b) =>
      !Number.isNaN(a.ms) && !Number.isNaN(b.ms) && a.ms !== b.ms ? a.ms - b.ms : a.id - b.id,
    );
  let count = 0;
  let latestFailedMs = Number.NaN;
  let latestFailedId = 0;
  for (let i = decisive.length - 1; i >= 0; i -= 1) {
    const item = decisive[i];
    if (!item || item.conclusion === "success") break;
    if (count === 0) {
      latestFailedMs = item.ms;
      latestFailedId = item.id;
    }
    count += 1;
  }
  return { count, latestFailedMs, latestFailedId };
}

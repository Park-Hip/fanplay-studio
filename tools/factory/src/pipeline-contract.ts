/**
 * The v0.4 pipeline contract: one idea issue drives one game through a sequence of "luot" rounds.
 * Planner and Reviewer run on the operator's VPS: a small webhook service there receives GitHub
 * events and runs them one at a time through the Codex CLI (`pnpm factory plan` / `review`) using
 * the operator's ChatGPT/Codex subscription login, which lives only on that trusted machine.
 * Builder and CI run on GitHub Actions; state lives on GitHub, never on the VPS.
 * A maintainer or the Chief of Staff labels an idea issue `idea`, which starts the Planner.
 * The Planner writes the BRIEF, scaffolds the game, and files one `task` issue per unit of work.
 * Exactly one task issue is labelled `blueprint` at a time; Builder turns it into a PR on
 * `issue/<taskIssue>-<slug>` against `game/<slug>`, then CI `check` and `policy` gate the merge.
 * The Reviewer approves the PR or asks for a fix; fixes per task are capped (see CAPS).
 * A merged task issues the next queued task; when no task remains the luot moves to `playtest`,
 * publishes the playable build, and notifies through a hidden marker comment on the idea issue.
 * The operator plays the build and sends feedback; the `revise` label starts a new luot on the same
 * game, with the Planner amending the BRIEF and filing fresh tasks. State lives in a marker comment
 * on the idea issue (STATE_MARKER), re-read and re-validated on every run because issue and comment
 * bodies are untrusted input. Caps stop a runaway luot: fixes, tasks, hours, and per-call minutes.
 */
export const LABELS = {
  idea: "idea",
  revise: "revise",
  task: "task",
  build: "blueprint",
} as const;

export const MODELS = {
  planner: "gpt-6.1-sol",
  reviewer: "gpt-6.1-terra",
  builder: "opencode/muse-ember-1.1-free",
} as const;

// GitHub login of the Reviewer bot, shared by the Reviewer command and webhook reconcile.
export const REVIEWER_LOGIN = "parkhip-bot-junior";

// Reasoning effort for Planner and Reviewer model calls. Never raise this to a high level.
export const REASONING_EFFORT = "medium";

// Wall-clock minutes allowed per model call, Planner and Reviewer alike.
export const CAPS = {
  fixesPerTask: 2,
  tasksPerLuot: 15,
  hoursPerLuot: 24,
  plannerCallMinutes: 20,
  reviewerCallMinutes: 10,
} as const;

export type LuotStatus = "planning" | "building" | "finishing" | "playtest" | "stopped";
export type TaskStatus = "queued" | "running" | "done" | "failed";

export interface TaskState {
  issue: number;
  title: string;
  status: TaskStatus;
  fixes: number;
}

export interface LuotState {
  version: 1;
  idea: number;
  slug: string;
  luot: number;
  status: LuotStatus;
  stopReason?: string;
  luotStartedAt: string;
  tasks: TaskState[];
  handledCommentIds: number[];
}

export type NotifyKind = "brief" | "playtest" | "cap" | "out-of-scope" | "release" | "error";

export { BRIEF_HEADINGS, checkBriefShape } from "./pipeline-brief.ts";

const LUOT_STATUSES: readonly LuotStatus[] = [
  "planning",
  "building",
  "finishing",
  "playtest",
  "stopped",
];
const TASK_STATUSES: readonly TaskStatus[] = ["queued", "running", "done", "failed"];
const NOTIFY_KINDS: readonly NotifyKind[] = [
  "brief",
  "playtest",
  "cap",
  "out-of-scope",
  "release",
  "error",
];
const SLUG_RE = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})$/;
const SHA_RE = /^[0-9a-fA-F]{40}$/;

export function isValidSlug(slug: string): boolean {
  return slug.length <= 40 && SLUG_RE.test(slug);
}

export function taskIssueTitle(slug: string, idea: number, summary: string): string {
  return `[${slug}] #${idea}: ${summary}`;
}

export function taskBranch(taskIssue: number, slug: string): string {
  return `issue/${taskIssue}-${slug}`;
}

export function parseTaskBranch(ref: string): { issue: number; slug: string } | null {
  const match = /^(?:refs\/heads\/)?issue\/(\d+)-(.+)$/.exec(ref.trim());
  if (!match) return null;
  const slug = match[2] ?? "";
  const issue = Number(match[1]);
  if (!Number.isSafeInteger(issue) || issue <= 0 || !isValidSlug(slug)) return null;
  return { issue, slug };
}

export function gameBranch(slug: string): string {
  return `game/${slug}`;
}

export const STATE_MARKER = "<!-- fanplay:state v1 -->";

export function formatStateComment(state: LuotState): string {
  const oneLine = (text: string): string => text.replace(/\r?\n/g, " ");
  const lines = [
    STATE_MARKER,
    `Lượt ${state.luot} - game \`${state.slug}\` (issue ý tưởng #${state.idea}) - trạng thái: ${state.status}`,
  ];
  if (state.tasks.length === 0) {
    lines.push("- (chưa có việc nào)");
  } else {
    for (const task of state.tasks) {
      lines.push(
        `- Việc #${task.issue}: ${oneLine(task.title)} - ${task.status} (sửa: ${task.fixes})`,
      );
    }
  }
  if (state.stopReason) lines.push(`Lý do dừng: ${oneLine(state.stopReason)}`);
  lines.push("", "```json", JSON.stringify(state, null, 2), "```");
  return lines.join("\n");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isPositiveInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
}

function isNonNegativeInt(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function hasOnlyKeys(value: Record<string, unknown>, allowed: readonly string[]): boolean {
  return Object.keys(value).every((key) => allowed.includes(key));
}

const TASK_KEYS = ["issue", "title", "status", "fixes"] as const;
const LUOT_KEYS = [
  "version",
  "idea",
  "slug",
  "luot",
  "status",
  "stopReason",
  "luotStartedAt",
  "tasks",
  "handledCommentIds",
] as const;

function parseTaskState(value: unknown): TaskState | null {
  if (!isRecord(value) || !hasOnlyKeys(value, TASK_KEYS)) return null;
  if (!isPositiveInt(value.issue) || typeof value.title !== "string") return null;
  if (!TASK_STATUSES.includes(value.status as TaskStatus)) return null;
  if (!isNonNegativeInt(value.fixes)) return null;
  return {
    issue: value.issue,
    title: value.title,
    status: value.status as TaskStatus,
    fixes: value.fixes,
  };
}

function parseLuotState(value: unknown): LuotState | null {
  if (!isRecord(value) || !hasOnlyKeys(value, LUOT_KEYS)) return null;
  if (value.version !== 1 || !isPositiveInt(value.idea) || !isPositiveInt(value.luot)) return null;
  if (typeof value.slug !== "string" || !isValidSlug(value.slug)) return null;
  if (!LUOT_STATUSES.includes(value.status as LuotStatus)) return null;
  if (value.stopReason !== undefined && typeof value.stopReason !== "string") return null;
  if (typeof value.luotStartedAt !== "string" || !ISO_RE.test(value.luotStartedAt)) return null;
  if (Number.isNaN(Date.parse(value.luotStartedAt))) return null;
  if (!Array.isArray(value.tasks) || !Array.isArray(value.handledCommentIds)) return null;
  if (!value.handledCommentIds.every(isPositiveInt)) return null;
  const tasks: TaskState[] = [];
  for (const raw of value.tasks) {
    const task = parseTaskState(raw);
    if (!task) return null;
    tasks.push(task);
  }
  const state: LuotState = {
    version: 1,
    idea: value.idea,
    slug: value.slug,
    luot: value.luot,
    status: value.status as LuotStatus,
    luotStartedAt: value.luotStartedAt,
    tasks,
    handledCommentIds: [...value.handledCommentIds],
  };
  if (value.stopReason !== undefined) state.stopReason = value.stopReason;
  return state;
}

export function parseStateComment(body: string): LuotState | null {
  try {
    if (!body.includes(STATE_MARKER)) return null;
    const match = /```json[^\S\r\n]*\r?\n([\s\S]*?)\r?\n```/.exec(body);
    if (!match?.[1]) return null;
    return parseLuotState(JSON.parse(match[1]) as unknown);
  } catch {
    return null;
  }
}

export function pickStateComment(
  comments: { id: number; authorLogin: string; body: string }[],
  botLogin: string,
): { id: number; state: LuotState } | null {
  for (let index = comments.length - 1; index >= 0; index--) {
    const comment = comments[index];
    if (comment?.authorLogin !== botLogin) continue;
    const state = parseStateComment(comment.body);
    if (state) return { id: comment.id, state };
  }
  return null;
}

export function notifyMarker(kind: NotifyKind): string {
  return `<!-- fanplay:notify kind=${kind} -->`;
}

export function parseNotifyKind(body: string): NotifyKind | null {
  const match = /<!--\s*fanplay:notify kind=([a-z-]+)\s*-->/.exec(body);
  const kind = match?.[1];
  return NOTIFY_KINDS.includes(kind as NotifyKind) ? (kind as NotifyKind) : null;
}

export function reviewMarker(sha: string): string {
  if (!SHA_RE.test(sha)) throw new Error(`review marker needs a 40-hex commit sha, got "${sha}"`);
  return `<!-- fanplay:review sha=${sha.toLowerCase()} -->`;
}

export function parseReviewSha(body: string): string | null {
  const match = /<!--\s*fanplay:review sha=([0-9a-fA-F]{40})\s*-->/.exec(body);
  return match?.[1]?.toLowerCase() ?? null;
}

export function luotExpired(state: LuotState, now: Date): boolean {
  const startedAt = Date.parse(state.luotStartedAt);
  if (Number.isNaN(startedAt)) return true;
  return now.getTime() - startedAt >= CAPS.hoursPerLuot * 3_600_000;
}

export function taskCapReached(state: LuotState): boolean {
  return state.tasks.length >= CAPS.tasksPerLuot;
}

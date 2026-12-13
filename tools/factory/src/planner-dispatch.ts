import {
  LABELS,
  formatStateComment,
  gameBranch,
  notifyMarker,
  taskIssueTitle,
  type LuotState,
  type NotifyKind,
} from "./pipeline-contract.ts";
import { parseAcceptanceRows, parseDefaultsSection, type PlannerTask } from "./planner-prompt.ts";
import type { PlannerDeps } from "./planner-types.ts";

/** Removes guarded secrets and @mention triggers from text bound for a comment. */
export function sanitizeForComment(text: string, deps: PlannerDeps): string {
  let cleaned = text;
  for (const secret of deps.secretsToGuard ?? []) {
    if (secret.length > 0) cleaned = cleaned.replaceAll(secret, "***");
  }
  return cleaned.replace(/@(?=[A-Za-z0-9])/g, "");
}

export async function upsertStateComment(
  deps: PlannerDeps,
  idea: number,
  existingCommentId: number | null,
  state: LuotState,
): Promise<number> {
  const body = formatStateComment(state);
  if (existingCommentId !== null) {
    await deps.github.updateComment(existingCommentId, body);
    return existingCommentId;
  }
  const created = await deps.github.createComment(idea, body);
  return created.id;
}

export async function notifyExists(
  deps: PlannerDeps,
  idea: number,
  kind: NotifyKind,
): Promise<boolean> {
  const marker = notifyMarker(kind);
  const comments = await deps.github.listComments(idea);
  return comments.some(
    (comment) => comment.authorLogin === deps.botLogin && comment.body.includes(marker),
  );
}

/** Posts a notify comment unless the bot already posted one with this marker. */
export async function postNotifyOnce(
  deps: PlannerDeps,
  idea: number,
  kind: NotifyKind,
  body: string,
): Promise<void> {
  if (await notifyExists(deps, idea, kind)) return;
  await deps.github.createComment(idea, sanitizeForComment(body, deps));
}

export interface StopLuotOptions {
  slug: string;
  message: string;
  kind: NotifyKind;
  notifyBody: string;
  commentId: number | null;
  luotStartedAt: string;
  handledCommentIds: number[];
}

/** Writes the stopped state (in place when possible) and posts the notify comment once. */
export async function stopLuot(
  deps: PlannerDeps,
  idea: number,
  options: StopLuotOptions,
): Promise<number> {
  const message = sanitizeForComment(options.message, deps);
  const state: LuotState = {
    version: 1,
    idea,
    slug: options.slug,
    luot: 1,
    status: "stopped",
    stopReason: message,
    luotStartedAt: options.luotStartedAt,
    tasks: [],
    handledCommentIds: options.handledCommentIds,
  };
  const commentId = await upsertStateComment(deps, idea, options.commentId, state);
  await postNotifyOnce(deps, idea, options.kind, options.notifyBody);
  return commentId;
}

export function errorNotifyBody(message: string): string {
  return `${notifyMarker("error")}\nPlanner đã dừng lượt này vì lỗi.\n${message}`;
}

export function outOfScopeNotifyBody(idea: number, reason: string): string {
  return `${notifyMarker("out-of-scope")}\nÝ tưởng #${idea} nằm ngoài phạm vi của factory.\nLý do: ${reason}\nPhần này không được lập BRIEF hay chia việc.`;
}

export function briefNotifyBody(
  ownerRepo: string,
  slug: string,
  brief: string,
  taskCount: number,
): string {
  const defaults = parseDefaultsSection(brief) || "Chưa có bảng mặc định trong BRIEF.";
  const link = `https://github.com/${ownerRepo}/blob/${gameBranch(slug)}/games/${slug}/BRIEF.md`;
  return [
    notifyMarker("brief"),
    `BRIEF của game \`${slug}\` đã sẵn sàng cho lượt 1: ${link}`,
    `Số việc: ${taskCount}`,
    "",
    "## Mặc định Planner chọn",
    defaults,
  ].join("\n");
}

function taskBody(
  slug: string,
  idea: number,
  task: PlannerTask,
  index: number,
  total: number,
  acRows: Map<string, string>,
): string {
  const rows = task.acceptance.map((id) => acRows.get(id) ?? `- ${id}`);
  return [
    `Việc ${index + 1}/${total} của lượt 1`,
    "",
    `Ý tưởng: #${idea}`,
    "",
    `Đọc \`games/${slug}/BRIEF.md\` trên nhánh \`game/${slug}\`.`,
    "",
    "## Phạm vi",
    "",
    task.scope,
    "",
    "## Tiêu chí nghiệm thu",
    "",
    ...rows,
    "",
  ].join("\n");
}

export interface DispatchOptions {
  slug: string;
  brief: string;
  tasks: PlannerTask[];
  commentId: number | null;
  luotStartedAt: string;
  handledCommentIds: number[];
}

/**
 * Steps 7c-7f: create task issues in order (reusing exact-title matches and linking
 * sub-issues idempotently), flip the state to building, label task 1 `blueprint`
 * and post the brief notify. Safe to rerun after a crash at any point.
 */
export async function dispatchTasks(
  deps: PlannerDeps,
  idea: number,
  options: DispatchOptions,
): Promise<number[]> {
  const acRows = parseAcceptanceRows(options.brief);
  const taskNumbers: number[] = [];
  const taskStates: LuotState["tasks"] = [];
  for (let index = 0; index < options.tasks.length; index++) {
    const task = options.tasks[index] ?? { summary: "", scope: "", acceptance: [] };
    const title = taskIssueTitle(options.slug, idea, task.summary);
    const found = await deps.github.findIssueByExactTitle(title);
    const issue =
      found ??
      (await deps.github.createIssue({
        title,
        body: taskBody(options.slug, idea, task, index, options.tasks.length, acRows),
        labels: [LABELS.task],
      }));
    const subIssues = await deps.github.listSubIssues(idea);
    if (!subIssues.some((sub) => sub.number === issue.number)) {
      await deps.github.addSubIssue(idea, issue.id);
    }
    taskNumbers.push(issue.number);
    taskStates.push({
      issue: issue.number,
      title: task.summary,
      status: index === 0 ? "running" : "queued",
      fixes: 0,
    });
  }
  const state: LuotState = {
    version: 1,
    idea,
    slug: options.slug,
    luot: 1,
    status: "building",
    luotStartedAt: options.luotStartedAt,
    tasks: taskStates,
    handledCommentIds: options.handledCommentIds,
  };
  await upsertStateComment(deps, idea, options.commentId, state);
  const firstTask = taskNumbers[0];
  if (firstTask !== undefined) {
    const current = await deps.github.getIssue(firstTask);
    if (!current.labels.includes(LABELS.build)) {
      await deps.github.addLabel(firstTask, LABELS.build);
    }
  }
  await postNotifyOnce(
    deps,
    idea,
    "brief",
    briefNotifyBody(deps.ownerRepo, options.slug, options.brief, taskNumbers.length),
  );
  return taskNumbers;
}

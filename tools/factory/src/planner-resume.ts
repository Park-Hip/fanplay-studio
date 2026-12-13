import { LABELS, gameBranch, type LuotState } from "./pipeline-contract.ts";
import {
  briefNotifyBody,
  dispatchTasks,
  errorNotifyBody,
  notifyExists,
  postNotifyOnce,
  stopLuot,
} from "./planner-dispatch.ts";
import { parseBriefTasks } from "./planner-prompt.ts";
import type { PlannerDeps, PlannerResult } from "./planner-types.ts";
import { buildResult } from "./planner-types.ts";

function titleFromBrief(brief: string, slug: string): string {
  const firstLine = brief.split(/\r?\n/)[0] ?? "";
  const title = /^# BRIEF:\s*(.+)$/.exec(firstLine)?.[1]?.trim() ?? "";
  return title.length > 0 ? title : slug;
}

/** Resumes from step 7c using the BRIEF already on game/<slug>; no model call. */
export async function resumeFromBrief(
  deps: PlannerDeps,
  idea: number,
  slug: string,
  commentId: number,
  luotStartedAt: string,
  handledCommentIds: number[],
  dryRun: boolean,
  startedMs: number,
): Promise<PlannerResult> {
  const branch = gameBranch(slug);
  const brief = await deps.github.getFileOnBranch(branch, `games/${slug}/BRIEF.md`);
  if (!brief) {
    const message = `Không đọc được BRIEF trên nhánh ${branch} để tiếp tục lượt.`;
    await stopLuot(deps, idea, {
      slug,
      message,
      kind: "error",
      notifyBody: errorNotifyBody(message),
      commentId,
      luotStartedAt,
      handledCommentIds,
    });
    return buildResult({
      idea,
      slug,
      status: "stopped",
      reason: message,
      durationMs: Date.now() - startedMs,
    });
  }
  const tasks = parseBriefTasks(brief);
  if (tasks.length === 0) {
    const message = `BRIEF trên nhánh ${branch} không có việc nào trong mục Việc.`;
    await stopLuot(deps, idea, {
      slug,
      message,
      kind: "error",
      notifyBody: errorNotifyBody(message),
      commentId,
      luotStartedAt,
      handledCommentIds,
    });
    return buildResult({
      idea,
      slug,
      status: "stopped",
      reason: message,
      durationMs: Date.now() - startedMs,
    });
  }
  if (dryRun) {
    const titleVi = titleFromBrief(brief, slug);
    return buildResult({
      idea,
      slug,
      status: "dry-run",
      durationMs: Date.now() - startedMs,
      plan: { slug, titleEn: titleVi, titleVi, brief, tasks },
    });
  }
  const taskNumbers = await dispatchTasks(deps, idea, {
    slug,
    brief,
    tasks,
    commentId,
    luotStartedAt,
    handledCommentIds,
  });
  return buildResult({
    idea,
    slug,
    status: "building",
    taskNumbers,
    durationMs: Date.now() - startedMs,
  });
}

/**
 * A building state whose dispatch steps (label, notify) may have been cut short by a
 * crash: finish only the missing effects. When both already exist this is a plain
 * rerun of a planned idea and nothing is written.
 */
export async function resumeBuildingDispatch(
  deps: PlannerDeps,
  idea: number,
  state: LuotState,
  dryRun: boolean,
  startedMs: number,
): Promise<PlannerResult> {
  const taskNumbers = state.tasks.map((task) => task.issue);
  const slug = state.slug;
  if (dryRun) {
    return buildResult({
      idea,
      slug,
      status: "dry-run",
      reason: "Ý tưởng đã ở trạng thái building; dry-run không viết thêm gì.",
      durationMs: Date.now() - startedMs,
    });
  }
  const firstTask = state.tasks[0];
  let labelPresent = false;
  if (firstTask) {
    const current = await deps.github.getIssue(firstTask.issue);
    labelPresent = current.labels.includes(LABELS.build);
  }
  const notifyPresent = await notifyExists(deps, idea, "brief");
  if (labelPresent && notifyPresent) {
    return buildResult({
      idea,
      slug,
      status: "already-planned",
      reason: "Ý tưởng đã lập kế hoạch và đang building.",
      taskNumbers,
      durationMs: Date.now() - startedMs,
    });
  }
  if (firstTask && !labelPresent) {
    await deps.github.addLabel(firstTask.issue, LABELS.build);
  }
  if (!notifyPresent) {
    const brief =
      (await deps.github.getFileOnBranch(gameBranch(slug), `games/${slug}/BRIEF.md`)) ?? "";
    await postNotifyOnce(
      deps,
      idea,
      "brief",
      briefNotifyBody(deps.ownerRepo, slug, brief, taskNumbers.length),
    );
  }
  return buildResult({
    idea,
    slug,
    status: "building",
    reason: "Đã tiếp tục các bước còn thiếu sau khi chạy trước bị gián đoạn.",
    taskNumbers,
    durationMs: Date.now() - startedMs,
  });
}

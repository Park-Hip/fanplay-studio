import {
  CAPS,
  STATE_MARKER,
  checkBriefShape,
  gameBranch,
  isValidSlug,
} from "./pipeline-contract.ts";
import type { PlannerComment, PlannerGitHub } from "./planner-github.ts";
import { assembleBrief, parseAcceptanceRows, type PlannerPlan } from "./planner-prompt.ts";
import type { PlannerDeps } from "./planner-types.ts";

const WRITER_PERMISSIONS: readonly string[] = ["admin", "maintain", "write"];

export function isWriter(permission: string | null | undefined): boolean {
  return WRITER_PERMISSIONS.includes(permission ?? "");
}

/** Slug for stopped states: the plan slug when valid, else idea-<n>, collision-resolved. */
export async function fallbackSlugForPlan(
  github: PlannerGitHub,
  plan: PlannerPlan | null,
  idea: number,
): Promise<string> {
  return resolveSlug(github, plan && isValidSlug(plan.slug) ? plan.slug : `idea-${idea}`);
}

async function resolveSlug(github: PlannerGitHub, base: string): Promise<string> {
  let candidate = base;
  let suffix = 2;
  for (;;) {
    const taken =
      (await github.pathExistsOnMain(`games/${candidate}`)) ||
      (await github.branchExists(gameBranch(candidate)));
    if (!taken) return candidate;
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, 40 - tail.length).replace(/-+$/, "")}${tail}`;
    suffix += 1;
  }
}

export interface ValidatedPlan {
  problems: string[];
  slug: string;
  brief: string;
}

export async function validatePlan(
  deps: PlannerDeps,
  plan: PlannerPlan,
  idea: number,
): Promise<ValidatedPlan> {
  const problems: string[] = [];
  if (!isValidSlug(plan.slug)) {
    problems.push(
      `slug không hợp lệ: "${plan.slug}" (cần chữ thường, số và gạch ngang, tối đa 40 ký tự)`,
    );
  }
  if (plan.titleEn.trim() === "") problems.push("titleEn không được để trống");
  if (plan.titleVi.trim() === "") problems.push("titleVi không được để trống");
  if (plan.tasks.length < 1 || plan.tasks.length > CAPS.tasksPerLuot) {
    problems.push(`số việc phải từ 1 đến ${CAPS.tasksPerLuot}, nhận được ${plan.tasks.length}`);
  }
  plan.tasks.forEach((task, index) => {
    if (task.summary.trim() === "") problems.push(`việc ${index + 1} thiếu summary`);
    if (task.summary.length > 70) {
      problems.push(`summary của việc ${index + 1} dài ${task.summary.length} ký tự, tối đa 70`);
    }
    if (task.scope.trim() === "") problems.push(`việc ${index + 1} thiếu scope`);
    if (task.acceptance.length === 0)
      problems.push(`việc ${index + 1} chưa tham chiếu tiêu chí nào`);
  });
  if (/^## Việc\s*$/m.test(plan.brief)) {
    problems.push("brief không được chứa mục ## Việc; hệ thống tự thêm mục này");
  }
  const brief = assembleBrief(plan, idea);
  for (const problem of checkBriefShape(brief)) problems.push(`BRIEF: ${problem}`);
  const knownIds = new Set(parseAcceptanceRows(brief).keys());
  const referenced = new Set<string>();
  for (const task of plan.tasks) {
    for (const id of task.acceptance) {
      referenced.add(id);
      if (!knownIds.has(id)) problems.push(`tiêu chí ${id} không tồn tại trong BRIEF`);
    }
  }
  for (const id of knownIds) {
    if (!referenced.has(id)) problems.push(`tiêu chí ${id} chưa được việc nào tham chiếu`);
  }
  const base = isValidSlug(plan.slug) ? plan.slug : `idea-${idea}`;
  const slug = await resolveSlug(deps.github, base);
  return { problems, slug, brief };
}

export async function trustedComments(
  deps: PlannerDeps,
  sender: string,
  comments: PlannerComment[],
): Promise<{ authorLogin: string; body: string }[]> {
  const cache = new Map<string, boolean>([[sender, true]]);
  const trusted: { authorLogin: string; body: string }[] = [];
  for (const comment of comments) {
    if (comment.body.includes(STATE_MARKER) || comment.body.includes("fanplay:notify")) continue;
    let allowed = cache.get(comment.authorLogin);
    if (allowed === undefined) {
      allowed =
        comment.authorLogin === deps.botLogin ||
        isWriter(await deps.github.getPermission(comment.authorLogin));
      cache.set(comment.authorLogin, allowed);
    }
    if (allowed) trusted.push({ authorLogin: comment.authorLogin, body: comment.body });
  }
  return trusted;
}

import { botName, formatHandoff, WORKER_ACTIONS } from "./next-format.ts";
import type { Mentions, NextDecision } from "./next-state.ts";

/**
 * Arguments for MausBot's `coordinate_bots` tool, so Chief hands work to a teammate
 * through the runtime instead of an @mention.
 *
 * MausBot follows @mention chains in a room for at most 3 bot hops after a person's message
 * (`MAX_GROUP_HOPS` in OpenMausBot 0.1.195), so a mention relay stalls mid-issue.
 * Work handed out with `coordinate_bots` is a durable assignment: the teammate's reply
 * resumes Chief in the same conversation, with no hop limit.
 */
export interface Dispatch {
  tool: "coordinate_bots";
  bot_ids: [string];
  reason: string;
  rework: boolean;
  done_when: string;
  message: string;
}

/** OpenMausBot 0.1.195 limits for `coordinate_bots` fields. */
export const DISPATCH_LIMITS = { message: 12_000, done_when: 1_000, reason: 200 } as const;

const REPORT_RULE =
  "Xong hoặc bị chặn đều kết thúc lượt bằng đúng khối bàn giao theo AGENTS.md (Verdict PASS | FAIL | BLOCKED, SHA đầy đủ 40 ký tự, link bằng chứng trên GitHub). " +
  "Không gắn thẻ (mention) bot nào và không gọi close_thread: câu trả lời tự quay về Chief.";

function doneWhen(d: NextDecision): string {
  const verify = `\`pnpm factory verify ${d.slug}\` PASS trên đúng SHA đã push`;
  const reply = "câu trả lời là khối bàn giao theo AGENTS.md";
  switch (d.action) {
    case "BUILD_ISSUE":
      return `Đã mở PR vào game/${d.slug} cho issue #${d.issue ?? 0} kèm \`gh pr merge --auto --squash\`, ${verify}, và ${reply} có SHA đầy đủ.`;
    case "FIX_PR":
      return `PR #${d.pr ?? 0} qua \`pnpm factory pr-policy\`, thân PR khớp SHA mới nhất, ${verify} (nếu có đổi code), và ${reply} có SHA đầy đủ.`;
    case "FIX_CI":
    case "FIX_REVIEW":
      return `PR #${d.pr ?? 0} đã được push bản sửa, ${verify}, và ${reply} có SHA đầy đủ.`;
    case "REVIEW_PR":
      return `Đã gửi review gốc trên PR #${d.pr ?? 0} (\`gh pr review --approve\` hoặc \`--request-changes\`) khớp commit \`${d.sha}\` (hoặc comment \`BLOCKED:\` nếu lỗi hạ tầng), và ${reply} có link review đó.`;
    case "DIAGNOSE":
      return `Có comment trên issue #${d.issue ?? 0} mở đầu bằng \`DIAGNOSIS:\` nêu nguyên nhân gốc, cách tái hiện và hướng sửa, và ${reply} có link comment đó.`;
    default:
      return reply;
  }
}

function reasonLine(d: NextDecision): string {
  const subject =
    d.action === "BUILD_ISSUE" || d.action === "DIAGNOSE"
      ? `issue #${d.issue ?? 0}`
      : `PR #${d.pr ?? 0}`;
  return `${d.slug} ${subject}: ${d.action}`;
}

function fit(text: string, max: number): string {
  if (text.length <= max) return text;
  const marker = "\n[đã cắt bớt, xem log đầy đủ trên GitHub]";
  return `${text.slice(0, max - marker.length)}${marker}`;
}

function isReworkDecision(d: NextDecision): boolean {
  if (d.rework !== undefined) return d.rework;
  return d.action === "FIX_PR" || d.action === "FIX_CI" || d.action === "FIX_REVIEW";
}

/** The `coordinate_bots` call for a teammate's step, or null when Chief or a person acts next. */
export function buildDispatch(decision: NextDecision, mentions: Mentions): Dispatch | null {
  if (!WORKER_ACTIONS.has(decision.action)) return null;
  const assignee =
    decision.action === "REVIEW_PR" || decision.action === "DIAGNOSE"
      ? mentions.reviewer
      : mentions.builder;
  const intro = `Việc Chief giao qua \`pnpm factory next ${decision.slug}\` (Action: ${decision.action}). Làm theo charter của bạn và AGENTS.md.`;
  const room = DISPATCH_LIMITS.message - intro.length - REPORT_RULE.length - 4;
  const handoff = fit(formatHandoff(decision, mentions, "dispatch"), room);
  const message = [intro, "", handoff, "", REPORT_RULE].join("\n");
  return {
    tool: "coordinate_bots",
    bot_ids: [botName(assignee)],
    reason: fit(reasonLine(decision), DISPATCH_LIMITS.reason),
    rework: isReworkDecision(decision),
    done_when: fit(doneWhen(decision), DISPATCH_LIMITS.done_when),
    message,
  };
}

/** The text `pnpm factory next` prints: the action, the group handoff block, and the dispatch when a teammate acts next. */
export function formatNextOutput(decision: NextDecision, mentions: Mentions): string {
  const head = `Action: ${decision.action}\n\n${formatHandoff(decision, mentions)}`;
  const dispatch = buildDispatch(decision, mentions);
  if (!dispatch) return head;
  const { tool, ...args } = dispatch;
  return [
    head,
    "",
    `Giao việc: gọi ${tool} với đúng các tham số JSON dưới đây, rồi kết thúc lượt (kết quả tự gọi lại Chief):`,
    JSON.stringify(args),
  ].join("\n");
}

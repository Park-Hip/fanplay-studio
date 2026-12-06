import type { Mentions, NextAction, NextDecision } from "./next-state.ts";

/** Where a handoff block is read: pasted into the group chat, or sent to a teammate by coordinate_bots. */
export type HandoffAudience = "group" | "dispatch";

/** A step a teammate does and then reports back on. */
interface WorkerStep {
  kind: "worker";
  owner: string;
  done: string;
  unchecked: string;
  task: string;
  handBack: "bàn giao" | "bàn giao lại";
}

/** A step Chief or the human does. */
interface OwnStep {
  kind: "own";
  owner: string;
  done: string;
  unchecked: string;
  nextStep: string;
}

type HandoffParts = WorkerStep | OwnStep;

export const WORKER_ACTIONS: ReadonlySet<NextAction> = new Set([
  "BUILD_ISSUE",
  "FIX_PR",
  "FIX_CI",
  "REVIEW_PR",
  "FIX_REVIEW",
  "DIAGNOSE",
]);

function buildParts(d: NextDecision, m: Mentions): HandoffParts {
  const branch = d.headRef ?? `issue/${d.issue ?? 0}-${d.slug}`;
  switch (d.action) {
    case "BUILD_ISSUE": {
      const diagNote = d.diagnosisUrl ? ` (theo chẩn đoán ${d.diagnosisUrl})` : "";
      return {
        kind: "worker",
        owner: m.builder,
        done: d.reason,
        unchecked: `Chưa có PR cho issue #${d.issue ?? 0}.`,
        task: `Làm issue #${d.issue ?? 0} (${d.issueUrl ?? d.targetUrl})${diagNote} trên nhánh ${branch} theo skills/build-issue.md`,
        handBack: d.rework ? "bàn giao lại" : "bàn giao",
      };
    }
    case "FIX_PR": {
      const diagNote = d.diagnosisUrl ? ` (theo chẩn đoán ${d.diagnosisUrl})` : "";
      return {
        kind: "worker",
        owner: m.builder,
        done: d.reason,
        unchecked: `PR #${d.pr ?? 0} chưa qua cổng pr-policy trên ${d.sha}.`,
        task: `Sửa lỗi cổng PR trên nhánh ${branch}${diagNote} và cập nhật PR #${d.pr ?? 0} bằng \`pnpm factory pr-body\` / \`gh pr edit\``,
        handBack: "bàn giao lại",
      };
    }
    case "FIX_CI": {
      const job = d.jobName ?? "check";
      const logBlock =
        d.logLines && d.logLines.length > 0
          ? `\nLog lỗi cuối (${job}):\n${d.logLines.join("\n")}`
          : "";
      const diagNote = d.diagnosisUrl ? ` theo chẩn đoán ${d.diagnosisUrl}` : "";
      return {
        kind: "worker",
        owner: m.builder,
        done: `${d.reason}${logBlock}`,
        unchecked: `Chưa chấm review PR #${d.pr ?? 0} vì CI đỏ trên ${d.sha}.`,
        task: `Sửa lỗi CI ở job "${job}"${diagNote} trên nhánh ${branch}, cập nhật PR #${d.pr ?? 0}`,
        handBack: "bàn giao lại",
      };
    }
    case "REVIEW_PR":
      return {
        kind: "worker",
        owner: m.reviewer,
        done: d.reason,
        unchecked: `Nội dung diff, tiêu chí nghiệm thu của issue #${d.issue ?? 0} và ảnh 3 khung.`,
        task: `Chấm PR #${d.pr ?? 0} @ ${d.sha} bằng \`gh pr review\` theo skills/review-pr.md`,
        handBack: d.rework ? "bàn giao lại" : "bàn giao",
      };
    case "FIX_REVIEW": {
      const reviewLink = d.commentUrl ?? d.targetUrl;
      const guidance = d.diagnosisUrl
        ? `chẩn đoán ${d.diagnosisUrl} và nhận xét ${reviewLink}`
        : `nhận xét ${reviewLink}`;
      return {
        kind: "worker",
        owner: m.builder,
        done: d.reason,
        unchecked: `Bản sửa mới cho PR #${d.pr ?? 0} trên nhánh ${branch}.`,
        task: `Sửa PR #${d.pr ?? 0} theo ${guidance} trên nhánh ${branch}, cập nhật PR`,
        handBack: "bàn giao lại",
      };
    }
    case "DIAGNOSE": {
      const job = d.jobName ?? "check";
      const logBlock =
        d.logLines && d.logLines.length > 0
          ? `\nLog lỗi cuối (${job}):\n${d.logLines.join("\n")}`
          : "";
      return {
        kind: "worker",
        owner: m.reviewer,
        done: `${d.reason}${logBlock}`,
        unchecked: `Nguyên nhân gốc khiến PR #${d.pr ?? 0} / issue #${d.issue ?? 0} bị kẹt trên ${d.sha}.`,
        task: `Đọc code và log của PR #${d.pr ?? 0} @ ${d.sha}, tái hiện lỗi, đăng comment bắt đầu bằng DIAGNOSIS: trên issue #${d.issue ?? 0} (${d.issueUrl ?? d.targetUrl})`,
        handBack: "bàn giao lại",
      };
    }
    case "SHIP_GAME":
      return {
        kind: "own",
        owner: m.chief,
        done: d.reason,
        unchecked: `Đăng preview từ bản đã PASS trên game/${d.slug} và mở PR vào main.`,
        nextStep: `Thực hiện \`skills/ship-game.md\` cho game ${d.slug} rồi gửi người duyệt PR vào main. ${m.chief}`,
      };
    case "ESCALATE_HUMAN": {
      const focusUrl = d.diagnosisUrl ?? d.commentUrl ?? d.targetUrl;
      return {
        kind: "own",
        owner: "Con người",
        done: d.reason,
        unchecked: "Bước tự động tiếp theo đang bị chặn, cần quyết định của người vận hành.",
        nextStep: `Cần người kiểm tra ${focusUrl} và quyết định hướng xử lý.`,
      };
    }
  }
}

/** A mention such as "@Builder Luna" names the bot "Builder Luna". */
export function botName(mention: string): string {
  return mention.replace(/^@+/, "").trim();
}

function nextStepLine(parts: HandoffParts, m: Mentions, audience: HandoffAudience): string {
  if (parts.kind === "own") return parts.nextStep;
  if (audience === "dispatch") return `${parts.task}.`;
  return `${parts.task} rồi ${parts.handBack} cho ${m.chief}. ${parts.owner}`;
}

export function formatHandoff(
  decision: NextDecision,
  mentions: Mentions,
  audience: HandoffAudience = "group",
): string {
  const issueLabel = decision.issue !== null ? `#${decision.issue}` : "không còn";
  const parts = buildParts(decision, mentions);
  const owner = audience === "dispatch" ? botName(parts.owner) : parts.owner;
  return [
    `Game: ${decision.slug}   Issue: ${issueLabel}        Owner tiếp theo: ${owner}`,
    `PR / commit: ${decision.targetUrl} @ ${decision.sha}`,
    `Verdict: ${decision.verdict}    CI: ${decision.ci}`,
    `Đã làm: ${parts.done}`,
    `Chưa kiểm được: ${parts.unchecked}`,
    `Bước tiếp: ${nextStepLine(parts, mentions, audience)}`,
  ].join("\n");
}

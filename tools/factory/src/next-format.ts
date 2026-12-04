import type { Mentions, NextDecision } from "./next-state.ts";

interface HandoffParts {
  owner: string;
  done: string;
  unchecked: string;
  nextStep: string;
}

function buildParts(d: NextDecision, m: Mentions): HandoffParts {
  const branch = d.headRef ?? `issue/${d.issue ?? 0}-${d.slug}`;
  switch (d.action) {
    case "BUILD_ISSUE":
      return {
        owner: m.builder,
        done: d.reason,
        unchecked: `Chưa có PR cho issue #${d.issue ?? 0}.`,
        nextStep: `Làm issue #${d.issue ?? 0} (${d.issueUrl ?? d.targetUrl}) trên nhánh ${branch} theo skills/build-issue.md rồi bàn giao cho ${m.chief}. ${m.builder}`,
      };
    case "FIX_CI": {
      const job = d.jobName ?? "check";
      const logBlock =
        d.logLines && d.logLines.length > 0
          ? `\nLog lỗi cuối (${job}):\n${d.logLines.join("\n")}`
          : "";
      return {
        owner: m.builder,
        done: `${d.reason}${logBlock}`,
        unchecked: `Chưa chấm review PR #${d.pr ?? 0} vì CI đỏ trên ${d.sha}.`,
        nextStep: `Sửa lỗi CI ở job "${job}" trên nhánh ${branch}, cập nhật PR #${d.pr ?? 0} rồi bàn giao lại cho ${m.chief}. ${m.builder}`,
      };
    }
    case "REVIEW_PR":
      return {
        owner: m.reviewer,
        done: d.reason,
        unchecked: `Nội dung diff, tiêu chí nghiệm thu của issue #${d.issue ?? 0} và ảnh 3 khung.`,
        nextStep: `Chấm PR #${d.pr ?? 0} @ ${d.sha} theo skills/review-pr.md rồi bàn giao cho ${m.chief}. ${m.reviewer}`,
      };
    case "FIX_REVIEW": {
      const verdictLink = d.commentUrl ?? d.targetUrl;
      const guidance = d.diagnosisUrl
        ? `chẩn đoán ${d.diagnosisUrl} và nhận xét ${verdictLink}`
        : `nhận xét ${verdictLink}`;
      return {
        owner: m.builder,
        done: d.reason,
        unchecked: `Bản sửa mới cho PR #${d.pr ?? 0} trên nhánh ${branch}.`,
        nextStep: `Sửa PR #${d.pr ?? 0} theo ${guidance} trên nhánh ${branch}, cập nhật PR rồi bàn giao lại cho ${m.chief}. ${m.builder}`,
      };
    }
    case "DIAGNOSE":
      return {
        owner: m.reviewer,
        done: d.reason,
        unchecked: `Nguyên nhân gốc khiến issue #${d.issue ?? 0} nhận 2 lần VERDICT: FAIL liên tiếp.`,
        nextStep: `Đọc code và log của PR #${d.pr ?? 0} @ ${d.sha}, tái hiện lỗi, đăng comment bắt đầu bằng DIAGNOSIS: trên issue #${d.issue ?? 0} (${d.issueUrl ?? d.targetUrl}) rồi bàn giao lại cho ${m.chief}. ${m.reviewer}`,
      };
    case "MERGE_PR":
      return {
        owner: m.chief,
        done: `${d.reason}${d.commentUrl ? ` (${d.commentUrl})` : ""}`,
        unchecked: `Gộp PR #${d.pr ?? 0} vào game/${d.slug} và đóng issue #${d.issue ?? 0}.`,
        nextStep: `Chạy \`pnpm factory merge-pr ${d.pr ?? 0} --apply\` rồi chạy lại \`pnpm factory next ${d.slug}\`. ${m.chief}`,
      };
    case "SHIP_GAME":
      return {
        owner: m.chief,
        done: d.reason,
        unchecked: `Verify bản gộp cuối trên game/${d.slug}, đăng preview và mở PR vào main.`,
        nextStep: `Thực hiện \`skills/ship-game.md\` cho game ${d.slug} rồi gửi người duyệt PR vào main. ${m.chief}`,
      };
    case "ESCALATE_HUMAN": {
      const focusUrl = d.diagnosisUrl ?? d.commentUrl ?? d.targetUrl;
      return {
        owner: "Con người",
        done: d.reason,
        unchecked: "Bước tự động tiếp theo đang bị chặn, cần quyết định của người vận hành.",
        nextStep: `Cần người kiểm tra ${focusUrl} và quyết định hướng xử lý.`,
      };
    }
  }
}

export function formatHandoff(decision: NextDecision, mentions: Mentions): string {
  const issueLabel = decision.issue !== null ? `#${decision.issue}` : "không còn";
  const parts = buildParts(decision, mentions);
  return [
    `Game: ${decision.slug}   Issue: ${issueLabel}        Owner tiếp theo: ${parts.owner}`,
    `PR / commit: ${decision.targetUrl} @ ${decision.sha}`,
    `Verdict: ${decision.verdict}    CI: ${decision.ci}`,
    `Đã làm: ${parts.done}`,
    `Chưa kiểm được: ${parts.unchecked}`,
    `Bước tiếp: ${parts.nextStep}`,
  ].join("\n");
}

export function formatNextOutput(decision: NextDecision, mentions: Mentions): string {
  return `Action: ${decision.action}\n\n${formatHandoff(decision, mentions)}`;
}

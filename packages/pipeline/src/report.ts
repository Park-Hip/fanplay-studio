import type { Delivery } from "./deliver.ts";
import type { ObjectiveStatus } from "./e2e-report.ts";
import type { RunResult } from "./pipeline.ts";

const MARK: Record<ObjectiveStatus["status"], string> = {
  passed: "đạt",
  failed: "trượt",
  unverified: "chưa kiểm",
};
const KIND: Record<ObjectiveStatus["verify"], string> = {
  test: "test",
  playthrough: "playthrough",
  visual: "critic xem ảnh",
};

function escapeCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
}

export function objectivesTable(objectives: readonly ObjectiveStatus[]): string {
  if (objectives.length === 0) return "_Chưa có kết quả verify._";
  const rows = objectives.map(
    (o) =>
      `| ${o.id} | ${KIND[o.verify]} | ${MARK[o.status]} | ${escapeCell(o.detail).slice(0, 160)} |`,
  );
  return [
    "| Tiêu chí | Kiểm bằng | Kết quả | Chi tiết |",
    "| --- | --- | --- | --- |",
    ...rows,
  ].join("\n");
}

function counted(objectives: readonly ObjectiveStatus[]): string {
  const passed = objectives.filter((o) => o.status === "passed").length;
  return `${String(passed)}/${String(objectives.length)} tiêu chí đạt`;
}

function issuesList(result: RunResult, limit = 8): string {
  const lines = result.openIssues
    .slice(0, limit)
    .map((i) => `- **${i.owner}** (${i.source}): ${escapeCell(i.message).slice(0, 300)}`);
  if (result.openIssues.length > limit)
    lines.push(
      `- ... và ${String(result.openIssues.length - limit)} lỗi khác (xem artifact của run)`,
    );
  return lines.join("\n");
}

function scores(result: RunResult): string {
  if (!result.critique) return "";
  const parts = Object.entries(result.critique.scores).map(
    ([key, value]) => `${key} ${String(value)}/5`,
  );
  return `Critic: ${result.critique.verdict === "ready" ? "sẵn sàng" : "chưa sẵn sàng"} (${parts.join(", ")}). ${result.critique.summary}`;
}

export function prBody(
  result: RunResult,
  links: { previewUrl: string | undefined; runUrl: string | undefined; issue: number | undefined },
): string {
  const lines = [
    `## ${result.title?.en ?? result.slug}${result.title ? ` / ${result.title.vi}` : ""}`,
    "",
    `Kết quả lượt: **${result.verdict}**. ${result.reason}.`,
    links.issue === undefined ? "" : `Ý tưởng: #${String(links.issue)}`,
    links.previewUrl
      ? `Chơi thử: ${links.previewUrl}`
      : "Chưa có bản chơi thử (chỉ đăng khi PASS).",
    "",
    "### Tiêu chí nghiệm thu",
    "",
    objectivesTable(result.objectives),
    "",
    scores(result),
    "",
    "### Bằng chứng",
    "",
    result.verify
      ? `Verify run \`${result.verify.runId}\`, build digest \`${result.verify.identity.buildDigest.slice(0, 16)}\`: ${String(result.verify.tests.passed)} test đạt, ${String(result.verify.tests.failed)} trượt, qua ${String(result.rounds)} vòng sửa.`
      : "Chưa verify.",
    links.runUrl ? `Ảnh, log và báo cáo đầy đủ: [artifact của run](${links.runUrl}).` : "",
    result.openIssues.length > 0 ? `\n### Lỗi còn mở\n\n${issuesList(result)}` : "",
    "",
    "Người vận hành chơi thử rồi merge PR này để nhận game; CI `check` chạy lại toàn bộ kiểm tra trên đúng commit.",
  ];
  return `${lines
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n")
    .trim()}\n`;
}

/** The single end-of-lượt comment on the idea issue, which MausBot relays to the chat. */
export function issueComment(
  result: RunResult | undefined,
  delivery: Delivery | undefined,
  runUrl: string | undefined,
): string {
  if (!result) {
    return [
      "**Lượt chạy dừng trước khi có kết quả.**",
      "",
      `Lỗi xảy ra ngoài máy trạng thái (cài đặt, credential hoặc runner). ${runUrl ? `Xem log: ${runUrl}` : ""}`.trim(),
    ].join("\n");
  }
  const title = result.title ? `${result.title.vi} (${result.title.en})` : result.slug;
  const lines = [
    `**Lượt chạy: ${result.verdict}** - ${title}`,
    "",
    result.verdict === "PASS" ? "" : `Lý do: ${result.reason}.`,
    delivery?.previewUrl ? `- Chơi thử: ${delivery.previewUrl}` : "",
    delivery?.prUrl ? `- PR: ${delivery.prUrl}` : "",
    `- ${counted(result.objectives)}, ${String(result.rounds)} vòng sửa`,
    result.critique ? `- ${scores(result)}` : "",
    ...(delivery?.problems ?? []).map((problem) => `- Lưu ý: ${problem}`),
    result.openIssues.length > 0 ? `\nLỗi còn mở:\n${issuesList(result, 5)}` : "",
    runUrl ? `\nChi tiết và bằng chứng: ${runUrl}` : "",
  ];
  return `${lines.filter((line) => line !== "").join("\n")}\n`;
}

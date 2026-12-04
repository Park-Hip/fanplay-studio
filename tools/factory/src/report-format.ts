import type { CostAggregateRow, FactoryReport, IssueMetric, PrMetric } from "./report-types.ts";

function escapeCell(text: string): string {
  return text.replaceAll(/\r?\n/g, " ").replaceAll("|", "\\|").trim();
}

function fmtNum(value: number): string {
  return String(Math.round(value * 10) / 10);
}

function fmtMinutes(mins: number): string {
  const clean = Math.round(mins * 10) / 10;
  if (clean < 60) return `${clean} phút`;
  const hours = Math.floor(clean / 60);
  const rem = Math.round((clean - hours * 60) * 10) / 10;
  return `${hours}g ${rem}p (${clean} phút)`;
}

function fmtTime(iso: string | null): string {
  return iso ? `${iso.slice(0, 16).replace("T", " ")}Z` : "—";
}

function fmtTokens(count: number): string {
  return count.toLocaleString("en-US");
}

function fmtUsd(usd: number): string {
  if (usd === 0) return "$0.00";
  return usd >= 0.01 ? `$${usd.toFixed(2)}` : `$${usd.toFixed(4)}`;
}

function formatIssueRow(issue: IssueMetric, report: FactoryReport): string {
  const kind = issue.isExtra ? "Phát sinh" : "Kế hoạch";
  const duration = issue.durationMinutes !== null ? fmtMinutes(issue.durationMinutes) : "đang mở";
  const prs = issue.prNumbers.length > 0 ? issue.prNumbers.map((n) => `#${n}`).join(", ") : "—";
  const notes: string[] = [];
  if (issue.reviewFailCount > 0) notes.push(`Reviewer trả lại ${issue.reviewFailCount} lần`);
  if (issue.diagnosisCount > 0) notes.push(`${issue.diagnosisCount} DIAGNOSIS`);
  if (report.prs.some((p) => p.issueNumber === issue.number && p.mergedBeforeVerdict)) {
    notes.push("Merge trước VERDICT");
  }
  if (issue.durationMinutes !== null && issue.closedAt !== null) {
    const startMs = Date.parse(issue.effectiveStartAt);
    const endMs = Date.parse(issue.closedAt);
    const breakMins = report.idleGaps
      .filter(
        (g) => g.isLongBreak && Date.parse(g.fromAt) >= startMs && Date.parse(g.toAt) <= endMs,
      )
      .reduce((sum, g) => sum + g.durationMinutes, 0);
    if (breakMins > 0) {
      notes.push(`Hoạt động ${fmtMinutes(Math.max(0, issue.durationMinutes - breakMins))}`);
    }
  }
  const title = escapeCell(issue.title);
  return `| #${issue.number} ${title} | ${kind} | ${issue.state} | ${issue.author} | ${fmtTime(issue.effectiveStartAt)} | ${fmtTime(issue.closedAt)} | ${duration} | ${prs} | ${notes.join("; ") || "—"} |`;
}

function formatPrRow(pr: PrMetric): string {
  const kindLabel =
    pr.kind === "issue" && pr.issueNumber !== null
      ? `Issue #${pr.issueNumber}`
      : pr.kind === "ship"
        ? "Ship → main"
        : "Sync";
  const ciParts: string[] = [];
  if (pr.ciRuns.success > 0) ciParts.push(`${pr.ciRuns.success} xanh`);
  if (pr.ciRuns.failure > 0) ciParts.push(`${pr.ciRuns.failure} đỏ`);
  if (pr.ciRuns.other > 0) ciParts.push(`${pr.ciRuns.other} khác`);
  const ciText = ciParts.length > 0 ? ciParts.join(", ") : "—";

  let verdictText = "—";
  if (pr.verdicts.length > 0) {
    const chain = pr.verdicts.map((v) => v.status).join(" → ");
    verdictText =
      pr.verdicts.length === 1 && pr.passedFirstReview === true ? "PASS (lần đầu)" : chain;
  }
  const mergedBy = pr.merged ? (pr.mergedBy ?? "unknown") : `(${pr.state})`;
  const notes: string[] = [];
  if (pr.mergedBeforeVerdict) notes.push("Merge trước VERDICT");
  if (pr.passedFirstReview === false) notes.push(`${pr.verdicts.length} lượt chấm`);
  return `| #${pr.number} | ${kindLabel} | \`${pr.baseRef}\` | ${pr.author} | ${ciText} | ${verdictText} | ${mergedBy} | ${fmtTime(pr.mergedAt)} | ${notes.join("; ") || "—"} |`;
}

function formatBotCostTable(rows: readonly CostAggregateRow[], report: FactoryReport): string[] {
  const cost = report.cost;
  if (!cost) return [];
  const lines = [
    "### Theo bot",
    "",
    "| Bot | Mô hình | Lượt làm | Input | Cache read | Output | Chi phí (USD) | Tỉ lệ |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const row of rows) {
    const models = escapeCell(row.models.join(", "));
    lines.push(
      `| ${escapeCell(row.key)} | ${models} | ${row.turns} | ${fmtTokens(row.inputTokens)} | ${fmtTokens(row.cacheReadTokens)} | ${fmtTokens(row.outputTokens)} | ${fmtUsd(row.costUsd)} | ${fmtNum(row.sharePercent)}% |`,
    );
  }
  lines.push(
    `| **Tổng** | | **${cost.totalTurns}** | **${fmtTokens(cost.inputTokens)}** | **${fmtTokens(cost.cacheReadTokens)}** | **${fmtTokens(cost.outputTokens)}** | **${fmtUsd(cost.totalCostUsd)}** | **100%** |`,
  );
  return lines;
}

function formatPhaseCostTable(rows: readonly CostAggregateRow[], report: FactoryReport): string[] {
  const cost = report.cost;
  if (!cost) return [];
  const lines = [
    "### Theo giai đoạn",
    "",
    "| Giai đoạn | Lượt làm | Input | Cache read | Output | Chi phí (USD) | Tỉ lệ |",
    "| --- | ---: | ---: | ---: | ---: | ---: | ---: |",
  ];
  for (const row of rows) {
    lines.push(
      `| ${escapeCell(row.key)} | ${row.turns} | ${fmtTokens(row.inputTokens)} | ${fmtTokens(row.cacheReadTokens)} | ${fmtTokens(row.outputTokens)} | ${fmtUsd(row.costUsd)} | ${fmtNum(row.sharePercent)}% |`,
    );
  }
  lines.push(
    `| **Tổng** | **${cost.totalTurns}** | **${fmtTokens(cost.inputTokens)}** | **${fmtTokens(cost.cacheReadTokens)}** | **${fmtTokens(cost.outputTokens)}** | **${fmtUsd(cost.totalCostUsd)}** | **100%** |`,
  );
  return lines;
}

export function formatReportMarkdown(report: FactoryReport): string {
  const s = report.summary;
  const totalTimeDetail =
    s.longBreakCount > 0
      ? `Từ ${fmtTime(s.firstEventAt)} tới ${fmtTime(s.lastEventAt)}; hoạt động ${fmtMinutes(s.activeMinutes)} (trừ ${s.longBreakCount} khoảng nghỉ ≥ 60p: ${fmtMinutes(s.longBreakMinutes)})`
      : `Từ ${fmtTime(s.firstEventAt)} tới ${fmtTime(s.lastEventAt)}`;
  const firstPassValue =
    s.firstPassApprovalRate !== null
      ? `${s.firstPassApprovalCount}/${s.reviewedPrCount} (${fmtNum(s.firstPassApprovalRate)}%)`
      : "Chưa có PR được chấm";
  const idleDetail =
    s.idleGapCount === 0
      ? "Không có khoảng đứng im > 5 phút"
      : s.longBreakCount > 0
        ? `Dài nhất ${fmtMinutes(s.longestIdleGapMinutes)}; trong ca (< 60p): ${s.inSessionIdleGapCount} lần, ${fmtMinutes(s.inSessionIdleGapMinutes)}`
        : `Dài nhất ${fmtMinutes(s.longestIdleGapMinutes)}`;
  const ciDetail = `${report.ci.successRuns} xanh, ${report.ci.failureRuns} đỏ${report.ci.otherRuns > 0 ? `, ${report.ci.otherRuns} khác` : ""} (tổng ${fmtMinutes(report.ci.totalMinutes)})`;

  const lines: string[] = [
    `# Báo cáo Factory: ${report.slug}`,
    "",
    `Repo: \`${report.repo}\``,
    "",
    "## Theo số liệu",
    "",
    "| Chỉ số | Giá trị | Chi tiết |",
    "| --- | --- | --- |",
    `| Tổng thời gian | ${fmtMinutes(s.wallClockMinutes)} | ${totalTimeDetail} |`,
    `| Số issue | ${s.totalIssues} | ${s.plannedIssues} kế hoạch, ${s.extraIssues} phát sinh (${s.closedIssues} đã đóng, ${s.openIssues} đang mở) |`,
    `| Số issue phát sinh | ${s.extraIssues} | Mở sau khi đã bắt đầu làm hoặc gắn nhãn flaky/phát sinh |`,
    `| Tỉ lệ qua Reviewer lần đầu | ${firstPassValue} | PR việc nhận \`VERDICT: PASS\` ngay lượt đầu |`,
    `| Merge trước khi có VERDICT | ${s.mergedBeforeVerdictCount} | PR việc được merge trước \`VERDICT: PASS\` |`,
    `| Lượt chẩn đoán (DIAGNOSIS) | ${s.diagnosisCount} | Comment \`DIAGNOSIS:\` trên issue/PR |`,
    `| Lượt chạy CI | ${report.ci.totalRuns} | ${ciDetail} |`,
    `| Khoảng đứng im (> 5 phút) | ${s.idleGapCount} lần (${fmtMinutes(s.idleGapTotalMinutes)}) | ${idleDetail} |`,
    "",
    "### Thời gian từng issue",
    "",
  ];

  if (report.issues.length === 0) {
    lines.push(`_Chưa có issue nào gắn nhãn \`game:${report.slug}\`._`);
  } else {
    lines.push(
      "| Issue | Loại | Trạng thái | Tác giả | Bắt đầu tính | Kết thúc | Thời gian | PR | Ghi chú |",
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      ...report.issues.map((issue) => formatIssueRow(issue, report)),
      `| **Tổng (${s.totalIssues} issue)** | ${s.plannedIssues} kế hoạch, ${s.extraIssues} phát sinh | ${s.closedIssues}/${s.totalIssues} closed | | | | **${fmtMinutes(s.issueDurationSumMinutes)}** | | |`,
    );
  }

  lines.push("", "### PR và người merge", "");
  if (report.prs.length === 0) {
    lines.push(`_Chưa có PR nào cho \`game/${report.slug}\`._`);
  } else {
    lines.push(
      "| PR | Loại | Đích | Tác giả | CI | Verdict Reviewer | Người merge | Merge lúc | Ghi chú |",
      "| --- | --- | --- | --- | --- | --- | --- | --- | --- |",
      ...report.prs.map(formatPrRow),
    );
  }

  lines.push("", "### Khoảng đứng im (> 5 phút, ngoài lúc CI đang chạy)", "");
  if (report.idleGaps.length === 0) {
    lines.push("_Không có khoảng đứng im nào quá 5 phút._");
  } else {
    lines.push(
      "| # | Từ lúc | Sự kiện trước | Tới lúc | Sự kiện sau | Thời lượng | Ghi chú |",
      "| ---: | --- | --- | --- | --- | ---: | --- |",
      ...report.idleGaps.map(
        (g, idx) =>
          `| ${idx + 1} | ${fmtTime(g.fromAt)} | ${escapeCell(g.fromEvent)} | ${fmtTime(g.toAt)} | ${escapeCell(g.toEvent)} | ${fmtMinutes(g.durationMinutes)} | ${g.isLongBreak ? "Nghỉ dài (≥ 60p)" : "Trong ca"} |`,
      ),
    );
  }

  lines.push("", "## Chi phí", "");
  if (!report.cost) {
    lines.push(
      "_Chưa có dữ liệu chi phí token. Chạy kèm `--mausbot-log <path>` để tổng hợp số lượt, token (`input`, `cache_read`, `output`) và chi phí theo từng bot & giai đoạn._",
    );
  } else {
    lines.push(
      ...formatBotCostTable(report.cost.byBot, report),
      "",
      ...formatPhaseCostTable(report.cost.byPhase, report),
    );
  }

  return lines.join("\n");
}

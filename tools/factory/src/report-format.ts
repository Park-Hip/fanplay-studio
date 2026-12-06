import type {
  CostAggregateRow,
  FactoryReport,
  IssueMetric,
  PriceSource,
  PrMetric,
} from "./report-types.ts";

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

function fmtSeconds(sec: number): string {
  const clean = Math.round(sec * 10) / 10;
  if (clean < 60) return `${clean}s`;
  return `${clean}s (${fmtNum(clean / 60)} phút)`;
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

function fmtSources(sources: readonly PriceSource[]): string {
  return sources.length > 0 ? sources.map((s) => `\`${s}\``).join(" + ") : "—";
}

function formatIssueRow(issue: IssueMetric, report: FactoryReport): string {
  const kind = issue.isExtra ? "Phát sinh" : "Kế hoạch";
  const duration = issue.durationMinutes !== null ? fmtMinutes(issue.durationMinutes) : "đang mở";
  const prs = issue.prNumbers.length > 0 ? issue.prNumbers.map((n) => `#${n}`).join(", ") : "—";
  const notes: string[] = [];
  if (issue.reviewFailCount > 0) notes.push(`Reviewer trả lại ${issue.reviewFailCount} lần`);
  if (issue.diagnosisCount > 0) notes.push(`${issue.diagnosisCount} DIAGNOSIS`);
  if (report.prs.some((p) => p.issueNumber === issue.number && p.adminBypass)) {
    notes.push("Merge trước VERDICT / bypass");
  }
  if (issue.durationMinutes !== null && issue.pausedMinutes > 0) {
    notes.push(
      `Trừ tạm dừng còn ${fmtMinutes(Math.max(0, issue.durationMinutes - issue.pausedMinutes))}`,
    );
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
  } else if (pr.passedFirstReview !== null) {
    verdictText = pr.passedFirstReview ? "APPROVED (lần đầu)" : "CHANGES_REQUESTED";
  }
  const mergedBy = pr.merged ? (pr.mergedBy ?? "unknown") : `(${pr.state})`;
  const notes: string[] = [];
  if (pr.adminBypass) notes.push("Merge trước VERDICT / bypass");
  if (pr.passedFirstReview === false && pr.verdicts.length > 0) {
    notes.push(`${pr.verdicts.length} lượt chấm`);
  }
  return `| #${pr.number} | ${kindLabel} | \`${pr.baseRef}\` | ${pr.author} | ${ciText} | ${verdictText} | ${mergedBy} | ${fmtTime(pr.mergedAt)} | ${notes.join("; ") || "—"} |`;
}

function formatBotCostTable(rows: readonly CostAggregateRow[], report: FactoryReport): string[] {
  const cost = report.cost;
  if (!cost) return [];
  const lines = [
    "### Theo bot (token là chỉ số chính)",
    "",
    "| Bot | Mô hình | Lượt làm | Chạy | Input chưa cache | Input đã cache | Output | Chi phí (USD) | Nguồn giá | Tỉ lệ USD |",
    "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |",
  ];
  for (const row of rows) {
    const models = escapeCell(row.models.join(", "));
    const runText = row.activeMinutes > 0 ? fmtMinutes(row.activeMinutes) : "—";
    lines.push(
      `| ${escapeCell(row.key)} | ${models} | ${row.turns} | ${runText} | ${fmtTokens(row.uncachedInputTokens)} | ${fmtTokens(row.cachedInputTokens)} | ${fmtTokens(row.outputTokens)} | ${fmtUsd(row.costUsd)} | ${fmtSources(row.priceSources)} | ${fmtNum(row.sharePercent)}% |`,
    );
  }
  const totalRun = cost.botActiveMinutes > 0 ? fmtMinutes(cost.botActiveMinutes) : "—";
  lines.push(
    `| **Tổng** | | **${cost.totalTurns}** | **${totalRun}** | **${fmtTokens(cost.uncachedInputTokens)}** | **${fmtTokens(cost.cachedInputTokens)}** | **${fmtTokens(cost.outputTokens)}** | **${fmtUsd(cost.totalCostUsd)}** | ${fmtSources(cost.priceSources)} | **100%** |`,
  );
  return lines;
}

function formatPhaseCostTable(rows: readonly CostAggregateRow[], report: FactoryReport): string[] {
  const cost = report.cost;
  if (!cost) return [];
  const lines = [
    "### Theo giai đoạn",
    "",
    "| Giai đoạn | Lượt làm | Input chưa cache | Input đã cache | Output | Chi phí (USD) | Nguồn giá | Tỉ lệ USD |",
    "| --- | ---: | ---: | ---: | ---: | ---: | --- | ---: |",
  ];
  for (const row of rows) {
    lines.push(
      `| ${escapeCell(row.key)} | ${row.turns} | ${fmtTokens(row.uncachedInputTokens)} | ${fmtTokens(row.cachedInputTokens)} | ${fmtTokens(row.outputTokens)} | ${fmtUsd(row.costUsd)} | ${fmtSources(row.priceSources)} | ${fmtNum(row.sharePercent)}% |`,
    );
  }
  lines.push(
    `| **Tổng** | **${cost.totalTurns}** | **${fmtTokens(cost.uncachedInputTokens)}** | **${fmtTokens(cost.cachedInputTokens)}** | **${fmtTokens(cost.outputTokens)}** | **${fmtUsd(cost.totalCostUsd)}** | ${fmtSources(cost.priceSources)} | **100%** |`,
  );
  return lines;
}

export function formatReportMarkdown(report: FactoryReport): string {
  const s = report.summary;
  const totalTimeDetail =
    s.pauseCount > 0
      ? `Từ ${fmtTime(s.firstEventAt)} tới ${fmtTime(s.lastEventAt)}; trừ ${s.pauseCount} khoảng tạm dừng chủ động (${fmtMinutes(s.pausedMinutes)}) còn ${fmtMinutes(s.activeMinutes)} (không trừ khoảng kẹt)`
      : `Từ ${fmtTime(s.firstEventAt)} tới ${fmtTime(s.lastEventAt)} (không trừ khoảng kẹt như giờ nghỉ)`;
  const botTimeValue =
    s.botActiveMinutes !== null ? fmtMinutes(s.botActiveMinutes) : "Chưa có usage.jsonl";
  const botTimeDetail =
    s.botActiveMinutes !== null
      ? "Hợp nhất các cửa sổ lượt chạy từ `usage.jsonl`"
      : "Truyền `--mausbot-log <path>` để tính thời gian bot hoạt động";
  const lat = s.handoffLatency;
  const latencyValue =
    lat.p50Seconds !== null && lat.p95Seconds !== null
      ? `p50: ${fmtSeconds(lat.p50Seconds)} · p95: ${fmtSeconds(lat.p95Seconds)}`
      : "Chưa đủ mẫu";
  const latencyDetail =
    lat.sampleCount === 0
      ? "Chưa có sự kiện CI/review hoàn tất trên PR issue"
      : lat.source === "turn-starts"
        ? `${lat.sampleCount} mẫu từ lúc CI/review xong tới đầu lượt bot kế tiếp (dài nhất ${fmtSeconds(lat.maxSeconds ?? 0)})`
        : `${lat.sampleCount} mẫu ước lượng giữa các sự kiện GitHub (thêm \`--mausbot-log\` để đo theo đầu lượt bot)`;
  const firstPassValue =
    s.firstPassApprovalRate !== null
      ? `${s.firstPassApprovalCount}/${s.reviewedPrCount} (${fmtNum(s.firstPassApprovalRate)}%)`
      : "Chưa có PR được chấm";
  const idleDetail =
    s.idleGapCount === 0
      ? "Không có khoảng đứng im > 5 phút"
      : `Dài nhất ${fmtMinutes(s.longestIdleGapMinutes)} (ngoài lúc CI/bot đang chạy hoặc tạm dừng chủ động)`;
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
    `| Tổng thời gian đồng hồ | ${fmtMinutes(s.wallClockMinutes)} | ${totalTimeDetail} |`,
    `| Thời gian bot hoạt động | ${botTimeValue} | ${botTimeDetail} |`,
    `| Độ trễ bàn giao (p50 / p95) | ${latencyValue} | ${latencyDetail} |`,
    `| Số issue | ${s.totalIssues} | ${s.plannedIssues} kế hoạch, ${s.extraIssues} phát sinh (${s.closedIssues} đã đóng, ${s.openIssues} đang mở) |`,
    `| Số issue phát sinh | ${s.extraIssues} | Mở sau khi đã bắt đầu làm hoặc gắn nhãn flaky/phát sinh |`,
    `| Tỉ lệ qua Reviewer lần đầu | ${firstPassValue} | PR việc nhận \`VERDICT: PASS\` / \`APPROVED\` ngay lượt đầu |`,
    `| Merge trước khi có VERDICT (H9) | ${s.adminBypassCount} | PR issue gộp vào \`game/${report.slug}\` thiếu verdict/approval hợp lệ trên head SHA (không tính \`sync/*\`) |`,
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

  lines.push("", "### Khoảng đứng im (> 5 phút, ngoài lúc CI/bot đang chạy)", "");
  if (report.idleGaps.length === 0) {
    lines.push("_Không có khoảng đứng im nào quá 5 phút._");
  } else {
    lines.push(
      "| # | Từ lúc | Sự kiện trước | Tới lúc | Sự kiện sau | Thời lượng |",
      "| ---: | --- | --- | --- | --- | ---: |",
      ...report.idleGaps.map(
        (g, idx) =>
          `| ${idx + 1} | ${fmtTime(g.fromAt)} | ${escapeCell(g.fromEvent)} | ${fmtTime(g.toAt)} | ${escapeCell(g.toEvent)} | ${fmtMinutes(g.durationMinutes)} |`,
      ),
    );
  }

  lines.push("", "## Chi phí", "");
  if (!report.cost) {
    lines.push(
      "_Chưa có dữ liệu chi phí token. Chạy kèm `--mausbot-log <path>` để tổng hợp số lượt, token (chưa cache / đã cache / output) và nguồn giá theo từng bot & giai đoạn._",
    );
  } else {
    const c = report.cost;
    for (const warning of c.warnings) {
      lines.push(`> **Cảnh báo:** ${warning}`, "");
    }
    const sourceBreakdown = [
      `\`reported\`: ${fmtUsd(c.reportedCostUsd)}`,
      `\`estimated\`: ${fmtUsd(c.estimatedCostUsd)}`,
      `\`fallback\`: ${fmtUsd(c.fallbackCostUsd)}`,
    ].join(" · ");
    lines.push(
      `Phân tách USD theo nguồn giá: ${sourceBreakdown} _(chỉ số chính là token; các khoản \`estimated\`/\`fallback\` chỉ để tham khảo quy đổi, không phải chi phí đã xác nhận)_.`,
      "",
      ...formatBotCostTable(c.byBot, report),
      "",
      ...formatPhaseCostTable(c.byPhase, report),
    );
  }

  return lines.join("\n");
}

import { IDEA_RUN_MARKER, type CritiqueFinding, type IdeaRunResult } from "./idea-run-types.ts";

const capitalize = (text: string): string => text.charAt(0).toUpperCase() + text.slice(1);
const noAt = (text: string): string => text.replaceAll("@", "(at)");

function ownerLabel(owner: string): string {
  return owner === "infra" ? "hạ tầng" : capitalize(owner);
}

function findingLines(findings: CritiqueFinding[], heading: string): string[] {
  if (findings.length === 0) return [];
  const bullets = findings.map(
    (finding) =>
      `- [${capitalize(finding.owner)}] ${finding.problem} (bằng chứng: ${finding.evidence})`,
  );
  return ["", heading, ...bullets];
}

function nextAction(owner: IdeaRunResult["owner"]): string {
  if (owner === "planner" || owner === "builder" || owner === "critic") {
    return "Việc tiếp: chạy lại lượt bằng nút chạy tay, hoặc sửa ý tưởng cho rõ hơn.";
  }
  return "Việc tiếp: kiểm tra log của lần chạy, sửa factory rồi chạy lại bằng nút chạy tay.";
}

export function formatIdeaComment(result: IdeaRunResult | undefined, runUrl: string): string {
  const lines: string[] = [IDEA_RUN_MARKER];
  if (!result) {
    lines.push("**Lượt dừng: lỗi hạ tầng.**");
    lines.push(
      "Lượt không ghi được kết quả, có thể do job hết giờ hoặc một bước cài đặt lỗi. Xem log của lần chạy.",
    );
  } else if (result.status === "passed") {
    lines.push("**Bản chơi thử đã sẵn sàng.**");
    if (result.playtestUrl) lines.push(`- Chơi thử: ${result.playtestUrl}`);
    if (result.prUrl) lines.push(`- PR: ${result.prUrl}`);
    if (result.title && result.slug) lines.push(`- Game: ${result.title} (\`${result.slug}\`)`);
    else if (result.title) lines.push(`- Game: ${result.title}`);
    else if (result.slug) lines.push(`- Game: \`${result.slug}\``);
    lines.push(
      `- Vòng sửa: ${result.repairRounds}, lần verify: ${result.verifyAttempts}, thời gian agent: ${(result.totalDurationMs / 60_000).toFixed(1)} phút`,
    );
    if (result.critiqueSummary) lines.push("", `Critic: ${result.critiqueSummary}`);
    lines.push(...findingLines(result.openFindings, "Góp ý còn lại:"));
  } else if (result.status === "out-of-scope") {
    lines.push("**Ý tưởng ngoài phạm vi.**");
    lines.push(`Lý do: ${result.reason ?? "không rõ"}`);
    lines.push("Hãy sửa ý tưởng cho vừa phạm vi rồi gắn lại nhãn `idea`.");
  } else {
    lines.push(`**Lượt dừng ở giai đoạn ${capitalize(result.stage)}.**`);
    lines.push(`- Lý do: ${result.reason ?? "không rõ"}`);
    lines.push(`- Vai chịu trách nhiệm: ${result.owner ? ownerLabel(result.owner) : "không rõ"}`);
    lines.push(`- Vòng sửa đã dùng: ${result.repairRounds}`);
    if (result.prUrl) lines.push(`- PR đã mở: ${result.prUrl}`);
    lines.push(...findingLines(result.openFindings, "Lỗi còn mở:"));
    lines.push(nextAction(result.owner));
  }
  lines.push(`Lần chạy: ${runUrl}`);
  return `${noAt(lines.join("\n"))}\n`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function isOneOf(values: readonly string[], value: unknown): boolean {
  return typeof value === "string" && values.includes(value);
}
function isStatus(value: unknown): value is IdeaRunResult["status"] {
  return isOneOf(["passed", "failed", "out-of-scope"], value);
}
function isStage(value: unknown): value is IdeaRunResult["stage"] {
  return isOneOf(
    ["preflight", "plan", "scaffold", "build", "verify", "critique", "deliver", "publish", "done"],
    value,
  );
}
function isFailureOwner(value: unknown): value is NonNullable<IdeaRunResult["owner"]> {
  return isOneOf(["planner", "builder", "critic", "infra"], value);
}
function numberOrZero(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}
function isFinding(value: unknown): value is CritiqueFinding {
  return (
    isRecord(value) &&
    isOneOf(["planner", "builder"], value.owner) &&
    typeof value.problem === "string" &&
    typeof value.evidence === "string"
  );
}
function isAgentCall(value: unknown): value is IdeaRunResult["agentCalls"][number] {
  return (
    isRecord(value) &&
    isOneOf(["planner", "builder", "critic"], value.role) &&
    typeof value.ok === "boolean" &&
    typeof value.durationMs === "number" &&
    Number.isFinite(value.durationMs) &&
    (value.subtype === undefined || typeof value.subtype === "string")
  );
}
function parseArray<T>(value: unknown, guard: (item: unknown) => item is T): T[] {
  return Array.isArray(value) ? value.filter(guard) : [];
}

export function parseIdeaRunResult(raw: string): IdeaRunResult | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isRecord(parsed)) return undefined;
  if (!isStatus(parsed.status) || !isStage(parsed.stage)) return undefined;
  const { issue } = parsed;
  if (typeof issue !== "number" || !Number.isInteger(issue) || issue <= 0) return undefined;
  const result: IdeaRunResult = {
    status: parsed.status,
    stage: parsed.stage,
    issue,
    repairRounds: numberOrZero(parsed.repairRounds),
    verifyAttempts: numberOrZero(parsed.verifyAttempts),
    agentCalls: parseArray(parsed.agentCalls, isAgentCall),
    openFindings: parseArray(parsed.openFindings, isFinding),
    totalDurationMs: numberOrZero(parsed.totalDurationMs),
  };
  if (typeof parsed.slug === "string") result.slug = parsed.slug;
  if (typeof parsed.title === "string") result.title = parsed.title;
  if (typeof parsed.reason === "string") result.reason = parsed.reason;
  if (isFailureOwner(parsed.owner)) result.owner = parsed.owner;
  if (typeof parsed.branch === "string") result.branch = parsed.branch;
  if (typeof parsed.base === "string") result.base = parsed.base;
  if (typeof parsed.sha === "string") result.sha = parsed.sha;
  if (typeof parsed.prUrl === "string") result.prUrl = parsed.prUrl;
  const { prNumber } = parsed;
  if (typeof prNumber === "number" && Number.isFinite(prNumber)) result.prNumber = prNumber;
  if (typeof parsed.playtestUrl === "string") result.playtestUrl = parsed.playtestUrl;
  const { critiqueSummary } = parsed;
  if (typeof critiqueSummary === "string") result.critiqueSummary = critiqueSummary;
  return result;
}

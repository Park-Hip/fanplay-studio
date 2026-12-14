import { describe, expect, it } from "vitest";
import { formatIdeaComment, parseIdeaRunResult } from "./idea-comment.ts";
import { IDEA_RUN_MARKER, type IdeaRunResult } from "./idea-run-types.ts";

const RUN_URL = "https://example.test/runs/1";

function makeResult(overrides: Partial<IdeaRunResult> = {}): IdeaRunResult {
  return {
    status: "passed",
    stage: "done",
    issue: 7,
    slug: "tap-dot",
    title: "Chạm chấm",
    repairRounds: 0,
    verifyAttempts: 0,
    agentCalls: [],
    openFindings: [],
    totalDurationMs: 0,
    ...overrides,
  };
}

function outputLines(output: string): string[] {
  return output.trimEnd().split("\n");
}

describe("formatIdeaComment", () => {
  it("formats the undefined case as an infrastructure stop", () => {
    const output = formatIdeaComment(undefined, RUN_URL);
    const lines = outputLines(output);
    expect(lines[0]).toBe(IDEA_RUN_MARKER);
    expect(lines.at(-1)).toBe(`Lần chạy: ${RUN_URL}`);
    expect(output).toContain("**Lượt dừng: lỗi hạ tầng.**");
    expect(output).toContain(
      "Lượt không ghi được kết quả, có thể do job hết giờ hoặc một bước cài đặt lỗi. Xem log của lần chạy.",
    );
    expect(output.endsWith("\n")).toBe(true);
    expect(output.endsWith("\n\n")).toBe(false);
  });

  it("formats a passed run with links, stats, critique and remaining findings", () => {
    const output = formatIdeaComment(
      makeResult({
        playtestUrl: "https://example.test/play",
        prUrl: "https://example.test/pull/7",
        repairRounds: 2,
        verifyAttempts: 3,
        totalDurationMs: 90_000,
        critiqueSummary: "Chơi được, chữ còn nhỏ.",
        openFindings: [
          { owner: "planner", problem: "Thiếu mục tiêu rõ", evidence: "brief.md:4" },
          { owner: "builder", problem: "Chữ tràn khung", evidence: "phone.png" },
        ],
      }),
      RUN_URL,
    );
    const lines = outputLines(output);
    expect(lines[0]).toBe(IDEA_RUN_MARKER);
    expect(lines.at(-1)).toBe(`Lần chạy: ${RUN_URL}`);
    expect(output).toContain("**Bản chơi thử đã sẵn sàng.**");
    expect(output).toContain("- Chơi thử: https://example.test/play");
    expect(output).toContain("- PR: https://example.test/pull/7");
    expect(output).toContain("- Game: Chạm chấm (`tap-dot`)");
    expect(output).toContain("- Vòng sửa: 2, lần verify: 3, thời gian agent: 1.5 phút");
    expect(output).toContain("\n\nCritic: Chơi được, chữ còn nhỏ.");
    expect(output).toContain("\n\nGóp ý còn lại:");
    expect(output).toContain("- [Planner] Thiếu mục tiêu rõ (bằng chứng: brief.md:4)");
    expect(output).toContain("- [Builder] Chữ tràn khung (bằng chứng: phone.png)");
  });

  it("omits missing optional fields on a passed run", () => {
    const output = formatIdeaComment(makeResult(), RUN_URL);
    expect(output).toContain("**Bản chơi thử đã sẵn sàng.**");
    expect(output).toContain("- Game: Chạm chấm (`tap-dot`)");
    expect(output).toContain("- Vòng sửa: 0, lần verify: 0, thời gian agent: 0.0 phút");
    expect(output).not.toContain("Chơi thử:");
    expect(output).not.toContain("- PR:");
    expect(output).not.toContain("Critic:");
    expect(output).not.toContain("Góp ý còn lại:");
  });

  it("formats an out-of-scope run", () => {
    const output = formatIdeaComment(
      makeResult({
        status: "out-of-scope",
        stage: "plan",
        reason: "Ý tưởng cần đăng nhập",
      }),
      RUN_URL,
    );
    const lines = outputLines(output);
    expect(lines[0]).toBe(IDEA_RUN_MARKER);
    expect(lines.at(-1)).toBe(`Lần chạy: ${RUN_URL}`);
    expect(output).toContain("**Ý tưởng ngoài phạm vi.**");
    expect(output).toContain("Lý do: Ý tưởng cần đăng nhập");
    expect(output).toContain("Hãy sửa ý tưởng cho vừa phạm vi rồi gắn lại nhãn `idea`.");
  });

  it("formats a failed run with open findings and a rerun next step", () => {
    const output = formatIdeaComment(
      makeResult({
        status: "failed",
        stage: "build",
        reason: "Game không qua verify",
        owner: "builder",
        repairRounds: 2,
        openFindings: [{ owner: "builder", problem: "Nút bấm không đáp ứng", evidence: "e2e:12" }],
      }),
      RUN_URL,
    );
    const lines = outputLines(output);
    expect(lines[0]).toBe(IDEA_RUN_MARKER);
    expect(lines.at(-1)).toBe(`Lần chạy: ${RUN_URL}`);
    expect(output).toContain("**Lượt dừng ở giai đoạn Build.**");
    expect(output).toContain("- Lý do: Game không qua verify");
    expect(output).toContain("- Vai chịu trách nhiệm: Builder");
    expect(output).toContain("- Vòng sửa đã dùng: 2");
    expect(output).toContain("\n\nLỗi còn mở:");
    expect(output).toContain("- [Builder] Nút bấm không đáp ứng (bằng chứng: e2e:12)");
    expect(output).toContain(
      "Việc tiếp: chạy lại lượt bằng nút chạy tay, hoặc sửa ý tưởng cho rõ hơn.",
    );
  });

  it("formats a failed run without owner or reason as infrastructure work", () => {
    const output = formatIdeaComment(
      makeResult({
        status: "failed",
        stage: "verify",
      }),
      RUN_URL,
    );
    expect(output).toContain("**Lượt dừng ở giai đoạn Verify.**");
    expect(output).toContain("- Lý do: không rõ");
    expect(output).toContain("- Vai chịu trách nhiệm: không rõ");
    expect(output).not.toContain("Lỗi còn mở:");
    expect(output).toContain(
      "Việc tiếp: kiểm tra log của lần chạy, sửa factory rồi chạy lại bằng nút chạy tay.",
    );
  });

  it("replaces every @ in input strings and the run URL with (at)", () => {
    const output = formatIdeaComment(
      makeResult({
        title: "Game @nhà",
        critiqueSummary: "Hỏi @creator",
        openFindings: [{ owner: "planner", problem: "Thiếu @liên hệ", evidence: "brief@1" }],
      }),
      "https://example.test/@owner/runs/1",
    );
    expect(output).not.toContain("@");
    expect(output).toContain("Game (at)nhà");
    expect(output).toContain("Critic: Hỏi (at)creator");
    expect(output).toContain("Thiếu (at)liên hệ (bằng chứng: brief(at)1)");
    expect(outputLines(output).at(-1)).toBe("Lần chạy: https://example.test/(at)owner/runs/1");
  });
});

describe("parseIdeaRunResult", () => {
  it("returns undefined for invalid JSON", () => {
    expect(parseIdeaRunResult("không phải json")).toBeUndefined();
    expect(parseIdeaRunResult("[1,2]")).toBeUndefined();
  });

  it("returns undefined for a wrong status, stage or issue", () => {
    expect(
      parseIdeaRunResult(JSON.stringify({ status: "ok", stage: "done", issue: 7 })),
    ).toBeUndefined();
    expect(
      parseIdeaRunResult(JSON.stringify({ status: "passed", stage: "ship", issue: 7 })),
    ).toBeUndefined();
    expect(parseIdeaRunResult(JSON.stringify({ status: "passed", stage: "done" }))).toBeUndefined();
    expect(
      parseIdeaRunResult(JSON.stringify({ status: "passed", stage: "done", issue: 0 })),
    ).toBeUndefined();
    expect(
      parseIdeaRunResult(JSON.stringify({ status: "passed", stage: "done", issue: 1.5 })),
    ).toBeUndefined();
  });

  it("fills missing arrays and numbers with empty arrays and zero", () => {
    const result = parseIdeaRunResult(
      JSON.stringify({ status: "passed", stage: "done", issue: 7 }),
    );
    expect(result?.status).toBe("passed");
    expect(result?.stage).toBe("done");
    expect(result?.issue).toBe(7);
    expect(result?.agentCalls).toEqual([]);
    expect(result?.openFindings).toEqual([]);
    expect(result?.repairRounds).toBe(0);
    expect(result?.verifyAttempts).toBe(0);
    expect(result?.totalDurationMs).toBe(0);
  });

  it("keeps valid fields of a complete result", () => {
    const result = parseIdeaRunResult(
      JSON.stringify({
        status: "failed",
        stage: "build",
        issue: 7,
        slug: "tap-dot",
        title: "Chạm chấm",
        reason: "Game không qua verify",
        owner: "builder",
        repairRounds: 2,
        verifyAttempts: 1,
        agentCalls: [{ role: "builder", ok: true, durationMs: 100 }],
        openFindings: [{ owner: "builder", problem: "Nút bấm không đáp ứng", evidence: "e2e:12" }],
        totalDurationMs: 90_000,
      }),
    );
    expect(result?.title).toBe("Chạm chấm");
    expect(result?.reason).toBe("Game không qua verify");
    expect(result?.owner).toBe("builder");
    expect(result?.repairRounds).toBe(2);
    expect(result?.agentCalls).toEqual([{ role: "builder", ok: true, durationMs: 100 }]);
    expect(result?.openFindings).toEqual([
      { owner: "builder", problem: "Nút bấm không đáp ứng", evidence: "e2e:12" },
    ]);
    expect(result?.totalDurationMs).toBe(90_000);
  });
});

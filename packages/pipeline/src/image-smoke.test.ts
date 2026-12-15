import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ASSET_SMOKE_PLAN } from "./asset-producer.ts";
import { main } from "./image-smoke.ts";
import { computeVisualPlanDigest, VISUAL_PLAN_RELATIVE_PATH } from "./visual-contract.ts";

const dirs: string[] = [];

function tempDir(): string {
  const dir = mkdtempSync(path.join(tmpdir(), "fanplay-smoke-cli-"));
  dirs.push(dir);
  return dir;
}

afterEach(() => {
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("image-smoke CLI without secrets", () => {
  it("reports BLOCKED, writes plan and report, and attempts no call", async () => {
    const dir = tempDir();
    const outDir = path.join(dir, "asset-smoke-out");
    const reportPath = path.join(outDir, "report.json");

    const code = await main(["--out-dir", outDir, "--report", reportPath], {});

    expect(code).toBe(1);
    expect(existsSync(path.join(outDir, VISUAL_PLAN_RELATIVE_PATH))).toBe(true);
    const plan = JSON.parse(
      readFileSync(path.join(outDir, VISUAL_PLAN_RELATIVE_PATH), "utf8"),
    ) as unknown;
    expect(plan).toEqual(ASSET_SMOKE_PLAN);

    const reportText = readFileSync(reportPath, "utf8");
    const report = JSON.parse(reportText) as {
      status: string;
      model: string;
      callsSucceeded: number;
      callsFailed: number;
      callCountsKnown: boolean;
      calls: { attempted: boolean }[];
      error: string;
      plan: { planDigest: string };
    };
    expect(report.status).toBe("blocked");
    expect(report.model).toBe("@cf/black-forest-labs/flux-2-klein-4b");
    expect(report.callsSucceeded).toBe(0);
    expect(report.callsFailed).toBe(0);
    expect(report.callCountsKnown).toBe(true);
    expect(report.calls.every((call) => !call.attempted)).toBe(true);
    expect(report.error).toContain("BLOCKED");
    expect(report.error).toContain("CLOUDFLARE_ACCOUNT_ID");
    expect(report.error).toContain("CLOUDFLARE_API_TOKEN");
    expect(report.plan.planDigest).toBe(computeVisualPlanDigest(ASSET_SMOKE_PLAN));
  });

  it("keeps a diagnostic report when the output directory fails before any provider call", async () => {
    const dir = tempDir();
    const blockerFile = path.join(dir, "blocked-file");
    writeFileSync(blockerFile, "this is a file, not a directory");
    const outDir = path.join(blockerFile, "out");
    const reportPath = path.join(dir, "diagnostic-report.json");

    const code = await main(["--out-dir", outDir, "--report", reportPath], {
      CLOUDFLARE_ACCOUNT_ID: "account-must-not-leak",
      CLOUDFLARE_API_TOKEN: "token-must-not-leak",
    });

    expect(code).toBe(1);
    const reportText = readFileSync(reportPath, "utf8");
    const report = JSON.parse(reportText) as {
      status: string;
      callsSucceeded: number | null;
      callsFailed: number | null;
      callCountsKnown: boolean;
      calls: { attempted: boolean }[];
      error: string;
    };
    expect(report.status).toBe("failed");
    expect(report.callsSucceeded).toBeNull();
    expect(report.callsFailed).toBeNull();
    expect(report.callCountsKnown).toBe(false);
    expect(report.calls).toEqual([]);
    expect(report.error).toContain("unexpected failure");
    expect(reportText).not.toContain("account-must-not-leak");
    expect(reportText).not.toContain("token-must-not-leak");
  });

  it("names only the missing variable when one secret is absent", async () => {
    const dir = tempDir();
    const outDir = path.join(dir, "out");
    const code = await main(["--out-dir", outDir], {
      CLOUDFLARE_ACCOUNT_ID: "present-but-not-printed",
    });
    expect(code).toBe(1);
    const reportText = readFileSync(path.join(outDir, "report.json"), "utf8");
    expect(reportText).toContain("CLOUDFLARE_API_TOKEN");
    expect(reportText).not.toContain("present-but-not-printed");
  });
});

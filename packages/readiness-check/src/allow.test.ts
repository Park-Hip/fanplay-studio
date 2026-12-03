import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { applyAllowList, loadAllowList } from "./allow.ts";
import type { Finding } from "./check.ts";

const warning: Finding = {
  rule: "no-page-visibility",
  severity: "warning",
  message: "uses visibilitychange",
  file: "assets/phaser-AbC123.js",
};

describe("applyAllowList", () => {
  it("acknowledges a matching warning with its reason, using * within one segment", () => {
    const [result] = applyAllowList(
      [warning],
      [{ rule: "no-page-visibility", file: "assets/phaser-*.js", reason: "engine only, bridged" }],
    );
    expect(result?.acknowledged).toBe("engine only, bridged");
  });

  it("does not let * cross directories", () => {
    const result = applyAllowList(
      [{ ...warning, file: "assets/vendor/phaser-AbC123.js" }],
      [{ rule: "no-page-visibility", file: "assets/*.js", reason: "engine only, bridged" }],
    );
    expect(result[0]?.acknowledged).toBeUndefined();
    expect(result.map((f) => f.rule)).toContain("stale-allow-entry");
  });

  it("never waives an error", () => {
    const [result] = applyAllowList(
      [{ rule: "sdk-script", severity: "error", message: "missing SDK" }],
      [{ rule: "sdk-script", reason: "trying to skip a MUST rule" }],
    );
    expect(result?.acknowledged).toBeUndefined();
    expect(result?.message).toContain("cannot be acknowledged");
  });

  it("reports entries that match nothing", () => {
    const result = applyAllowList([], [{ rule: "no-eval", reason: "old engine exception" }]);
    expect(result).toEqual([
      expect.objectContaining({ rule: "stale-allow-entry", severity: "warning" }),
    ]);
  });
});

describe("loadAllowList", () => {
  const dir = mkdtemp(path.join(tmpdir(), "allow-"));
  afterAll(async () => {
    await rm(await dir, { recursive: true, force: true });
  });

  const write = async (content: unknown) => {
    const file = path.join(await dir, `${String(Math.random())}.json`);
    await writeFile(file, JSON.stringify(content));
    return file;
  };

  it("loads valid entries", async () => {
    const entries = [{ rule: "no-eval", file: "a.js", reason: "vendored parser, unused path" }];
    expect(await loadAllowList(await write({ acknowledged: entries }))).toEqual(entries);
  });

  it("rejects entries without a real reason", async () => {
    await expect(
      loadAllowList(await write({ acknowledged: [{ rule: "no-eval", reason: "ok" }] })),
    ).rejects.toThrow(/reason/);
  });
});

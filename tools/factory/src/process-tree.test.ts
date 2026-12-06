import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { findPidsByEnv, SIGTERM_GRACE_MS, VERIFY_RUN_ID_ENV } from "./process-tree.ts";

const dirs: string[] = [];

afterEach(async () => {
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function fakeProcEntry(
  procDir: string,
  pid: number,
  envEntries: readonly string[],
  statState = "S",
  comm = "node",
): Promise<void> {
  const entryDir = path.join(procDir, String(pid));
  await mkdir(entryDir, { recursive: true });
  const raw = envEntries.length > 0 ? `${envEntries.join("\0")}\0` : "";
  await writeFile(path.join(entryDir, "environ"), raw, "utf8");
  await writeFile(path.join(entryDir, "stat"), `${pid} (${comm}) ${statState} 1 1 1\n`, "utf8");
}

describe("process-tree", () => {
  it("uses a 5s SIGTERM grace period and stamps FANPLAY_VERIFY_RUN_ID", () => {
    expect(SIGTERM_GRACE_MS).toBe(5_000);
    expect(VERIFY_RUN_ID_ENV).toBe("FANPLAY_VERIFY_RUN_ID");
  });

  it("sweeps NUL-delimited /proc/<pid>/environ entries while skipping self, exclusions and zombies", async () => {
    const procDir = await mkdtemp(path.join(tmpdir(), "factory-proc-"));
    dirs.push(procDir);
    await mkdir(path.join(procDir, "self"), { recursive: true });

    await fakeProcEntry(procDir, 101, ["PATH=/usr/bin", "FANPLAY_VERIFY_RUN_ID=run-123"]);
    await fakeProcEntry(
      procDir,
      205,
      ["HOME=/home/factory", "FANPLAY_VERIFY_RUN_ID=run-123", "PORT=4173"],
      "S",
      "vite (preview)",
    );
    // Prefix mismatch must not match.
    await fakeProcEntry(procDir, 206, ["FANPLAY_VERIFY_RUN_ID=run-123-other"]);
    // Zombie must be ignored even with matching environ.
    await fakeProcEntry(procDir, 207, ["FANPLAY_VERIFY_RUN_ID=run-123"], "Z", "vite (defunct)");
    // Caller PID and explicit excludePids must never be returned.
    await fakeProcEntry(procDir, process.pid, ["FANPLAY_VERIFY_RUN_ID=run-123"]);
    await fakeProcEntry(procDir, 300, ["FANPLAY_VERIFY_RUN_ID=run-123"]);

    const pids = await findPidsByEnv(VERIFY_RUN_ID_ENV, "run-123", {
      procDir,
      excludePids: [300],
    });
    expect(pids).toEqual([101, 205]);
  });

  it("returns empty array when /proc does not exist", async () => {
    const missing = path.join(tmpdir(), "non-existent-proc-dir-fanplay");
    expect(await findPidsByEnv(VERIFY_RUN_ID_ENV, "run-123", { procDir: missing })).toEqual([]);
  });
});

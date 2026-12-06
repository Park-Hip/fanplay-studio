import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, it } from "vitest";
import { processExists } from "./process-tree.ts";
import { readVerifyStatus, startVerifySession, stopVerify } from "./verify-session.ts";
import { assertVerifiedBuild } from "./verified-build.ts";
import { hashDirectory, hashSources } from "./hash.ts";

const sessions: ReturnType<typeof startVerifySession>[] = [];
const dirs: string[] = [];
afterEach(async () => {
  for (const session of sessions.splice(0)) {
    if (session.status.state === "running") session.finish("BLOCKED", "Test finished");
  }
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function fixture() {
  const dir = await mkdtemp(path.join(tmpdir(), "factory-verify-session-"));
  dirs.push(dir);
  return dir;
}

it("blocks duplicate verifies while preserving the active run's status and full log", async () => {
  const dir = await fixture();
  const session = startVerifySession(dir, "test", 10_000);
  sessions.push(session);
  session.step("e2e");
  session.output("first line\nsecond line\n");
  expect(() => startVerifySession(dir, "test", 10_000)).toThrow(/already locked/);
  await expect(assertVerifiedBuild(dir, "test")).rejects.toThrow(/active or incomplete/);
  expect(readVerifyStatus(dir)).toMatchObject({
    id: session.status.id,
    state: "running",
    step: "e2e",
    lastOutput: "second line",
  });
  expect(await readFile(session.status.log, "utf8")).toContain("first line\nsecond line\n");
  session.finish("PASS", null);
  const next = startVerifySession(dir, "test", 10_000);
  sessions.push(next);
  expect(next.status.id).not.toBe(session.status.id);
});

it("requests cancellation of only the recorded run and waits for its cleanup", async () => {
  const dir = await fixture();
  const otherDir = await fixture();
  const session = startVerifySession(dir, "test", 10_000);
  const other = startVerifySession(otherDir, "other", 10_000);
  sessions.push(session, other);
  session.signal.addEventListener(
    "abort",
    () => {
      session.finish("BLOCKED", "Cancelled after cleanup");
    },
    { once: true },
  );
  const result = await stopVerify(dir);
  expect(result).toMatchObject({ state: "BLOCKED", reason: "Cancelled after cleanup" });
  expect(other.signal.aborted).toBe(false);
  expect(readVerifyStatus(otherDir)?.state).toBe("running");
});

it("aborts on its deadline and retains a non-PASS status", async () => {
  const dir = await fixture();
  const session = startVerifySession(dir, "test", 30);
  sessions.push(session);
  await new Promise<void>((resolve) => {
    session.signal.addEventListener(
      "abort",
      () => {
        resolve();
      },
      { once: true },
    );
  });
  session.finish("BLOCKED", String(session.signal.reason));
  expect(readVerifyStatus(dir)?.reason).toContain("deadline");
});

it("does not describe an abandoned verify as still running", async () => {
  const dir = await fixture();
  const session = startVerifySession(dir, "test", 10_000);
  sessions.push(session);
  await writeFile(
    path.join(dir, ".factory/verify-status.json"),
    JSON.stringify({ ...session.status, pid: 2_147_483_647 }),
  );
  expect(readVerifyStatus(dir)?.state).toBe("BLOCKED");
  expect(readVerifyStatus(dir)?.reason).toContain("owner exited");
});

it("does not revive an older PASS after an incomplete verify releases its lock", async () => {
  const dir = await fixture();
  const session = startVerifySession(dir, "test", 10_000);
  sessions.push(session);
  await writeFile(
    path.join(dir, ".factory/verify-report.json"),
    JSON.stringify({
      verdict: "PASS",
      game: "test",
      reason: null,
      sourceHash: await hashSources(dir),
      distHash: await hashDirectory(path.join(dir, "dist")),
    }),
  );
  session.finish("BLOCKED", "Owner exited during preflight");
  await expect(assertVerifiedBuild(dir, "test")).rejects.toThrow(/incomplete|BLOCKED/);
});

it("terminates an orphaned workerPid and releases the lock when the owner is already dead", async () => {
  const dir = await fixture();
  const session = startVerifySession(dir, "test", 10_000);
  sessions.push(session);
  const orphan = spawn(process.execPath, ["-e", "setInterval(() => {}, 1000)"], {
    detached: process.platform !== "win32",
    stdio: "ignore",
    windowsHide: true,
    env: { ...process.env, FANPLAY_VERIFY_RUN_ID: session.status.id },
  });
  orphan.unref();
  if (!orphan.pid) throw new Error("Failed to spawn orphan worker");

  try {
    session.worker(orphan.pid);
    expect(processExists(orphan.pid)).toBe(true);
    const deadOwnerPid = 2_147_483_647;
    await writeFile(
      path.join(dir, ".factory/verify.lock"),
      JSON.stringify({ id: session.status.id, pid: deadOwnerPid }),
    );
    await writeFile(
      path.join(dir, ".factory/verify-status.json"),
      JSON.stringify({ ...session.status, pid: deadOwnerPid, workerPid: orphan.pid }),
    );

    const stopped = await stopVerify(dir);
    expect(stopped?.state).toBe("BLOCKED");
    expect(stopped?.workerPid).toBeNull();
    expect(existsSync(path.join(dir, ".factory/verify.lock"))).toBe(false);
    await expect.poll(() => processExists(orphan.pid ?? 0), { timeout: 3000 }).toBe(false);
    // Mark in-memory session as settled so afterEach does not unlink an already-removed lock.
    session.status.state = "BLOCKED";
  } finally {
    if (orphan.pid && processExists(orphan.pid)) {
      try {
        orphan.kill("SIGKILL");
      } catch {
        // Already exited.
      }
    }
  }
}, 15_000);

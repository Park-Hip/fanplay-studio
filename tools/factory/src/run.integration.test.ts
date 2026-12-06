import { execFile, spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, expect, it } from "vitest";
import { runStep } from "./run.ts";

const exec = promisify(execFile);
const dirs: string[] = [];
const workers: number[] = [];

afterEach(async () => {
  for (const pid of workers.splice(0)) {
    if (process.platform === "win32") {
      await exec("taskkill", ["/PID", String(pid), "/T", "/F"]).catch(() => undefined);
    } else {
      try {
        process.kill(pid, "SIGKILL");
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
      }
    }
  }
  await Promise.all(dirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

async function previewFixture(options: { detached?: boolean } = {}) {
  const dir = await mkdtemp(path.join(tmpdir(), "factory-run-tree-"));
  dirs.push(dir);
  const script = path.join(dir, "preview.cjs");
  const ready = path.join(dir, "ready.json");
  await mkdir(dir, { recursive: true });
  await writeFile(
    script,
    `const { spawn } = require('node:child_process');
const { createServer } = require('node:http');
const { writeFileSync } = require('node:fs');
if (process.argv[2] === 'worker') {
  const detached = process.argv[4] === 'detached';
  const child = spawn(
    process.execPath,
    [__filename, 'server', process.argv[3], String(process.pid)],
    detached
      ? { detached: true, stdio: 'ignore', windowsHide: true }
      : { stdio: 'inherit', windowsHide: true },
  );
  if (detached) child.unref();
  setInterval(() => {}, 1000);
} else {
  const server = createServer((_, response) => response.end('preview'));
  server.listen(0, '127.0.0.1', () => {
    writeFileSync(
      process.argv[3],
      JSON.stringify({
        port: server.address().port,
        worker: Number(process.argv[4]),
        server: process.pid,
        runId: process.env.FANPLAY_VERIFY_RUN_ID ?? null,
      }),
    );
    if (process.stdout.writable) console.log('preview ready');
  });
}
`,
  );
  const mode = options.detached ? "detached" : "attached";
  return { dir, ready, command: `"${process.execPath}" "${script}" worker "${ready}" ${mode}` };
}

async function waitForPreview(ready: string) {
  let preview: { port: number; worker: number; server: number; runId: string | null } | undefined;
  await expect
    .poll(
      async () => {
        try {
          preview = JSON.parse(await readFile(ready, "utf8")) as typeof preview;
          return preview !== undefined;
        } catch {
          return false;
        }
      },
      { timeout: 5000 },
    )
    .toBe(true);
  if (!preview) throw new Error("Preview did not start");
  workers.push(preview.worker, preview.server);
  expect(await (await fetch(`http://127.0.0.1:${preview.port}`)).text()).toBe("preview");
  return preview;
}

async function expectStopped(port: number) {
  await expect
    .poll(
      async () => {
        try {
          await fetch(`http://127.0.0.1:${port}`, { signal: AbortSignal.timeout(200) });
          return true;
        } catch {
          return false;
        }
      },
      { timeout: 8000 },
    )
    .toBe(false);
}

it("cancels a command and its preview server without leaving the server listening", async () => {
  const fixture = await previewFixture();
  const controller = new AbortController();
  const running = runStep("e2e", fixture.command, fixture.dir, {
    quiet: true,
    signal: controller.signal,
  });
  const preview = await waitForPreview(fixture.ready);
  expect(preview.runId).toMatch(/^[0-9a-f-]{36}$/i);
  controller.abort();
  await expectStopped(preview.port);
  expect((await running).exitCode).not.toBe(0);
}, 15_000);

it("cleans up a detached child listener in its own PGID without affecting other runs", async () => {
  const detachedFixture = await previewFixture({ detached: true });
  const unrelatedFixture = await previewFixture({ detached: true });
  const detachedController = new AbortController();
  const unrelatedController = new AbortController();
  const detachedRun = runStep("e2e", detachedFixture.command, detachedFixture.dir, {
    quiet: true,
    env: { FANPLAY_VERIFY_RUN_ID: "run-detached-target" },
    signal: detachedController.signal,
  });
  const unrelatedRun = runStep("other", unrelatedFixture.command, unrelatedFixture.dir, {
    quiet: true,
    env: { FANPLAY_VERIFY_RUN_ID: "run-detached-unrelated" },
    signal: unrelatedController.signal,
  });
  try {
    const targetPreview = await waitForPreview(detachedFixture.ready);
    const otherPreview = await waitForPreview(unrelatedFixture.ready);
    expect(targetPreview.runId).toBe("run-detached-target");
    expect(otherPreview.runId).toBe("run-detached-unrelated");

    detachedController.abort();
    await expectStopped(targetPreview.port);
    expect((await detachedRun).exitCode).not.toBe(0);
    expect(await (await fetch(`http://127.0.0.1:${otherPreview.port}`)).text()).toBe("preview");
  } finally {
    unrelatedController.abort();
    await unrelatedRun;
  }
}, 20_000);

it("reaps the preview after its owner is forcibly killed and leaves an unrelated run alive", async () => {
  const orphan = await previewFixture();
  const unrelated = await previewFixture();
  const controller = new AbortController();
  const otherRun = runStep("other", unrelated.command, unrelated.dir, {
    quiet: true,
    signal: controller.signal,
  });
  const otherPreview = await waitForPreview(unrelated.ready);
  const ownerFile = path.join(orphan.dir, "owner.mts");
  await writeFile(
    ownerFile,
    `import { runStep } from ${JSON.stringify(new URL("./run.ts", import.meta.url).href)};\nawait runStep('e2e', ${JSON.stringify(orphan.command)}, ${JSON.stringify(orphan.dir)}, { quiet: true });\n`,
  );
  const owner = spawn(
    process.execPath,
    ["--experimental-strip-types", "--disable-warning=ExperimentalWarning", ownerFile],
    {
      stdio: "ignore",
    },
  );
  if (!owner.pid) throw new Error("Owner did not start");
  workers.push(owner.pid);
  try {
    const preview = await waitForPreview(orphan.ready);
    owner.kill("SIGKILL");
    await expectStopped(preview.port);
    expect(await (await fetch(`http://127.0.0.1:${otherPreview.port}`)).text()).toBe("preview");
  } finally {
    controller.abort();
    await otherRun;
  }
}, 20_000);

it("bounds a stalled command and returns a timeout instead of hanging", async () => {
  const result = await runStep(
    "stalled",
    `"${process.execPath}" -e "setInterval(() => {}, 1000)"`,
    process.cwd(),
    { quiet: true, timeoutMs: 200 },
  );
  expect(result.exitCode).toBe(124);
  expect(result.termination).toBe("timeout");
}, 10_000);

it("does not start a command when cancellation was already requested", async () => {
  const result = await runStep("cancelled", "this-command-must-not-run", process.cwd(), {
    signal: AbortSignal.abort(),
  });
  expect(result).toMatchObject({ exitCode: 130, termination: "cancelled", durationMs: 0 });
});

it("retains failure output and never turns a failing command into PASS", async () => {
  const output: string[] = [];
  const result = await runStep(
    "failed",
    `"${process.execPath}" -e "console.error('failure evidence');process.exit(7)"`,
    process.cwd(),
    {
      quiet: true,
      onOutput(text) {
        output.push(text);
      },
    },
  );
  expect(result.exitCode).toBe(7);
  expect(result.outputTail).toContain("failure evidence");
  expect(output.join("")).toContain("failure evidence");
});

import { spawn } from "node:child_process";
import { processExists, stopProcessTree, VERIFY_RUN_ID_ENV } from "./process-tree.ts";

const [command, cwd, timeout] = process.argv.slice(2);
if (!command || !cwd || !process.send) throw new Error("A step worker requires an IPC parent");

function send(message: object): void {
  if (process.connected) process.send?.(message, () => undefined);
}

const child = spawn(command, {
  cwd,
  shell: true,
  detached: process.platform !== "win32",
  windowsHide: true,
  stdio: ["ignore", "pipe", "pipe"],
});
let termination: "cancelled" | "timeout" | undefined;
let stopping: Promise<void> | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let finished = false;
const runId = process.env[VERIFY_RUN_ID_ENV];
const ownerPid = process.ppid;
const ownerCheck = setInterval(() => {
  if (!processExists(ownerPid)) stop("cancelled");
}, 250);

function stop(reason: "cancelled" | "timeout"): void {
  if (finished || stopping) return;
  termination = reason;
  stopping = stopProcessTree(child.pid ?? 0, { runId });
  void stopping.catch((error: unknown) => {
    send({ type: "output", text: `Process cleanup failed: ${String(error)}\n` });
    process.exitCode = 1;
  });
}

process.on("disconnect", () => {
  stop("cancelled");
});
process.on("message", (message: unknown) => {
  if (message === "cancel") stop("cancelled");
});
process.on("SIGINT", () => {
  stop("cancelled");
});
process.on("SIGTERM", () => {
  stop("cancelled");
});
child.stdout.on("data", (chunk: Buffer) => {
  send({ type: "output", text: chunk.toString() });
});
child.stderr.on("data", (chunk: Buffer) => {
  send({ type: "output", text: chunk.toString() });
});
child.on("error", (error) => {
  send({ type: "output", text: `${error.message}\n` });
});
child.on("exit", () => {
  if (!stopping && process.platform !== "win32") {
    stopping = stopProcessTree(child.pid ?? 0, { runId });
  }
});
child.on("close", (code) => {
  void finish(code);
});

async function finish(code: number | null): Promise<void> {
  finished = true;
  clearTimeout(timer);
  clearInterval(ownerCheck);
  await stopping;
  send({
    type: "result",
    exitCode: termination === "timeout" ? 124 : termination === "cancelled" ? 130 : (code ?? 1),
    ...(termination ? { termination } : {}),
  });
  if (process.connected) process.disconnect();
}

if (Number(timeout) > 0)
  timer = setTimeout(() => {
    stop("timeout");
  }, Number(timeout));
if (!process.connected) stop("cancelled");

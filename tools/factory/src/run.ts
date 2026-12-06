import { fork } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createServer } from "node:net";
import { VERIFY_RUN_ID_ENV } from "./process-tree.ts";

export interface StepResult {
  name: string;
  command: string;
  exitCode: number;
  durationMs: number;
  /** Last lines of combined output, kept as evidence. */
  outputTail: string;
  termination?: "cancelled" | "timeout";
}

export interface RunOptions {
  quiet?: boolean;
  env?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  onOutput?: (text: string) => void;
  onStart?: (pid: number) => void;
}

const TAIL_LINES = 40;

/** Runs a shell command, streams its output, and keeps the tail as evidence. */
export function runStep(
  name: string,
  command: string,
  cwd: string,
  options: RunOptions = {},
): Promise<StepResult> {
  const started = Date.now();
  if (options.signal?.aborted) {
    return Promise.resolve({
      name,
      command,
      exitCode: 130,
      durationMs: 0,
      outputTail: "",
      termination: "cancelled",
    });
  }
  return new Promise((resolve) => {
    const explicitRunId = options.env?.[VERIFY_RUN_ID_ENV]?.trim();
    const runId = explicitRunId && explicitRunId.length > 0 ? explicitRunId : randomUUID();
    // Plain text: bots and reports read this output, and escape codes are noise to both.
    const env: NodeJS.ProcessEnv = {
      ...process.env,
      NO_COLOR: "1",
      ...options.env,
      [VERIFY_RUN_ID_ENV]: runId,
    };
    delete env.FORCE_COLOR;
    const child = fork(
      new URL("./step-worker.ts", import.meta.url),
      [command, cwd, String(options.timeoutMs ?? 0)],
      {
        env,
        execArgv: ["--experimental-strip-types", "--disable-warning=ExperimentalWarning"],
        windowsHide: true,
        detached: true,
        stdio: ["ignore", "pipe", "pipe", "ipc"],
      },
    );
    if (child.pid) options.onStart?.(child.pid);
    let output = "";
    let result: { exitCode: number; termination?: "cancelled" | "timeout" } | undefined;
    const collect = (chunk: string | Buffer) => {
      const text = chunk.toString();
      output = `${output}${text}`
        .split(/\r?\n/)
        .slice(-TAIL_LINES - 1)
        .join("\n");
      options.onOutput?.(text);
      if (!options.quiet) process.stdout.write(text);
    };
    const cancel = () => {
      if (child.connected) child.send("cancel", () => undefined);
    };
    options.signal?.addEventListener("abort", cancel, { once: true });
    if (options.signal?.aborted) cancel();
    child.stdout?.on("data", collect);
    child.stderr?.on("data", collect);
    child.on(
      "message",
      (message: {
        type: string;
        text?: string;
        exitCode?: number;
        termination?: "cancelled" | "timeout";
      }) => {
        if (message.type === "output" && typeof message.text === "string") collect(message.text);
        if (message.type === "result" && typeof message.exitCode === "number") {
          result = {
            exitCode: message.exitCode,
            ...(message.termination ? { termination: message.termination } : {}),
          };
        }
      },
    );
    child.on("error", (error) => {
      collect(`\n${error.message}`);
    });
    child.on("close", (code) => {
      options.signal?.removeEventListener("abort", cancel);
      resolve({
        name,
        command,
        exitCode: result?.exitCode ?? (code === 0 ? 1 : (code ?? 1)),
        durationMs: Date.now() - started,
        outputTail: output.trimEnd().split(/\r?\n/).slice(-TAIL_LINES).join("\n"),
        ...(result?.termination ? { termination: result.termination } : {}),
      });
    });
  });
}

/** A TCP port that is free on 127.0.0.1 right now. */
export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === "object") resolve(address.port);
        else reject(new Error("Could not allocate a port"));
      });
    });
  });
}

/** Returns trimmed stdout, or `undefined` if the command fails. */
export async function capture(command: string, cwd: string): Promise<string | undefined> {
  const result = await runStep("capture", command, cwd, { quiet: true });
  return result.exitCode === 0 ? result.outputTail.trim() : undefined;
}

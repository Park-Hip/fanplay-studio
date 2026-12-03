import { spawn } from "node:child_process";
import { createServer } from "node:net";

export interface StepResult {
  name: string;
  command: string;
  exitCode: number;
  durationMs: number;
  /** Last lines of combined output, kept as evidence. */
  outputTail: string;
}

const TAIL_LINES = 40;

/** Runs a shell command, streams its output, and keeps the tail as evidence. */
export function runStep(
  name: string,
  command: string,
  cwd: string,
  options: { quiet?: boolean; env?: Record<string, string> } = {},
): Promise<StepResult> {
  const started = Date.now();
  return new Promise((resolve) => {
    // Plain text: bots and reports read this output, and escape codes are noise to both.
    const env = { ...process.env, FORCE_COLOR: "0", NO_COLOR: "1", ...options.env };
    const child = spawn(command, { cwd, shell: true, env });
    let output = "";
    const collect = (chunk: Buffer) => {
      const text = chunk.toString();
      output += text;
      if (!options.quiet) process.stdout.write(text);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.on("error", (error) => {
      output += `\n${error.message}`;
    });
    child.on("close", (code) => {
      resolve({
        name,
        command,
        exitCode: code ?? 1,
        durationMs: Date.now() - started,
        outputTail: output.trimEnd().split(/\r?\n/).slice(-TAIL_LINES).join("\n"),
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

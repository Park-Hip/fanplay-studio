import { spawn } from "node:child_process";

interface ExecOptions {
  cwd: string;
  env?: NodeJS.ProcessEnv | undefined;
  /** Written to stdin, then stdin is closed. */
  input?: string | undefined;
  timeoutMs?: number | undefined;
  /**
   * Run through the shell. Defaults to true on Windows, where `pnpm` is a `.cmd` shim; pass
   * `false` for real executables, so arguments with spaces stay intact.
   */
  shell?: boolean | undefined;
}

export interface ExecResult {
  code: number;
  stdout: string;
  stderr: string;
  timedOut: boolean;
  durationMs: number;
}

/** Kills the whole process tree: pnpm and Playwright spawn grandchildren that outlive a plain kill. */
function killTree(pid: number): void {
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(pid), "/t", "/f"], { stdio: "ignore" });
    return;
  }
  try {
    process.kill(-pid, "SIGKILL");
  } catch {
    // Already gone.
  }
}

/** Quotes one argument for `cmd.exe` / `sh` when it holds anything but plain word characters. */
export function quoteArg(arg: string): string {
  if (/^[\w@%+=:,./\\-]+$/.test(arg)) return arg;
  if (/["%!^&|<>\r\n]/.test(arg))
    throw new Error(`Refusing to pass ${JSON.stringify(arg)} through the shell`);
  return `"${arg}"`;
}

/**
 * Runs a command and collects its output. On Windows the command goes through the shell so
 * `pnpm` and `opencode` resolve to their `.cmd` shims; arguments are passed verbatim, so callers
 * never pass user text as an argument: free text goes through `input` instead.
 */
export function exec(
  command: string,
  args: readonly string[],
  options: ExecOptions,
): Promise<ExecResult> {
  const started = Date.now();
  return new Promise((resolve) => {
    const shell = options.shell ?? process.platform === "win32";
    // With a shell, pass one quoted command line: Node deprecates unescaped argument arrays.
    const child = spawn(
      shell ? [command, ...args].map(quoteArg).join(" ") : command,
      shell ? [] : [...args],
      {
        cwd: options.cwd,
        env: options.env ?? process.env,
        shell,
        detached: process.platform !== "win32",
        stdio: ["pipe", "pipe", "pipe"],
        windowsHide: true,
      },
    );
    let stdout = "";
    let stderr = "";
    let timedOut = false;
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });
    const timer =
      options.timeoutMs === undefined
        ? undefined
        : setTimeout(() => {
            timedOut = true;
            if (child.pid !== undefined) killTree(child.pid);
          }, options.timeoutMs);
    child.on("error", (error) => {
      stderr += `${error.message}\n`;
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      resolve({
        code: code ?? (timedOut ? 124 : 1),
        stdout,
        stderr,
        timedOut,
        durationMs: Date.now() - started,
      });
    });
    child.stdin.on("error", () => undefined);
    child.stdin.end(options.input ?? "");
  });
}

/** `pnpm` on every platform (the Windows shim is found through the shell). */
export const PNPM = "pnpm";

/** The last `lines` lines of a command's combined output, for reports and agent feedback. */
export function tail(result: Pick<ExecResult, "stdout" | "stderr">, lines = 60): string {
  const text = `${result.stdout}\n${result.stderr}`.trim();
  return text.split(/\r?\n/).slice(-lines).join("\n");
}

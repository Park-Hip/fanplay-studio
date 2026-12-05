import { execFile } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { promisify } from "node:util";

const exec = promisify(execFile);

export function processExists(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === "EPERM";
  }
}

export async function stopProcessTree(pid: number): Promise<void> {
  if (process.platform === "win32") {
    try {
      await exec("taskkill", ["/PID", String(pid), "/T", "/F"], { windowsHide: true });
    } catch (error) {
      if (processExists(pid)) throw error;
    }
    return;
  }
  const signal = (value: NodeJS.Signals | 0): boolean => {
    try {
      process.kill(-pid, value);
      return true;
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ESRCH") throw error;
      return false;
    }
  };
  if (!signal("SIGTERM")) return;
  const deadline = Date.now() + 1500;
  while (Date.now() < deadline) {
    await delay(50);
    if (!signal(0)) return;
  }
  signal("SIGKILL");
}

import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ROOT } from "./workspace.ts";

const exec = promisify(execFile);

export async function git(...args: string[]): Promise<string> {
  return (await exec("git", args, { cwd: ROOT })).stdout.trim();
}

export async function gh(...args: string[]): Promise<string> {
  const { stdout } = await exec("gh", args, {
    cwd: ROOT,
    env: { ...process.env, GH_PROMPT_DISABLED: "1" },
    maxBuffer: 32 * 1024 * 1024,
  });
  return stdout.trim();
}

export async function api<T>(endpoint: string, ...args: string[]): Promise<T> {
  return JSON.parse(await gh("api", endpoint, ...args)) as T;
}

export async function apiPages<T>(endpoint: string): Promise<T[]> {
  const separator = endpoint.includes("?") ? "&" : "?";
  const pages = await api<T[][]>(`${endpoint}${separator}per_page=100`, "--paginate", "--slurp");
  return pages.flat();
}

export async function repoName(): Promise<string> {
  return gh("repo", "view", "--json", "nameWithOwner", "--jq", ".nameWithOwner");
}

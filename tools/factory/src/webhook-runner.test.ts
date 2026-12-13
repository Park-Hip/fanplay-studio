import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseCliArgs } from "./cli-args.ts";
import { CAPS } from "./pipeline-contract.ts";
import {
  createWebhookJobRunner,
  jobArgv,
  jobTimeoutMs,
  spawnCommand,
  type SpawnCommandFn,
} from "./webhook-runner.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const dirs: string[] = [];

afterEach(async () => {
  for (const dir of dirs.splice(0)) {
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  }
});

async function checkoutWithLockfile(content: string): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), "fanplay-webhook-runner-"));
  dirs.push(dir);
  await writeFile(path.join(dir, "pnpm-lock.yaml"), content, "utf8");
  return dir;
}

interface Call {
  argv: string[];
  timeoutMs: number;
}

function recordingSpawn(failInstall = false): { calls: Call[]; spawn: SpawnCommandFn } {
  const calls: Call[] = [];
  const spawn: SpawnCommandFn = (argv, options) => {
    calls.push({ argv: [...argv], timeoutMs: options.timeoutMs });
    const isInstall = argv[0] === "pnpm" && argv[1] === "install";
    return Promise.resolve({
      code: isInstall && failInstall ? 9 : 0,
      timedOut: false,
      aborted: false,
    });
  };
  return { calls, spawn };
}

describe("jobArgv against the real CLI parser", () => {
  it("parses the plan argv without a usage error", () => {
    const argv = jobArgv({ kind: "plan", idea: 42, sender: "parkhip" });
    expect(argv.slice(0, 2)).toEqual(["pnpm", "factory"]);
    const parsed = parseCliArgs(argv.slice(2));
    expect(parsed.positionals).toEqual(["plan"]);
    expect(parsed.values.idea).toBe("42");
    expect(parsed.values.sender).toBe("parkhip");
    expect(parsed.values.json).toBe(true);
  });

  it("parses the review argv with sha and run-id without a usage error", () => {
    const argv = jobArgv({ kind: "review", pr: 101, sha: SHA, runId: "98765" });
    expect(argv.slice(0, 2)).toEqual(["pnpm", "factory"]);
    const parsed = parseCliArgs(argv.slice(2));
    expect(parsed.positionals).toEqual(["review"]);
    expect(parsed.values.pr).toBe("101");
    expect(parsed.values.sha).toBe(SHA);
    expect(parsed.values["run-id"]).toBe("98765");
    expect(parsed.values.json).toBe(true);
    const bare = parseCliArgs(jobArgv({ kind: "review", pr: 101 }).slice(2));
    expect(bare.positionals).toEqual(["review"]);
    expect(bare.values.pr).toBe("101");
    expect(bare.values.sha).toBeUndefined();
    expect(bare.values["run-id"]).toBeUndefined();
  });
});

describe("createWebhookJobRunner", () => {
  it("refreshes main, installs once per lockfile, then runs plan with the cap plus 15 minutes", async () => {
    const dir = await checkoutWithLockfile("lockfile-v1");
    const { calls, spawn } = recordingSpawn();
    const logs: string[] = [];
    let tick = 1000;
    const run = createWebhookJobRunner({
      checkout: dir,
      spawnCommand: spawn,
      env: { FACTORY_WEBHOOK_SECRET: "must-not-be-logged" },
      logger: (line) => logs.push(line),
      now: () => (tick += 250),
    });
    const controller = new AbortController();
    const job = { kind: "plan", idea: 42, sender: "parkhip" } as const;
    expect(await run(job, controller.signal)).toBe(0);
    expect(await run(job, controller.signal)).toBe(0);
    expect(calls.map((call) => call.argv.join(" "))).toEqual([
      "git fetch origin",
      "git reset --hard origin/main",
      "pnpm install --frozen-lockfile",
      "pnpm factory plan --idea 42 --sender parkhip --json",
      "git fetch origin",
      "git reset --hard origin/main",
      "pnpm factory plan --idea 42 --sender parkhip --json",
    ]);
    const planCall = calls[3];
    expect(planCall?.timeoutMs).toBe((CAPS.plannerCallMinutes + 15) * 60_000);
    expect(logs).toHaveLength(4);
    expect(logs[0]).toContain("start kind=plan key=plan:42");
    expect(logs[1]).toContain("end kind=plan key=plan:42 exit=0 durationMs=250");
    expect(logs.join("\n")).not.toContain("must-not-be-logged");
  });

  it("reinstalls when the lockfile changes and runs review with its own cap", async () => {
    const dir = await checkoutWithLockfile("lockfile-v1");
    const { calls, spawn } = recordingSpawn();
    const run = createWebhookJobRunner({
      checkout: dir,
      spawnCommand: spawn,
      logger: () => undefined,
    });
    const signal = new AbortController().signal;
    await run({ kind: "review", pr: 101 }, signal);
    await writeFile(path.join(dir, "pnpm-lock.yaml"), "lockfile-v2", "utf8");
    await run({ kind: "review", pr: 101, sha: SHA, runId: "98765" }, signal);
    expect(calls.map((call) => call.argv.join(" "))).toContain("pnpm install --frozen-lockfile");
    expect(calls.filter((call) => call.argv.includes("install"))).toHaveLength(2);
    expect(calls.at(-1)?.argv).toEqual([
      "pnpm",
      "factory",
      "review",
      "--pr",
      "101",
      "--sha",
      SHA,
      "--run-id",
      "98765",
      "--json",
    ]);
    expect(jobTimeoutMs({ kind: "review", pr: 1 })).toBe((CAPS.reviewerCallMinutes + 15) * 60_000);
  });

  it("stops after a failed install and logs one end line with that exit code", async () => {
    const dir = await checkoutWithLockfile("lockfile-v1");
    const { calls, spawn } = recordingSpawn(true);
    const logs: string[] = [];
    const run = createWebhookJobRunner({
      checkout: dir,
      spawnCommand: spawn,
      logger: (line) => logs.push(line),
    });
    expect(await run({ kind: "plan", idea: 1, sender: "a" }, new AbortController().signal)).toBe(9);
    expect(calls.some((call) => call.argv.includes("plan"))).toBe(false);
    expect(logs.filter((line) => line.includes("end "))).toHaveLength(1);
    expect(logs.at(-1)).toContain("exit=9");
  });

  it("passes the job timeout and abort signal to the spawner", async () => {
    const dir = await checkoutWithLockfile("lockfile-v1");
    const seen: { timeoutMs: number; abortedAtCall: boolean }[] = [];
    const spawn: SpawnCommandFn = async (argv, options) => {
      if (argv.includes("plan")) {
        seen.push({
          timeoutMs: options.timeoutMs,
          abortedAtCall: options.signal?.aborted ?? false,
        });
        return new Promise((resolve) => {
          options.signal?.addEventListener(
            "abort",
            () => {
              resolve({ code: 1, timedOut: false, aborted: true });
            },
            { once: true },
          );
        });
      }
      return { code: 0, timedOut: false, aborted: false };
    };
    const run = createWebhookJobRunner({
      checkout: dir,
      spawnCommand: spawn,
      logger: () => undefined,
    });
    const controller = new AbortController();
    const running = run({ kind: "plan", idea: 5, sender: "a" }, controller.signal);
    await new Promise((resolve) => {
      setTimeout(resolve, 20);
    });
    controller.abort();
    expect(await running).toBe(1);
    expect(seen[0]?.timeoutMs).toBe((CAPS.plannerCallMinutes + 15) * 60_000);
  });

  it("kills a hanging real process tree when the timeout expires", async () => {
    const dir = await checkoutWithLockfile("lockfile-v1");
    const script = path.join(dir, "hang.cjs");
    await writeFile(script, "setInterval(() => undefined, 1000);\n", "utf8");
    const started = Date.now();
    const result = await spawnCommand(["node", script], {
      cwd: dir,
      env: process.env,
      timeoutMs: 150,
    });
    expect(result.timedOut).toBe(true);
    expect(result.code).not.toBe(0);
    expect(Date.now() - started).toBeLessThan(15_000);
  });
});

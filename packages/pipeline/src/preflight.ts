import type { PipelineConfig } from "./config.ts";
import { exec, tail } from "./exec.ts";
import { ROOT } from "./paths.ts";
import { agentEnv, invocation, summarize } from "./runtimes.ts";

interface PreflightTarget {
  repo: string;
  token: string;
}

/**
 * Proves every credential with a real, side-effect-free call before a lượt spends agent time:
 * a missing credential must not be discovered an hour into a run.
 */
export async function preflight(
  config: PipelineConfig,
  target: PreflightTarget | undefined,
): Promise<string[]> {
  const problems: string[] = [];
  const seen = new Set<string>();
  for (const agent of Object.values(config.agents)) {
    const key = `${agent.runtime} ${agent.model}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const command = invocation(agent.runtime, undefined, { model: agent.model, maxTurns: 1 });
    const ping = await exec(command.command, command.args, {
      cwd: ROOT,
      env: agentEnv(agent.runtime),
      input: "Reply with the single word ok. Do not use any tool.",
      timeoutMs: 180_000,
      shell: command.shell,
    });
    const run = summarize(agent.runtime, ping.stdout);
    if (ping.code !== 0 || run.errors.length > 0 || !/\bok\b/i.test(run.text)) {
      problems.push(
        `${agent.runtime} cannot run ${agent.model} (exit ${String(ping.code)}): ${run.errors.at(-1) ?? tail(ping, 4)}`,
      );
    }
  }
  if (target) {
    const probe = await exec(
      "git",
      [
        "push",
        "--dry-run",
        `https://x-access-token:${target.token}@github.com/${target.repo}.git`,
        "HEAD:refs/heads/fanplay-preflight-probe",
      ],
      { cwd: ROOT, shell: false },
    );
    if (probe.code !== 0) {
      problems.push(
        `cannot push to ${target.repo}: ${tail(probe, 3).replace(/x-access-token:[^@\s]+@/g, "")}`,
      );
    }
  }
  return problems;
}

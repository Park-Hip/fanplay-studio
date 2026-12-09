import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ROOT } from "./workspace.ts";

/**
 * ADR-010: `.github/workflows/policy.yml` is the required gate, sourced from the tip of `main`. It
 * must stay a `pull_request_target` workflow that treats the PR base and head as data. These assertions fail the build
 * if an edit turns it back into something that could execute PR code or grade itself.
 */

const BACKSLASH_NEWLINE = String.fromCharCode(92, 10);
const read = (rel: string) => readFile(path.join(ROOT, rel), "utf8");

/** The workflow text without comment lines, so rules can quote forbidden expressions. */
async function policyWorkflow(): Promise<string> {
  const raw = (await read(".github/workflows/policy.yml")).replaceAll("\r\n", "\n");
  return raw
    .split("\n")
    .filter((line) => !line.trimStart().startsWith("#"))
    .join("\n");
}

/** Every `run:` command, with multi-line scripts joined, as written in the workflow. */
function runCommands(workflow: string): string[] {
  const lines = workflow.split("\n");
  const commands: string[] = [];
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^(\s*)(?:- )?run:\s*(.*)$/.exec(lines[i] ?? "");
    if (!match) continue;
    const indent = match[1]?.length ?? 0;
    const first = match[2] ?? "";
    if (first !== "|" && first !== ">") {
      commands.push(first);
      continue;
    }
    const body: string[] = [];
    for (let j = i + 1; j < lines.length; j += 1) {
      const line = lines[j] ?? "";
      if (line.trim() !== "" && line.length - line.trimStart().length <= indent) break;
      body.push(line.trim());
    }
    commands.push(body.join("\n"));
  }
  return commands;
}

describe("policy workflow (main-sourced gate, ADR-010)", () => {
  it("triggers only on pull_request_target for game branches", async () => {
    const workflow = await policyWorkflow();
    expect(workflow).toMatch(/^on:\n {2}pull_request_target:\n/m);
    expect(workflow).not.toMatch(/^ {2}(?:pull_request|push|workflow_run|workflow_dispatch):/m);
    expect(workflow).toMatch(/branches: \["game\/\*\*"\]/);
    expect(workflow).toMatch(/types: \[[^\]]*\bsynchronize\b[^\]]*\]/);
    expect(workflow).toMatch(/types: \[[^\]]*\bedited\b[^\]]*\]/);
  });

  it("names the job policy, the status context the Rulesets require", async () => {
    const workflow = await policyWorkflow();
    expect(workflow).toMatch(/^jobs:\n {2}policy:\n/m);
    expect(workflow).not.toMatch(/^\s+name: policy$/m);
  });

  it("has read-only permissions, no secrets and one concurrency group per PR", async () => {
    const workflow = await policyWorkflow();
    expect(workflow).toMatch(/^permissions:\n {2}contents: read\n {2}pull-requests: read\n/m);
    expect(workflow).not.toMatch(/: write\b/);
    expect(workflow).not.toMatch(/\bsecrets\./);
    expect(workflow).toMatch(/group: policy-\$\{\{ github\.event\.pull_request\.number \}\}/);
  });

  it("checks out only the tip of the default branch and keeps no credentials in the repository", async () => {
    const workflow = await policyWorkflow();
    const checkouts = workflow.split("actions/checkout@").slice(1);
    expect(checkouts).toHaveLength(1);
    expect(workflow).toMatch(
      /uses: actions\/checkout@v\d+\n\s+with:\n\s+ref: \$\{\{ github\.event\.repository\.default_branch \}\}\n\s+fetch-depth: 0\n/,
    );
    expect(workflow).toMatch(/persist-credentials: false/);
    // The PR is data: neither its head nor its merge ref is ever checked out.
    expect(workflow).not.toMatch(/github\.event\.pull_request\.head/);
    expect(workflow).not.toMatch(/github\.head_ref/);
    expect(workflow).not.toMatch(/refs\/pull\/[^\s"]*\/merge/);
  });

  it("uses only the approved expressions, and the base SHA only as fetch input", async () => {
    const workflow = await policyWorkflow();
    const expressions = [...workflow.matchAll(/\$\{\{\s*([^}]*?)\s*\}\}/g)].map((m) => m[1]);
    expect(new Set(expressions)).toEqual(
      new Set([
        "github.event.pull_request.number",
        "github.event.repository.default_branch",
        "github.event.pull_request.base.sha",
        "github.token",
      ]),
    );
    expect(workflow).toMatch(/BASE_SHA: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/);
    expect(workflow).not.toMatch(/ref: \$\{\{ github\.event\.pull_request/);
  });

  it("never interpolates event expressions into scripts", async () => {
    const workflow = await policyWorkflow();
    for (const command of runCommands(workflow)) {
      expect(command).not.toContain("${{");
    }
  });

  it("runs only the approved commands: main's install, PR object fetch, pr-policy", async () => {
    const commands = runCommands(await policyWorkflow());
    expect(commands).toHaveLength(3);
    expect(commands[0]).toBe("pnpm install --frozen-lockfile --ignore-scripts");
    const fetchScript = (commands[1] ?? "").replaceAll(BACKSLASH_NEWLINE, "");
    expect(fetchScript).toContain(
      'fetch --no-tags --no-recurse-submodules origin "+refs/pull/${PR_NUMBER}/head:refs/remotes/pull/${PR_NUMBER}/head" "${BASE_SHA}"',
    );
    // `origin/main` must stay as checked out so pr-policy can prove HEAD is its tip.
    expect(fetchScript).not.toMatch(/refs\/heads|refs\/remotes\/origin|:refs\/remotes\/(?!pull\/)/);
    // Only `fetch` may touch git; nothing may move the working tree off the trusted commit.
    expect(fetchScript.replace(/refs\/(?:remotes\/)?(?:pull|origin)\//g, "")).not.toMatch(
      /\b(?:checkout|switch|merge|pull|reset|rebase|worktree|apply|cherry-pick)\b/,
    );
    expect(commands[2]).toBe("pnpm factory pr-policy");
  });

  it("uses the same action majors as ci.yml and no cache", async () => {
    const workflow = await policyWorkflow();
    const ci = (await read(".github/workflows/ci.yml")).replaceAll("\r\n", "\n");
    const majors = (text: string) =>
      new Map([...text.matchAll(/uses: ([\w./-]+)@(v\d+)/g)].map((m) => [m[1], m[2]]));
    const ciMajors = majors(ci);
    for (const [action, major] of majors(workflow)) {
      expect(ciMajors.get(action), action).toBe(major);
    }
    expect(workflow).not.toMatch(/\bcache:/);
  });

  it("ships an Actions policy that allows pull_request_target for policy.yml only", async () => {
    const policy = JSON.parse(
      await read("deploy/github/actions-policy-pull-request-target.json"),
    ) as {
      target: string;
      enforcement: string;
      conditions: { workflow_path: { include: string[]; exclude: string[] } };
      rules: { type: string; parameters: { allowed_events: string[] } }[];
    };
    expect(policy.target).toBe("actions");
    expect(policy.enforcement).toBe("active");
    // `exclude` must be present (even empty) or the API answers 422.
    expect(policy.conditions.workflow_path).toEqual({
      include: [".github/workflows/policy.yml"],
      exclude: [],
    });
    expect(policy.rules).toEqual([
      { type: "restrict_action_events", parameters: { allowed_events: ["pull_request_target"] } },
    ]);
  });

  it("keeps the early-feedback pr-policy step in ci.yml check", async () => {
    const ci = await read(".github/workflows/ci.yml");
    expect(ci).toMatch(/run: pnpm factory pr-policy/);
  });
});

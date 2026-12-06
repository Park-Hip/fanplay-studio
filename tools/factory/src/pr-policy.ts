import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import { CONTRACT_FILES } from "./contract.ts";
import { api, apiPages, gh, repoName } from "./github.ts";
import { parsePrBody } from "./pr-body.ts";
import {
  checkDiffAdditions,
  verifySpecFiles,
  type DiffFile,
  type SpecFilePair,
} from "./test-gate.ts";
import { assertSlug, ROOT, UsageError } from "./workspace.ts";

const exec = promisify(execFile);
const POLICY_TEST_SLUG = "_policy-test";
const READINESS_ALLOW_FILE = "readiness.allow.json";

export interface PrPolicyClient {
  api: typeof api;
  apiPages: typeof apiPages;
  gh: typeof gh;
  repoName: typeof repoName;
}

const defaultClient = (): PrPolicyClient => ({ api, apiPages, gh, repoName });

export interface PrPolicyOptions {
  cwd?: string | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  eventName?: string | undefined;
  eventPath?: string | undefined;
  prNumber?: number | undefined;
  repo?: string | undefined;
  baseRef?: string | undefined;
  headRef?: string | undefined;
  baseSha?: string | undefined;
  headSha?: string | undefined;
  body?: string | undefined;
  bodyFile?: string | undefined;
  draft?: boolean | undefined;
  baseRepo?: string | undefined;
  headRepo?: string | null | undefined;
  client?: PrPolicyClient | undefined;
}

export type PrPolicyResult =
  | { status: "skipped"; reason: string }
  | { status: "passed"; kind: "sync"; baseRef: string; headRef: string; headSha: string }
  | {
      status: "passed";
      kind: "issue";
      slug: string;
      issue: number;
      baseRef: string;
      headRef: string;
      baseSha: string;
      headSha: string;
    };

interface EventPayload {
  repository?: { full_name?: string };
  pull_request?: {
    body?: string | null;
    draft?: boolean;
    base?: { ref?: string; sha?: string; repo?: { full_name?: string } };
    head?: { ref?: string; sha?: string; repo?: { full_name?: string } | null };
  };
}

interface ApiPull {
  body: string | null;
  draft: boolean;
  base: { ref: string; sha: string; repo: { full_name: string } };
  head: { ref: string; sha: string; repo: { full_name: string } | null };
}

export function validateIssuePrFilePaths(slug: string, rawPaths: readonly string[]): void {
  const prefix = `games/${slug}/`;
  const paths = rawPaths.map((p) => p.replaceAll("\\", "/").replace(/^(?:\.\/)+/, ""));
  const outside = paths.find((p) => p !== "pnpm-lock.yaml" && !p.startsWith(prefix));
  if (outside) {
    throw new UsageError(`Game PR changes a file outside its scope: ${outside}`);
  }
  if (!paths.some((p) => p.startsWith(prefix))) {
    throw new UsageError(`Game PR must change at least one file under ${prefix}.`);
  }
  const lockedReadiness = `${prefix}${READINESS_ALLOW_FILE}`;
  if (paths.includes(lockedReadiness)) {
    throw new UsageError(
      `Forbidden modification to ${lockedReadiness}. Do not weaken readiness checks (AGENTS.md rule 4).`,
    );
  }
  for (const contractFile of CONTRACT_FILES) {
    const locked = `${prefix}${contractFile}`;
    if (paths.includes(locked)) {
      throw new UsageError(
        `Forbidden modification to contract file ${locked}. Contract files are locked (AGENTS.md rule 3).`,
      );
    }
  }
}

async function gitAt(cwd: string, args: readonly string[]): Promise<string> {
  const { stdout } = await exec("git", args, { cwd, maxBuffer: 32 * 1024 * 1024 });
  return stdout;
}

function assertSafeGitRef(label: string, ref: string): void {
  if (!ref || ref.startsWith("-") || /[\s\0]/.test(ref)) {
    throw new UsageError(`Invalid git ${label} ref "${ref}".`);
  }
}

async function resolveCompareBase(cwd: string, baseSha: string, headSha: string): Promise<string> {
  try {
    await gitAt(cwd, ["cat-file", "-e", `${headSha}^{commit}`]);
    const mb = (await gitAt(cwd, ["merge-base", baseSha, headSha])).trim();
    return mb || baseSha;
  } catch {
    throw new UsageError(
      `Cannot read commits ${baseSha}..${headSha} in local git repository. Fetch full history first.`,
    );
  }
}

async function readGitFileOrNull(
  cwd: string,
  rev: string,
  filePath: string,
): Promise<string | null> {
  try {
    return await gitAt(cwd, ["show", `${rev}:${filePath}`]);
  } catch {
    return null;
  }
}

async function listSpecPathsAtRev(cwd: string, rev: string, slug: string): Promise<string[]> {
  try {
    const out = await gitAt(cwd, [
      "ls-tree",
      "-r",
      "--name-only",
      "-z",
      rev,
      "--",
      `games/${slug}/e2e`,
    ]);
    return out
      .split("\0")
      .filter((p) => p.endsWith(".spec.ts") && p !== `games/${slug}/e2e/contract.spec.ts`);
  } catch {
    return [];
  }
}

async function inspectIssuePrGit(
  cwd: string,
  slug: string,
  baseSha: string,
  headSha: string,
  replacedTests: ReturnType<typeof parsePrBody>["replacedTests"],
): Promise<void> {
  const compareBase = await resolveCompareBase(cwd, baseSha, headSha);
  const nameOut = await gitAt(cwd, [
    "diff",
    "--no-renames",
    "--name-only",
    "-z",
    compareBase,
    headSha,
  ]);
  const changedPaths = nameOut.split("\0").filter((entry) => entry.length > 0);
  validateIssuePrFilePaths(slug, changedPaths);

  const prefix = `games/${slug}/`;
  const diffFiles: DiffFile[] = await Promise.all(
    changedPaths
      .filter((p) => p.startsWith(prefix))
      .map(async (filename) => {
        const patch = await gitAt(cwd, [
          "diff",
          "--no-renames",
          "--unified=3",
          compareBase,
          headSha,
          "--",
          filename,
        ]);
        const additions = patch
          .split("\n")
          .filter((line) => line.startsWith("+") && !line.startsWith("+++")).length;
        return { filename, additions, patch };
      }),
  );
  checkDiffAdditions(slug, diffFiles);

  const [baseSpecs, headSpecs] = await Promise.all([
    listSpecPathsAtRev(cwd, compareBase, slug),
    listSpecPathsAtRev(cwd, headSha, slug),
  ]);
  const allSpecPaths = new Set<string>([
    `games/${slug}/e2e/gameplay.spec.ts`,
    ...baseSpecs,
    ...headSpecs,
  ]);
  const specs: SpecFilePair[] = await Promise.all(
    [...allSpecPaths].sort().map(async (specPath) => {
      const [baseSource, headSource] = await Promise.all([
        readGitFileOrNull(cwd, compareBase, specPath),
        readGitFileOrNull(cwd, headSha, specPath),
      ]);
      return { path: specPath, baseSource, headSource };
    }),
  );
  verifySpecFiles(slug, specs, replacedTests);
}

export async function checkPrPolicy(options: PrPolicyOptions = {}): Promise<PrPolicyResult> {
  const cwd = options.cwd ?? ROOT;
  const env = options.env ?? process.env;
  const client = options.client ?? defaultClient();
  const explicitTarget =
    options.prNumber !== undefined ||
    options.baseRef !== undefined ||
    options.headRef !== undefined;
  const eventName = options.eventName ?? env.GITHUB_EVENT_NAME;
  if (
    !explicitTarget &&
    options.eventPath === undefined &&
    eventName !== undefined &&
    eventName.trim() !== "pull_request"
  ) {
    return { status: "skipped", reason: `event "${eventName.trim()}" is not pull_request` };
  }

  let repo = options.repo;
  let baseRef = options.baseRef;
  let headRef = options.headRef;
  let baseSha = options.baseSha;
  let headSha = options.headSha;
  let body = options.body;
  let draft = options.draft ?? false;
  let baseRepo = options.baseRepo;
  let headRepo = options.headRepo;

  if (options.prNumber !== undefined) {
    repo = repo ?? env.GITHUB_REPOSITORY ?? (await client.repoName());
    const pr = await client.api<ApiPull>(`repos/${repo}/pulls/${options.prNumber}`);
    baseRef ??= pr.base.ref;
    headRef ??= pr.head.ref;
    baseSha ??= pr.base.sha;
    headSha ??= pr.head.sha;
    body ??= pr.body ?? "";
    draft = options.draft ?? pr.draft;
    baseRepo ??= pr.base.repo.full_name;
    headRepo =
      options.headRepo !== undefined ? options.headRepo : (pr.head.repo?.full_name ?? null);
  } else {
    const eventPath = options.eventPath ?? (!explicitTarget ? env.GITHUB_EVENT_PATH : undefined);
    if (eventPath) {
      const rawEvent = (await readFile(eventPath, "utf8")).replace(/^\uFEFF/, "");
      const payload = JSON.parse(rawEvent) as EventPayload;
      const pr = payload.pull_request;
      repo = repo ?? payload.repository?.full_name ?? pr?.base?.repo?.full_name;
      if (pr) {
        baseRef ??= pr.base?.ref;
        headRef ??= pr.head?.ref;
        baseSha ??= pr.base?.sha;
        headSha ??= pr.head?.sha;
        body ??= pr.body ?? "";
        draft = options.draft ?? Boolean(pr.draft);
        baseRepo ??= pr.base?.repo?.full_name;
        if (headRepo === undefined && pr.head !== undefined) {
          headRepo = pr.head.repo ? (pr.head.repo.full_name ?? undefined) : null;
        }
      }
    }
  }

  if (options.bodyFile !== undefined) {
    body = (await readFile(options.bodyFile, "utf8")).replace(/^\uFEFF/, "");
  }
  if (!baseRef) {
    throw new UsageError(
      "Missing PR base ref. Pass --pr <n>, --base-ref <ref>, or GITHUB_EVENT_PATH.",
    );
  }
  if (!baseRef.startsWith("game/")) {
    return { status: "skipped", reason: `target branch "${baseRef}" is not game/<slug>` };
  }

  const targetSlug = baseRef.slice("game/".length);
  const isPolicyTest = targetSlug === POLICY_TEST_SLUG;
  if (!isPolicyTest) assertSlug(targetSlug);

  if (baseRepo && (headRepo === null || (headRepo !== undefined && headRepo !== baseRepo))) {
    throw new UsageError("Game PRs must come from a branch in this repository.");
  }
  if (draft) {
    throw new UsageError("PR must be ready for review, not a draft.");
  }
  if (!headRef || !baseSha || !headSha) {
    throw new UsageError("Missing PR headRef, baseSha, or headSha for game PR policy check.");
  }
  assertSafeGitRef("base", baseSha);
  assertSafeGitRef("head", headSha);

  if (headRef.startsWith("sync/")) {
    if (!/^sync\/[A-Za-z0-9._-]+$/.test(headRef)) {
      throw new UsageError(`Invalid sync branch name "${headRef}".`);
    }
    if (!body || body.trim() === "") {
      throw new UsageError("Sync PR body cannot be empty.");
    }
    return { status: "passed", kind: "sync", baseRef, headRef, headSha };
  }

  if (!headRef.startsWith("issue/")) {
    throw new UsageError(
      `Game PR into ${baseRef} must come from issue/<issue>-${targetSlug} or sync/* (got "${headRef}").`,
    );
  }

  let slug = targetSlug;
  if (isPolicyTest) {
    const branchSlug = /^issue\/[1-9]\d*-(.+)$/.exec(headRef)?.[1];
    if (branchSlug && branchSlug !== POLICY_TEST_SLUG) {
      assertSlug(branchSlug);
      slug = branchSlug;
    }
  }

  repo = repo ?? env.GITHUB_REPOSITORY ?? (await client.repoName());
  const { issue, replacedTests } = parsePrBody(body ?? "", repo, slug, headSha);
  if (headRef !== `issue/${issue}-${slug}`) {
    throw new UsageError(`PR body must reference the issue in its branch name (${headRef}).`);
  }

  await inspectIssuePrGit(cwd, slug, baseSha, headSha, replacedTests);
  return { status: "passed", kind: "issue", slug, issue, baseRef, headRef, baseSha, headSha };
}

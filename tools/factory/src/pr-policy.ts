import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { api, apiPages, gh, repoName } from "./github.ts";
import { parsePrBody } from "./pr-body.ts";
import {
  assertSyncOnlyFromMain,
  assertTrustedCheckout,
  assertSafeGitRef,
  gitAt,
  listSpecPathsAtRev,
  PLAIN_DIFF_FLAGS,
  readGitFileOrNull,
  resolveCompareBase,
  syncProtectedPrefix,
  trustedRefFor,
} from "./pr-policy-git.ts";
import {
  checkDiffAdditions,
  verifySpecFiles,
  type DiffFile,
  type SpecFilePair,
} from "./test-gate.ts";
import { assertSlug, ROOT, TEMPLATE_DIR, UsageError } from "./workspace.ts";

const POLICY_TEST_SLUG = "_policy-test";
const READINESS_ALLOW_FILE = "readiness.allow.json";

/**
 * `pull_request_target` is how CI runs the gate from the base branch; `pull_request`
 * remains for the early-feedback copy inside `check` and for local runs.
 */
const PR_EVENTS = new Set(["pull_request", "pull_request_target"]);

/**
 * Thin wrapper files in `games/<slug>/` that call into `@fanplay/playables-e2e`.
 * Game PRs may not edit them, and their contents must match `templates/game-shell/`.
 */
export const CONTRACT_WRAPPERS = [
  "e2e/contract.spec.ts",
  "playwright.config.ts",
  "e2e/playthrough.spec.ts",
] as const;

/** The locked playthrough wrapper added for v0.4 games. */
export const PLAYTHROUGH_WRAPPER = "e2e/playthrough.spec.ts" as const;

/**
 * Games that predate v0.4 and intentionally have no playthrough wrapper and no
 * `registerLevelPlaythrough` hook: `tap-dot` is real-time (not turn-based) and
 * `color-slide` shipped before the playthrough contract existed. Exactly these two
 * slugs are exempt from the playthrough wrapper check only; every other wrapper
 * stays locked for them. Do not add new slugs here.
 */
export const LEGACY_PLAYTHROUGH_EXEMPT_SLUGS = ["tap-dot", "color-slide"] as const;

export function isPlaythroughExemptSlug(slug: string): boolean {
  return (LEGACY_PLAYTHROUGH_EXEMPT_SLUGS as readonly string[]).includes(slug);
}

function wrappersForSlug(slug: string): readonly string[] {
  return isPlaythroughExemptSlug(slug)
    ? CONTRACT_WRAPPERS.filter((wrapper) => wrapper !== PLAYTHROUGH_WRAPPER)
    : CONTRACT_WRAPPERS;
}

export interface ContractWrapperDrift {
  file: string;
  problem: "missing" | "modified";
}

function normalizeLf(content: string): string {
  return content.replaceAll("\r\n", "\n");
}

export async function checkContractWrappers(
  gamePath: string,
  templateDir: string = TEMPLATE_DIR,
): Promise<ContractWrapperDrift[]> {
  const drift: ContractWrapperDrift[] = [];
  for (const file of wrappersForSlug(path.basename(path.resolve(gamePath)))) {
    const target = path.join(gamePath, file);
    if (!existsSync(target)) {
      drift.push({ file, problem: "missing" });
      continue;
    }
    const [actual, expected] = await Promise.all([
      readFile(target, "utf8"),
      readFile(path.join(templateDir, file), "utf8"),
    ]);
    if (normalizeLf(actual) !== normalizeLf(expected)) {
      drift.push({ file, problem: "modified" });
    }
  }
  return drift;
}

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
  templateDir?: string | undefined;
  /** Author and repository owner of the PR; sync PRs need both and they must match. */
  authorLogin?: string | undefined;
  ownerLogin?: string | undefined;
  /**
   * Ref holding the tip of the default branch: the commit `pull_request_target` runs from and
   * the tip that sync PRs are compared with. Defaults to `origin/<default branch of the payload>`.
   */
  mainRef?: string | undefined;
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
  repository?: { full_name?: string; default_branch?: string; owner?: { login?: string } };
  pull_request?: {
    user?: { login?: string };
    body?: string | null;
    draft?: boolean;
    base?: { ref?: string; sha?: string; repo?: { full_name?: string } };
    head?: { ref?: string; sha?: string; repo?: { full_name?: string } | null };
  };
}

interface ApiPull {
  user?: { login?: string };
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
  for (const wrapper of CONTRACT_WRAPPERS) {
    const locked = `${prefix}${wrapper}`;
    if (paths.includes(locked)) {
      throw new UsageError(
        `Forbidden modification to contract wrapper ${locked}. Contract wrappers are locked (AGENTS.md rule 3).`,
      );
    }
  }
}

/**
 * The head's contract wrappers must match `templates/game-shell` as the game branch had it where
 * the PR branched off (the merge base), not as `main` has it now. Legacy pre-v0.4 games
 * (`LEGACY_PLAYTHROUGH_EXEMPT_SLUGS`) never required the playthrough wrapper.
 *
 * The gate runs from `main`, whose template and wrapper list can be newer than a game
 * branch that has not synced yet. Comparing with `main` would reject every PR on such a branch,
 * while the path lock already forbids the PR from touching the wrappers. So the wrappers checked
 * are those the merge-base template has (limited to `CONTRACT_WRAPPERS`); a wrapper that `main`
 * added later is not demanded of the old branch. A merge base without any such template falls
 * back to `main`'s wrapper list and template, which fails closed.
 */
async function verifyContractWrappersAtRev(
  cwd: string,
  slug: string,
  headRev: string,
  baseRev: string,
  fallbackTemplateDir: string,
): Promise<void> {
  const wrappers = wrappersForSlug(slug);
  const baseTemplates = await Promise.all(
    wrappers.map(
      async (wrapper) =>
        [
          wrapper,
          await readGitFileOrNull(cwd, baseRev, `templates/game-shell/${wrapper}`),
        ] as const,
    ),
  );
  const fromBase = baseTemplates.flatMap(([wrapper, text]) =>
    text === null ? [] : [{ wrapper, expected: text }],
  );
  const expectedWrappers =
    fromBase.length > 0
      ? fromBase
      : await Promise.all(
          wrappers.map(async (wrapper) => ({
            wrapper,
            expected: await readFile(path.join(fallbackTemplateDir, wrapper), "utf8"),
          })),
        );
  for (const { wrapper, expected } of expectedWrappers) {
    const repoPath = `games/${slug}/${wrapper}`;
    const actual = await readGitFileOrNull(cwd, headRev, repoPath);
    if (actual === null) {
      throw new UsageError(`Missing contract wrapper ${repoPath} at PR head (AGENTS.md rule 3).`);
    }
    if (normalizeLf(actual) !== normalizeLf(expected)) {
      throw new UsageError(
        `Contract wrapper ${repoPath} does not match templates/game-shell/${wrapper} (AGENTS.md rule 3).`,
      );
    }
  }
}

async function inspectIssuePrGit(
  cwd: string,
  slug: string,
  baseSha: string,
  headSha: string,
  replacedTests: ReturnType<typeof parsePrBody>["replacedTests"],
  templateDir: string,
): Promise<void> {
  const compareBase = await resolveCompareBase(cwd, baseSha, headSha);
  const nameOut = await gitAt(cwd, [
    "diff",
    ...PLAIN_DIFF_FLAGS,
    "--name-only",
    "-z",
    compareBase,
    headSha,
  ]);
  const changedPaths = nameOut.split("\0").filter((entry) => entry.length > 0);
  validateIssuePrFilePaths(slug, changedPaths);
  await verifyContractWrappersAtRev(cwd, slug, headSha, compareBase, templateDir);

  const prefix = `games/${slug}/`;
  const diffFiles: DiffFile[] = await Promise.all(
    changedPaths
      .filter((p) => p.startsWith(prefix))
      .map(async (filename) => {
        const patch = await gitAt(cwd, [
          "diff",
          ...PLAIN_DIFF_FLAGS,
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
    !PR_EVENTS.has(eventName.trim())
  ) {
    return {
      status: "skipped",
      reason: `event "${eventName.trim()}" is not pull_request or pull_request_target`,
    };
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
  let authorLogin = options.authorLogin;
  let ownerLogin = options.ownerLogin;
  let defaultBranch: string | undefined;

  if (options.prNumber !== undefined) {
    repo = repo ?? env.GITHUB_REPOSITORY ?? (await client.repoName());
    const pr = await client.api<ApiPull>(`repos/${repo}/pulls/${options.prNumber}`);
    baseRef ??= pr.base.ref;
    headRef ??= pr.head.ref;
    baseSha ??= pr.base.sha;
    headSha ??= pr.head.sha;
    body ??= pr.body ?? "";
    authorLogin ??= pr.user?.login;
    ownerLogin ??= repo.split("/")[0];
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
      ownerLogin ??= payload.repository?.owner?.login;
      defaultBranch = payload.repository?.default_branch;
      authorLogin ??= pr?.user?.login;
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
  const trustedRef = options.mainRef ?? trustedRefFor(defaultBranch);
  if (eventName?.trim() === "pull_request_target") {
    await assertTrustedCheckout(cwd, trustedRef);
  }

  if (headRef.startsWith("sync/")) {
    if (!/^sync\/[A-Za-z0-9._-]+$/.test(headRef)) {
      throw new UsageError(`Invalid sync branch name "${headRef}".`);
    }
    if (!body || body.trim() === "") {
      throw new UsageError("Sync PR body cannot be empty.");
    }
    // Defense in depth: only the repository owner (the maintainer) opens sync PRs.
    if (!authorLogin || authorLogin.toLowerCase() !== ownerLogin?.toLowerCase()) {
      throw new UsageError(
        `Sync PRs must be opened by the repository owner (author: ${authorLogin ?? "unknown"}, owner: ${ownerLogin ?? "unknown"}).`,
      );
    }
    await assertSyncOnlyFromMain(cwd, baseSha, headSha, trustedRef, syncProtectedPrefix(baseRef));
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

  const templateDir = options.templateDir ?? TEMPLATE_DIR;
  await inspectIssuePrGit(cwd, slug, baseSha, headSha, replacedTests, templateDir);
  return { status: "passed", kind: "issue", slug, issue, baseRef, headRef, baseSha, headSha };
}

import { api, apiPages, repoName } from "./github.ts";
import { pollCi, validateOpenPr } from "./next-ci.ts";
import { buildDispatch, formatNextOutput, type Dispatch } from "./next-dispatch.ts";
import { formatHandoff } from "./next-format.ts";
import {
  decideNextStep,
  mentionsFromEnv,
  parseIssueDependencies,
  type IssueSnapshot,
  type Mentions,
  type NextDecision,
  type OpenPrEvaluation,
  type RawComment,
} from "./next-state.ts";
import { assertSlug, UsageError } from "./workspace.ts";

export const DEFAULT_CI_TIMEOUT_SECONDS = 20 * 60;
export const DEFAULT_CI_INTERVAL_SECONDS = 20;

export interface NextOptions {
  timeoutSeconds?: number | undefined;
  intervalSeconds?: number | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  now?: (() => number) | undefined;
  sleep?: ((ms: number) => Promise<void>) | undefined;
  onWait?: ((message: string) => void) | undefined;
}

export interface NextResult {
  decision: NextDecision;
  mentions: Mentions;
  handoff: string;
  dispatch: Dispatch | null;
  output: string;
}

function isNotFound(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const details = [
    error.message,
    "stderr" in error && typeof error.stderr === "string" ? error.stderr : "",
    "stdout" in error && typeof error.stdout === "string" ? error.stdout : "",
  ].join("\n");
  return /\bHTTP 404\b|"status":\s*"404"/.test(details);
}

const defaultSleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, ms);
  });

async function fetchBranchSha(repo: string, slug: string): Promise<string> {
  try {
    const branch = await api<{ commit: { sha: string } }>(`repos/${repo}/branches/game/${slug}`);
    return branch.commit.sha;
  } catch (error: unknown) {
    if (isNotFound(error)) {
      throw new UsageError(
        `Branch game/${slug} does not exist on ${repo}. Create it first with skills/new-game.md.`,
      );
    }
    throw error;
  }
}

async function fetchExternalDeps(
  repo: string,
  issues: readonly IssueSnapshot[],
): Promise<Map<number, "open" | "closed">> {
  const known = new Set(issues.map((i) => i.number));
  const missing = new Set<number>();
  for (const issue of issues) {
    if (issue.state !== "open") continue;
    for (const dep of parseIssueDependencies(issue.body)) {
      if (!known.has(dep)) missing.add(dep);
    }
  }
  const external = new Map<number, "open" | "closed">();
  await Promise.all(
    [...missing].map(async (dep) => {
      try {
        const data = await api<{ state: "open" | "closed"; pull_request?: object }>(
          `repos/${repo}/issues/${dep}`,
        );
        external.set(dep, data.pull_request ? "open" : data.state);
      } catch (error: unknown) {
        if (isNotFound(error)) external.set(dep, "open");
        else throw error;
      }
    }),
  );
  return external;
}

export async function runNext(slug: string, options: NextOptions = {}): Promise<NextResult> {
  assertSlug(slug);
  const timeoutSec = options.timeoutSeconds ?? DEFAULT_CI_TIMEOUT_SECONDS;
  const intervalSec = options.intervalSeconds ?? DEFAULT_CI_INTERVAL_SECONDS;
  if (!Number.isFinite(timeoutSec) || timeoutSec < 0) {
    throw new UsageError("--timeout must be a non-negative number of seconds.");
  }
  if (!Number.isFinite(intervalSec) || intervalSec <= 0) {
    throw new UsageError("--interval must be a positive number of seconds.");
  }
  const env = options.env ?? process.env;
  const now = options.now ?? Date.now;
  const sleep = options.sleep ?? defaultSleep;
  const onWait =
    options.onWait ??
    ((msg: string) => {
      process.stderr.write(`${msg}\n`);
    });

  const repo = await repoName();
  const label = encodeURIComponent(`game:${slug}`);
  const base = encodeURIComponent(`game/${slug}`);

  interface RawIssue {
    number: number;
    title: string;
    state: "open" | "closed";
    body: string | null;
    html_url?: string;
    pull_request?: object;
  }
  const [gameBranchSha, rawIssues, openPrs] = await Promise.all([
    fetchBranchSha(repo, slug),
    apiPages<RawIssue>(`repos/${repo}/issues?labels=${label}&state=all`),
    apiPages<{ number: number }>(`repos/${repo}/pulls?state=open&base=${base}`),
  ]);

  const issues: IssueSnapshot[] = rawIssues
    .filter((item) => !item.pull_request)
    .map((item) => ({
      number: item.number,
      title: item.title,
      state: item.state,
      body: item.body,
      url: item.html_url ?? `https://github.com/${repo}/issues/${item.number}`,
    }));
  const openPrNumbers = openPrs.map((p) => p.number).sort((a, b) => a - b);

  let openPr: OpenPrEvaluation | null = null;
  let externalIssueStates: Map<number, "open" | "closed"> | undefined;

  if (openPrNumbers.length === 0) {
    externalIssueStates = await fetchExternalDeps(repo, issues);
  } else if (openPrNumbers.length === 1 && openPrNumbers[0] !== undefined) {
    const validated = await validateOpenPr(repo, openPrNumbers[0]);
    if (!validated.ok) {
      openPr = validated.invalid;
    } else {
      const polled = await pollCi(
        validated.game,
        timeoutSec * 1000,
        intervalSec * 1000,
        now,
        sleep,
        onWait,
      );
      if (!polled.ok) {
        openPr = polled.invalid;
      } else {
        const { game, ci } = polled;
        const [prComments, issueComments] =
          ci.status === "green"
            ? await Promise.all([
                apiPages<RawComment>(`repos/${repo}/issues/${game.number}/comments`),
                apiPages<RawComment>(`repos/${repo}/issues/${game.issue}/comments`),
              ])
            : [[], []];
        openPr = {
          valid: true,
          number: game.number,
          url: `https://github.com/${repo}/pull/${game.number}`,
          sha: game.pr.head.sha,
          headRef: game.pr.head.ref,
          issue: game.issue,
          issueUrl: `https://github.com/${repo}/issues/${game.issue}`,
          authorLogin: game.pr.user.login,
          ci,
          prComments,
          issueComments,
        };
      }
    }
  }

  const decision = decideNextStep({
    repo,
    slug,
    gameBranchSha,
    gameBranchUrl: `https://github.com/${repo}/tree/game/${slug}`,
    issues,
    externalIssueStates,
    openPrCount: openPrNumbers.length,
    openPrNumbers,
    openPr,
    configuredReviewerLogin: env.FACTORY_REVIEWER_LOGIN ?? null,
  });
  const mentions = mentionsFromEnv(env);
  const handoff = formatHandoff(decision, mentions);
  const dispatch = buildDispatch(decision, mentions);
  const output = formatNextOutput(decision, mentions);
  return { decision, mentions, handoff, dispatch, output };
}

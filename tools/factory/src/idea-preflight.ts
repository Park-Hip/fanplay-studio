/**
 * Preflight of a lượt: before any agent time is spent, every credential and service the lượt
 * needs, including those it only touches at its last steps, proves it can do its job now.
 */

/** The account whose approve satisfies the `games/**` code owner rule on `game/*`. */
export const REVIEWER_LOGIN = "parkhip-bot-junior";

export interface PreflightCheck {
  name: string;
  /** Resolves to a problem, or `undefined` when the check passes. */
  run: () => Promise<string | undefined>;
}

/** Runs every check in parallel and returns one line per failed check. */
export async function runPreflight(checks: PreflightCheck[]): Promise<string[]> {
  const outcomes = await Promise.all(
    checks.map(async (check) => {
      try {
        const problem = await check.run();
        return problem === undefined ? undefined : `${check.name}: ${problem}`;
      } catch (error) {
        return `${check.name}: ${error instanceof Error ? error.message : String(error)}`;
      }
    }),
  );
  return outcomes.filter((line): line is string => line !== undefined);
}

export interface ReviewerTokenFacts {
  login: string | undefined;
  /** The `X-OAuth-Scopes` header; `null` when GitHub sent none, as for fine-grained tokens. */
  scopes: string | null;
  permission: string | undefined;
  repoPrivate: boolean;
}

/** Why the Reviewer token cannot post a review on this repo, or `undefined` when it can. */
export function reviewerTokenProblem(facts: ReviewerTokenFacts): string | undefined {
  if (facts.login !== REVIEWER_LOGIN) {
    return `REVIEWER_GH_TOKEN belongs to ${facts.login ?? "nobody"}, not ${REVIEWER_LOGIN}`;
  }
  if (facts.scopes === null) {
    return "REVIEWER_GH_TOKEN is not a classic PAT; a fine-grained PAT cannot write to a repo where its owner is only a collaborator";
  }
  const scopes = facts.scopes.split(",").map((scope) => scope.trim());
  const accepted = facts.repoPrivate ? ["repo"] : ["repo", "public_repo"];
  if (!scopes.some((scope) => accepted.includes(scope))) {
    return `REVIEWER_GH_TOKEN lacks the ${facts.repoPrivate ? "repo" : "public_repo"} scope`;
  }
  if (facts.permission !== "write" && facts.permission !== "admin") {
    return `${REVIEWER_LOGIN} has ${facts.permission ?? "no"} permission on the repo, not write`;
  }
  return undefined;
}

type FetchFn = (url: string, init?: RequestInit) => Promise<Response>;

/** Reads who the Reviewer token is and what it may do; a string is a problem found on the way. */
export async function readReviewerTokenFacts(
  token: string,
  ownerRepo: string,
  fetchFn: FetchFn = fetch,
): Promise<ReviewerTokenFacts | string> {
  const get = (route: string) =>
    fetchFn(`https://api.github.com/${route}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "fanplay-factory-preflight",
      },
    });
  const user = await get("user");
  if (!user.ok) return `GitHub rejected REVIEWER_GH_TOKEN (HTTP ${user.status})`;
  const login = stringField(await user.json(), "login");
  const repo = await get(`repos/${ownerRepo}`);
  if (!repo.ok) return `REVIEWER_GH_TOKEN cannot read ${ownerRepo} (HTTP ${repo.status})`;
  const repoPrivate = field(await repo.json(), "private") === true;
  const permission = await get(`repos/${ownerRepo}/collaborators/${login ?? "-"}/permission`);
  return {
    login,
    scopes: user.headers.get("x-oauth-scopes"),
    permission: permission.ok ? stringField(await permission.json(), "permission") : undefined,
    repoPrivate,
  };
}

function field(body: unknown, key: string): unknown {
  return typeof body === "object" && body !== null ? Reflect.get(body, key) : undefined;
}

function stringField(body: unknown, key: string): string | undefined {
  const value = field(body, key);
  return typeof value === "string" ? value : undefined;
}

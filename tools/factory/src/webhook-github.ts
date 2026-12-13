import type { GitHubFetchFn } from "./github-app-token.ts";
import { headCiRunsEndpoint, type WorkflowRun } from "./game-pr.ts";
import { LABELS } from "./pipeline-contract.ts";

export interface ReconcileIssueComment {
  id: number;
  authorLogin: string;
  body: string;
}

export interface ReconcileIssueEvent {
  event: string;
  labelName: string | null;
  actorLogin: string | null;
}

export interface ReconcilePullRequest {
  number: number;
  baseRef: string;
  headRef: string;
  headSha: string;
}

export interface ReconcilePullReview {
  authorLogin: string;
  body: string;
}

/** Read-only GitHub surface the reconciler needs; tests supply a fake. */
export interface ReconcileClient {
  listOpenIdeaIssues(): Promise<readonly { number: number }[]>;
  listIssueComments(issue: number): Promise<readonly ReconcileIssueComment[]>;
  listIssueEvents(issue: number): Promise<readonly ReconcileIssueEvent[]>;
  listOpenPullRequests(): Promise<readonly ReconcilePullRequest[]>;
  listCiRuns(headSha: string, headRef: string): Promise<readonly WorkflowRun[]>;
  listPullReviews(pr: number): Promise<readonly ReconcilePullReview[]>;
}

export interface HttpReconcileClientOptions {
  token: string;
  repository: string;
  fetchFn?: GitHubFetchFn | undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function asArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function loginOf(value: unknown): string {
  return isRecord(value) && typeof value.login === "string" ? value.login : "";
}

/** GitHub REST client for reconciliation, authenticated with an installation token. */
export class HttpReconcileClient implements ReconcileClient {
  private readonly token: string;
  private readonly repository: string;
  private readonly fetchFn: GitHubFetchFn;

  constructor(options: HttpReconcileClientOptions) {
    this.token = options.token;
    this.repository = options.repository;
    this.fetchFn =
      options.fetchFn ??
      ((url, init) =>
        fetch(url, init).then((response) => ({
          ok: response.ok,
          status: response.status,
          json: () => response.json(),
        })));
  }

  private async getJson(path: string): Promise<unknown> {
    const response = await this.fetchFn(`https://api.github.com/${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${this.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
    if (!response.ok) {
      throw new Error(`GitHub API ${path} failed (HTTP ${response.status})`);
    }
    return response.json();
  }

  private async getPaged(path: string): Promise<Record<string, unknown>[]> {
    const separator = path.includes("?") ? "&" : "?";
    const pages: Record<string, unknown>[] = [];
    for (let page = 1; page <= 20; page++) {
      const rows = asArray(await this.getJson(`${path}${separator}per_page=100&page=${page}`));
      pages.push(...rows);
      if (rows.length < 100) break;
    }
    return pages;
  }

  async listOpenIdeaIssues(): Promise<readonly { number: number }[]> {
    const encodedLabel = encodeURIComponent(LABELS.idea);
    const rows = await this.getPaged(
      `repos/${this.repository}/issues?state=open&labels=${encodedLabel}`,
    );
    return rows
      .filter((row) => row.pull_request === undefined)
      .flatMap((row) =>
        typeof row.number === "number" && Number.isSafeInteger(row.number)
          ? [{ number: row.number }]
          : [],
      );
  }

  async listIssueComments(issue: number): Promise<readonly ReconcileIssueComment[]> {
    const rows = await this.getPaged(`repos/${this.repository}/issues/${issue}/comments`);
    return rows.map((row) => ({
      id: typeof row.id === "number" && Number.isSafeInteger(row.id) ? row.id : 0,
      authorLogin: loginOf(row.user),
      body: typeof row.body === "string" ? row.body : "",
    }));
  }

  async listIssueEvents(issue: number): Promise<readonly ReconcileIssueEvent[]> {
    const rows = await this.getPaged(`repos/${this.repository}/issues/${issue}/events`);
    return rows.map((row) => ({
      event: typeof row.event === "string" ? row.event : "",
      labelName: isRecord(row.label) && typeof row.label.name === "string" ? row.label.name : null,
      actorLogin:
        isRecord(row.actor) && typeof row.actor.login === "string" ? row.actor.login : null,
    }));
  }

  async listOpenPullRequests(): Promise<readonly ReconcilePullRequest[]> {
    const rows = await this.getPaged(`repos/${this.repository}/pulls?state=open`);
    return rows.flatMap((row) => {
      if (typeof row.number !== "number" || !Number.isSafeInteger(row.number)) return [];
      const base = isRecord(row.base) ? row.base : null;
      const head = isRecord(row.head) ? row.head : null;
      return [
        {
          number: row.number,
          baseRef: typeof base?.ref === "string" ? base.ref : "",
          headRef: typeof head?.ref === "string" ? head.ref : "",
          headSha: typeof head?.sha === "string" ? head.sha : "",
        },
      ];
    });
  }

  async listCiRuns(headSha: string, headRef: string): Promise<readonly WorkflowRun[]> {
    const data = await this.getJson(headCiRunsEndpoint(this.repository, headSha, headRef));
    const runs = isRecord(data) ? asArray(data.workflow_runs) : [];
    return runs.map((row) => ({
      id: typeof row.id === "number" ? row.id : undefined,
      status: typeof row.status === "string" ? row.status : undefined,
      conclusion: typeof row.conclusion === "string" ? row.conclusion : null,
      head_sha: typeof row.head_sha === "string" ? row.head_sha : "",
      head_branch: typeof row.head_branch === "string" ? row.head_branch : "",
      html_url: typeof row.html_url === "string" ? row.html_url : "",
    })) as WorkflowRun[];
  }

  async listPullReviews(pr: number): Promise<readonly ReconcilePullReview[]> {
    const rows = await this.getPaged(`repos/${this.repository}/pulls/${pr}/reviews`);
    return rows.map((row) => ({
      authorLogin: loginOf(row.user),
      body: typeof row.body === "string" ? row.body : "",
    }));
  }
}

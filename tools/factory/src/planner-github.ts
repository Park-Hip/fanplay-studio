import type { GitHubFetchFn } from "./github-app-token.ts";

export interface PlannerIssue {
  number: number;
  id: number;
  title: string;
  body: string;
  labels: string[];
  htmlUrl: string;
}

export interface PlannerComment {
  id: number;
  authorLogin: string;
  body: string;
}

export interface PlannerSubIssue {
  number: number;
  id: number;
  title: string;
}

/**
 * The GitHub surface the Planner needs. Every method runs with the App token;
 * tests inject a fake with the same shape so no network is involved.
 */
export interface PlannerGitHub {
  getPermission(username: string): Promise<string | null>;
  getIssue(number: number): Promise<PlannerIssue>;
  listComments(number: number): Promise<PlannerComment[]>;
  createComment(number: number, body: string): Promise<{ id: number }>;
  updateComment(commentId: number, body: string): Promise<void>;
  branchExists(branch: string): Promise<boolean>;
  pathExistsOnMain(path: string): Promise<boolean>;
  getFileOnBranch(branch: string, path: string): Promise<string | null>;
  findIssueByExactTitle(title: string): Promise<PlannerIssue | null>;
  createIssue(input: { title: string; body: string; labels: string[] }): Promise<PlannerIssue>;
  listSubIssues(idea: number): Promise<PlannerSubIssue[]>;
  addSubIssue(idea: number, subIssueId: number): Promise<void>;
  addLabel(number: number, label: string): Promise<void>;
}

interface RawIssue {
  number: number;
  id: number;
  title: string;
  body?: string | null;
  labels?: ({ name: string } | string)[];
  html_url?: string;
}

function mapIssue(raw: RawIssue): PlannerIssue {
  return {
    number: raw.number,
    id: raw.id,
    title: raw.title,
    body: raw.body ?? "",
    labels: (raw.labels ?? []).map((label) => (typeof label === "string" ? label : label.name)),
    htmlUrl: raw.html_url ?? "",
  };
}

interface RequestResult {
  status: number;
  data: unknown;
}

/** REST client bound to one repository and one App installation token. */
export class RealPlannerGitHub implements PlannerGitHub {
  private readonly token: string;
  private readonly ownerRepo: string;
  private readonly fetchFn: GitHubFetchFn;

  constructor(options: { token: string; ownerRepo: string; fetchFn?: GitHubFetchFn }) {
    this.token = options.token;
    this.ownerRepo = options.ownerRepo;
    this.fetchFn =
      options.fetchFn ??
      ((url, init) =>
        fetch(url, init).then((response) => ({
          ok: response.ok,
          status: response.status,
          json: () => response.json(),
        })));
  }

  private async request(
    path: string,
    init: { method?: string; body?: unknown } = {},
  ): Promise<RequestResult> {
    const response = await this.fetchFn(`https://api.github.com/repos/${this.ownerRepo}${path}`, {
      ...(init.method ? { method: init.method } : {}),
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${this.token}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      ...(init.body !== undefined ? { body: JSON.stringify(init.body) } : {}),
    });
    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // Non-JSON bodies leave data as null; callers only read fields on success.
    }
    return { status: response.status, data };
  }

  private async requireOk(
    path: string,
    init: { method?: string; body?: unknown } = {},
  ): Promise<unknown> {
    const { status, data } = await this.request(path, init);
    if (status < 200 || status >= 300) {
      throw new Error(`GitHub ${init.method ?? "GET"} ${path} failed (HTTP ${status})`);
    }
    return data;
  }

  async getPermission(username: string): Promise<string | null> {
    const { status, data } = await this.request(
      `/collaborators/${encodeURIComponent(username)}/permission`,
    );
    if (status === 404) return null;
    if (status < 200 || status >= 300) {
      throw new Error(`cannot read permission for ${username} (HTTP ${status})`);
    }
    const permission = (data as { permission?: unknown } | null)?.permission;
    return typeof permission === "string" ? permission : null;
  }

  async getIssue(number: number): Promise<PlannerIssue> {
    return mapIssue((await this.requireOk(`/issues/${number}`)) as RawIssue);
  }

  async listComments(number: number): Promise<PlannerComment[]> {
    const raw = (await this.requireOk(`/issues/${number}/comments?per_page=100`)) as {
      id: number;
      user?: { login?: string } | null;
      body?: string | null;
    }[];
    return raw.map((comment) => ({
      id: comment.id,
      authorLogin: comment.user?.login ?? "",
      body: comment.body ?? "",
    }));
  }

  async createComment(number: number, body: string): Promise<{ id: number }> {
    const created = (await this.requireOk(`/issues/${number}/comments`, {
      method: "POST",
      body: { body },
    })) as { id: number };
    return { id: created.id };
  }

  async updateComment(commentId: number, body: string): Promise<void> {
    await this.requireOk(`/issues/comments/${commentId}`, { method: "PATCH", body: { body } });
  }

  async branchExists(branch: string): Promise<boolean> {
    const { status } = await this.request(`/git/ref/heads/${branch}`);
    if (status === 404) return false;
    if (status < 200 || status >= 300)
      throw new Error(`cannot read ref ${branch} (HTTP ${status})`);
    return true;
  }

  async pathExistsOnMain(path: string): Promise<boolean> {
    const { status } = await this.request(`/contents/${path}?ref=main`);
    if (status === 404) return false;
    if (status < 200 || status >= 300)
      throw new Error(`cannot read ${path} on main (HTTP ${status})`);
    return true;
  }

  async getFileOnBranch(branch: string, path: string): Promise<string | null> {
    const { status, data } = await this.request(
      `/contents/${path}?ref=${encodeURIComponent(branch)}`,
    );
    if (status === 404) return null;
    if (status < 200 || status >= 300) {
      throw new Error(`cannot read ${path} on ${branch} (HTTP ${status})`);
    }
    const file = data as { content?: unknown; encoding?: unknown } | null;
    if (file?.encoding !== "base64" || typeof file.content !== "string") return null;
    return Buffer.from(file.content.replace(/\n/g, ""), "base64").toString("utf8");
  }

  async findIssueByExactTitle(title: string): Promise<PlannerIssue | null> {
    const query = encodeURIComponent(`repo:${this.ownerRepo} type:issue in:title "${title}"`);
    const { status, data } = await this.request(`/search/issues?q=${query}&per_page=20`);
    if (status < 200 || status >= 300) {
      throw new Error(`cannot search issues by title (HTTP ${status})`);
    }
    const items = ((data as { items?: RawIssue[] } | null)?.items ?? []).map(mapIssue);
    return items.find((issue) => issue.title === title) ?? null;
  }

  async createIssue(input: {
    title: string;
    body: string;
    labels: string[];
  }): Promise<PlannerIssue> {
    const created = (await this.requireOk(`/issues`, {
      method: "POST",
      body: { title: input.title, body: input.body, labels: input.labels },
    })) as RawIssue;
    return mapIssue(created);
  }

  async listSubIssues(idea: number): Promise<PlannerSubIssue[]> {
    const raw = (await this.requireOk(`/issues/${idea}/sub_issues?per_page=100`)) as RawIssue[];
    return raw.map((issue) => ({ number: issue.number, id: issue.id, title: issue.title }));
  }

  async addSubIssue(idea: number, subIssueId: number): Promise<void> {
    await this.requireOk(`/issues/${idea}/sub_issues`, {
      method: "POST",
      body: { sub_issue_id: subIssueId },
    });
  }

  async addLabel(number: number, label: string): Promise<void> {
    await this.requireOk(`/issues/${number}/labels`, { method: "POST", body: { labels: [label] } });
  }
}

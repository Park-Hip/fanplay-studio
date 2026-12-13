export interface PullRequestSummary {
  state: string;
  draft?: boolean | undefined;
  merged?: boolean | undefined;
  base: { ref: string };
  head: { ref: string; sha: string };
}

export interface CiRunSummary {
  id: number;
  name?: string | undefined;
  path?: string | undefined;
  event?: string | undefined;
  conclusion?: string | null | undefined;
  status?: string | undefined;
  head_sha: string;
}

export interface ArtifactSummary {
  id: number;
  name: string;
}

export interface ReviewEntry {
  user?: { login?: string | undefined } | undefined;
  body?: string | null | undefined;
  commit_id?: string | undefined;
}

export interface CommentEntry {
  user?: { login?: string | undefined } | undefined;
  body?: string | null | undefined;
}

export interface TaskIssueSummary {
  title: string;
  body?: string | null | undefined;
}

export interface PostReviewPayload {
  commitId: string;
  event: "APPROVE" | "REQUEST_CHANGES";
  body: string;
}

export interface ReviewerGitHub {
  getPr(pr: number): Promise<PullRequestSummary>;
  listReviews(pr: number): Promise<ReviewEntry[]>;
  listComments(pr: number): Promise<CommentEntry[]>;
  getDiff(pr: number): Promise<string>;
  getFileAtSha(filePath: string, ref: string): Promise<string | null>;
  getIssue(issue: number): Promise<TaskIssueSummary>;
  listChangedFiles(pr: number): Promise<string[]>;
  getRun(runId: number): Promise<CiRunSummary>;
  listRunsForHead(sha: string): Promise<CiRunSummary[]>;
  listArtifacts(runId: number): Promise<ArtifactSummary[]>;
  downloadArtifactZip(artifactId: number): Promise<Uint8Array>;
  postReview(pr: number, payload: PostReviewPayload): Promise<void>;
  postComment(pr: number, body: string): Promise<void>;
}

export interface FetchResponseLike {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
  text: () => Promise<string>;
  arrayBuffer: () => Promise<ArrayBuffer>;
}

export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<FetchResponseLike>;

export class GitHubApiError extends Error {
  readonly status: number;
  constructor(status: number, action: string) {
    super(`GitHub API ${action} failed with HTTP ${status}`);
    this.name = "GitHubApiError";
    this.status = status;
  }
}

const API_BASE = "https://api.github.com";

function defaultFetch(
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
): Promise<FetchResponseLike> {
  return fetch(url, init);
}

interface ClientInput {
  repo: string;
  readToken: string | (() => Promise<string>);
  writeToken: string;
  fetchFn?: FetchLike;
}

export function createGitHubClient(input: ClientInput): ReviewerGitHub {
  const fetchFn = input.fetchFn ?? defaultFetch;
  const base = `${API_BASE}/repos/${input.repo}`;
  async function tokenFor(kind: "read" | "write"): Promise<string> {
    if (kind === "write") return input.writeToken;
    return typeof input.readToken === "function" ? input.readToken() : input.readToken;
  }
  async function request(
    path: string,
    options: {
      kind: "read" | "write";
      accept?: string;
      method?: string;
      body?: string;
    },
  ): Promise<FetchResponseLike> {
    const token = await tokenFor(options.kind);
    const headers: Record<string, string> = {
      Accept: options.accept ?? "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const response = await fetchFn(`${base}/${path}`, {
      headers,
      ...(options.method !== undefined ? { method: options.method } : {}),
      ...(options.body !== undefined ? { body: options.body } : {}),
    });
    if (!response.ok)
      throw new GitHubApiError(response.status, `${options.method ?? "GET"} ${path}`);
    return response;
  }
  async function requestJson<T>(path: string, kind: "read" | "write" = "read"): Promise<T> {
    const response = await request(path, { kind });
    return (await response.json()) as T;
  }
  async function paged<T>(path: string): Promise<T[]> {
    const separator = path.includes("?") ? "&" : "?";
    const items: T[] = [];
    for (let page = 1; page <= 20; page += 1) {
      const chunk = await requestJson<T[]>(`${path}${separator}per_page=100&page=${page}`);
      items.push(...chunk);
      if (chunk.length < 100) break;
    }
    return items;
  }
  return {
    getPr: (pr) => requestJson<PullRequestSummary>(`pulls/${pr}`),
    listReviews: (pr) => paged<ReviewEntry>(`pulls/${pr}/reviews`),
    listComments: (pr) => paged<CommentEntry>(`issues/${pr}/comments`),
    getDiff: async (pr) => {
      const response = await request(`pulls/${pr}`, {
        kind: "read",
        accept: "application/vnd.github.diff",
      });
      return response.text();
    },
    getFileAtSha: async (filePath, ref) => {
      try {
        const data = await requestJson<{
          type?: string;
          encoding?: string;
          content?: string;
        }>(`contents/${filePath}?ref=${encodeURIComponent(ref)}`);
        if (
          data.type !== "file" ||
          data.encoding !== "base64" ||
          typeof data.content !== "string"
        ) {
          return null;
        }
        return Buffer.from(data.content.replace(/\s/g, ""), "base64").toString("utf8");
      } catch (error) {
        if (error instanceof GitHubApiError && error.status === 404) return null;
        throw error;
      }
    },
    getIssue: (issue) => requestJson<TaskIssueSummary>(`issues/${issue}`),
    listChangedFiles: async (pr) => {
      const files = await paged<{ filename: string }>(`pulls/${pr}/files`);
      return files.map((file) => file.filename);
    },
    getRun: (runId) => requestJson<CiRunSummary>(`actions/runs/${runId}`),
    listRunsForHead: async (sha) => {
      const data = await requestJson<{ workflow_runs: CiRunSummary[] }>(
        `actions/workflows/ci.yml/runs?event=pull_request&head_sha=${sha}&per_page=100`,
      );
      return data.workflow_runs;
    },
    listArtifacts: async (runId) => {
      const artifacts: ArtifactSummary[] = [];
      for (let page = 1; page <= 20; page += 1) {
        const data = await requestJson<{ artifacts: ArtifactSummary[] }>(
          `actions/runs/${runId}/artifacts?per_page=100&page=${page}`,
        );
        artifacts.push(...data.artifacts);
        if (data.artifacts.length < 100) break;
      }
      return artifacts;
    },
    downloadArtifactZip: async (artifactId) => {
      const response = await request(`actions/artifacts/${artifactId}/zip`, {
        kind: "read",
        accept: "application/zip",
      });
      return new Uint8Array(await response.arrayBuffer());
    },
    postReview: async (pr, payload) => {
      await request(`pulls/${pr}/reviews`, {
        kind: "write",
        method: "POST",
        body: JSON.stringify({
          commit_id: payload.commitId,
          event: payload.event,
          body: payload.body,
        }),
      });
    },
    postComment: async (pr, body) => {
      await request(`issues/${pr}/comments`, {
        kind: "write",
        method: "POST",
        body: JSON.stringify({ body }),
      });
    },
  };
}

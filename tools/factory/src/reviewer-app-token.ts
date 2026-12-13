import { createAppJwt } from "./blueprint-executor.ts";
import { GitHubApiError, type FetchLike } from "./reviewer-github.ts";

const API_BASE = "https://api.github.com";

function defaultFetch(
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
): ReturnType<FetchLike> {
  return fetch(url, init);
}

export interface MintTokenInput {
  clientId: string;
  privateKey: string;
  repo: string;
  fetchFn?: FetchLike;
  nowFn?: () => number;
  permissions?: Record<string, string>;
}

// Mints a read-scoped GitHub App installation token for one repository.
export async function mintInstallationToken(input: MintTokenInput): Promise<string> {
  const fetchFn = input.fetchFn ?? defaultFetch;
  const nowSeconds = Math.floor((input.nowFn ?? Date.now)() / 1000);
  const privateKey = input.privateKey.includes("\\n")
    ? input.privateKey.replaceAll("\\n", "\n")
    : input.privateKey;
  const jwt = createAppJwt(input.clientId, privateKey, nowSeconds);
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${jwt}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const installationResponse = await fetchFn(`${API_BASE}/repos/${input.repo}/installation`, {
    headers,
  });
  if (!installationResponse.ok) {
    throw new GitHubApiError(installationResponse.status, "read installation");
  }
  const installation = (await installationResponse.json()) as { id?: number };
  if (!installation.id) throw new Error("GitHub App installation response has no id");
  const repoName = input.repo.split("/").pop() ?? input.repo;
  const tokenResponse = await fetchFn(
    `${API_BASE}/app/installations/${installation.id}/access_tokens`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        repositories: [repoName],
        permissions: input.permissions ?? {
          contents: "read",
          "pull-requests": "read",
          actions: "read",
        },
      }),
    },
  );
  if (!tokenResponse.ok) {
    throw new GitHubApiError(tokenResponse.status, "mint installation token");
  }
  const minted = (await tokenResponse.json()) as { token?: string };
  if (!minted.token) throw new Error("GitHub App token response has no token");
  return minted.token;
}

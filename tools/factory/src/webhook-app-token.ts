import { createAppJwt, type FetchFn } from "./blueprint-executor.ts";

export type { FetchFn } from "./blueprint-executor.ts";

export interface MintInstallationTokenOptions {
  clientId?: string | undefined;
  privateKey?: string | undefined;
  repository?: string | undefined;
  fetchFn?: FetchFn | undefined;
  now?: (() => number) | undefined;
}

function required(value: string | undefined, envName: string): string {
  if (!value) {
    throw new Error(`${envName} is required to mint a GitHub App installation token`);
  }
  return value;
}

/**
 * Mints a short-lived GitHub App installation token for one repository.
 * Reads `APP_CLIENT_ID`, `APP_PRIVATE_KEY` and `GITHUB_REPOSITORY` from the
 * environment unless overridden. The token itself is never logged.
 */
export async function mintInstallationToken(
  options: MintInstallationTokenOptions = {},
): Promise<string> {
  const clientId = required(options.clientId ?? process.env.APP_CLIENT_ID, "APP_CLIENT_ID");
  const privateKeyRaw = required(
    options.privateKey ?? process.env.APP_PRIVATE_KEY,
    "APP_PRIVATE_KEY",
  );
  const privateKey = privateKeyRaw.includes("\\n")
    ? privateKeyRaw.replaceAll("\\n", "\n")
    : privateKeyRaw;
  const repository =
    options.repository ?? process.env.GITHUB_REPOSITORY ?? "Park-Hip/fanplay-studio";
  const fetchFn =
    options.fetchFn ??
    ((url, init) =>
      fetch(url, init).then((response) => ({
        ok: response.ok,
        status: response.status,
        json: () => response.json(),
      })));
  const nowSeconds = Math.floor((options.now ?? Date.now)() / 1000);
  const jwt = createAppJwt(clientId, privateKey, nowSeconds);
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${jwt}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const installationResponse = await fetchFn(
    `https://api.github.com/repos/${repository}/installation`,
    {
      headers,
    },
  );
  if (!installationResponse.ok) {
    throw new Error(
      `cannot read GitHub App installation for ${repository} (HTTP ${installationResponse.status})`,
    );
  }
  const installation = (await installationResponse.json()) as { id?: number };
  if (!installation.id) throw new Error("GitHub App installation response has no id");
  const repoName = repository.split("/").pop() ?? repository;
  const tokenResponse = await fetchFn(
    `https://api.github.com/app/installations/${installation.id}/access_tokens`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({
        repositories: [repoName],
        permissions: {
          contents: "read",
          actions: "read",
          issues: "read",
          "pull-requests": "read",
        },
      }),
    },
  );
  if (!tokenResponse.ok) {
    throw new Error(`cannot mint GitHub App token (HTTP ${tokenResponse.status})`);
  }
  const minted = (await tokenResponse.json()) as { token?: string };
  if (!minted.token) throw new Error("GitHub App token response has no token");
  return minted.token;
}

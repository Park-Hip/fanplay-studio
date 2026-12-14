import { createSign } from "node:crypto";

/** Minimal fetch surface this module needs, so tests can inject a fake. */
export type GitHubFetchFn = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

/** Mints a GitHub App JWT (RS256) for exchanging into an installation token. */
export function createAppJwt(clientId: string, privateKeyPem: string, nowSeconds: number): string {
  const encode = (input: string | Buffer): string => Buffer.from(input).toString("base64url");
  const header = encode(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const payload = encode(
    JSON.stringify({ iss: clientId, iat: nowSeconds - 60, exp: nowSeconds + 600 }),
  );
  const signingInput = `${header}.${payload}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  const signature = signer.sign(privateKeyPem).toString("base64url");
  return `${signingInput}.${signature}`;
}

/** Env values often carry a literal "\\n" instead of real newlines; undo that here. */
export function normalizePrivateKey(raw: string): string {
  return raw.includes("\\n") ? raw.replaceAll("\\n", "\n") : raw;
}

export interface MintInstallationTokenOptions {
  clientId: string;
  privateKey: string;
  ownerRepo: string;
  permissions: Record<string, string>;
  fetchFn?: GitHubFetchFn;
  nowFn?: () => number;
}

export interface MintedAppToken {
  token: string;
  expiresAtMs: number;
}

function required(value: string, envName: string): string {
  if (!value) {
    throw new Error(`${envName} is required to mint a GitHub App installation token`);
  }
  return value;
}

/**
 * Exchanges the App JWT for an installation token scoped to one repository.
 * Callers pass the exact permissions they need; nothing is widened here.
 * This is the only minting path for App tokens; callers must never print the token.
 */
export async function mintInstallationToken(
  options: MintInstallationTokenOptions,
): Promise<MintedAppToken> {
  for (const key of Object.keys(options.permissions)) {
    if (key.includes("-")) {
      throw new Error(`GitHub App permission names use underscores, got "${key}"`);
    }
  }
  const clientId = required(options.clientId, "APP_CLIENT_ID");
  const privateKey = required(options.privateKey, "APP_PRIVATE_KEY");
  const ownerRepo = required(options.ownerRepo, "GITHUB_REPOSITORY");
  const nowFn = options.nowFn ?? Date.now;
  const jwt = createAppJwt(clientId, normalizePrivateKey(privateKey), Math.floor(nowFn() / 1000));
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${jwt}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const fetchFn: GitHubFetchFn =
    options.fetchFn ??
    ((url, init) =>
      fetch(url, init).then((response) => ({
        ok: response.ok,
        status: response.status,
        json: () => response.json(),
      })));
  const installationResponse = await fetchFn(
    `https://api.github.com/repos/${ownerRepo}/installation`,
    { headers },
  );
  if (!installationResponse.ok) {
    throw new Error(
      `cannot read GitHub App installation for ${ownerRepo} (HTTP ${installationResponse.status})`,
    );
  }
  const installation = (await installationResponse.json()) as { id?: number };
  if (!installation.id) throw new Error("GitHub App installation response has no id");
  const repoName = ownerRepo.split("/").pop() ?? ownerRepo;
  const tokenResponse = await fetchFn(
    `https://api.github.com/app/installations/${installation.id}/access_tokens`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ repositories: [repoName], permissions: options.permissions }),
    },
  );
  if (!tokenResponse.ok) {
    throw new Error(`cannot mint GitHub App token (HTTP ${tokenResponse.status})`);
  }
  const minted = (await tokenResponse.json()) as { token?: string; expires_at?: string };
  if (!minted.token) throw new Error("GitHub App token response has no token");
  const expiresAtMs = minted.expires_at ? Date.parse(minted.expires_at) : nowFn() + 3_600_000;
  return { token: minted.token, expiresAtMs };
}

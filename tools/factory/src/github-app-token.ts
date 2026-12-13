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

export interface MintAppTokenOptions {
  clientId: string;
  privateKey: string;
  ownerRepo: string;
  fetchFn?: GitHubFetchFn;
  nowFn?: () => number;
  permissions?: Record<string, string>;
}

export interface MintedAppToken {
  token: string;
  expiresAtMs: number;
}

/**
 * Exchanges the App JWT for an installation token scoped to one repository.
 * This is the only minting path for App tokens; callers must never print the token.
 */
export async function mintGitHubAppToken(options: MintAppTokenOptions): Promise<MintedAppToken> {
  const nowFn = options.nowFn ?? Date.now;
  const permissions = options.permissions ?? { contents: "write", "pull-requests": "write" };
  const jwt = createAppJwt(
    options.clientId,
    normalizePrivateKey(options.privateKey),
    Math.floor(nowFn() / 1000),
  );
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
    `https://api.github.com/repos/${options.ownerRepo}/installation`,
    { headers },
  );
  if (!installationResponse.ok) {
    throw new Error(
      `cannot read GitHub App installation for ${options.ownerRepo} (HTTP ${installationResponse.status})`,
    );
  }
  const installation = (await installationResponse.json()) as { id?: number };
  if (!installation.id) throw new Error("GitHub App installation response has no id");
  const repoName = options.ownerRepo.split("/").pop() ?? options.ownerRepo;
  const tokenResponse = await fetchFn(
    `https://api.github.com/app/installations/${installation.id}/access_tokens`,
    {
      method: "POST",
      headers,
      body: JSON.stringify({ repositories: [repoName], permissions }),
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

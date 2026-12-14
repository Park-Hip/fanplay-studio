import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { mintInstallationToken, type GitHubFetchFn } from "./github-app-token.ts";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

interface RecordedFetch {
  url: string;
  method?: string | undefined;
  body?: string | undefined;
  authorization?: string | undefined;
}

function recordingFetch(calls: RecordedFetch[]): GitHubFetchFn {
  return (url, init) => {
    calls.push({
      url,
      method: init?.method,
      body: init?.body,
      authorization: init?.headers?.Authorization,
    });
    if (url.endsWith("/installation")) {
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ id: 777 }) });
    }
    return Promise.resolve({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ token: "ghs_test_token" }),
    });
  };
}

describe("mintInstallationToken", () => {
  it("exchanges an App JWT for a repository installation token", async () => {
    const calls: RecordedFetch[] = [];
    const minted = await mintInstallationToken({
      clientId: "Iv23testclient",
      privateKey: privatePem,
      ownerRepo: "Park-Hip/fanplay-studio",
      permissions: {
        contents: "read",
        actions: "read",
        issues: "read",
        pull_requests: "read",
      },
      fetchFn: recordingFetch(calls),
      nowFn: () => 1_700_000_000_000,
    });
    expect(minted.token).toBe("ghs_test_token");
    expect(calls).toHaveLength(2);
    expect(calls[0]?.url).toBe("https://api.github.com/repos/Park-Hip/fanplay-studio/installation");
    expect(calls[0]?.authorization).toMatch(/^Bearer .+\..+\..+$/);
    expect(calls[1]?.url).toBe("https://api.github.com/app/installations/777/access_tokens");
    expect(calls[1]?.method).toBe("POST");
    expect(JSON.parse(calls[1]?.body ?? "{}") as Record<string, unknown>).toMatchObject({
      repositories: ["fanplay-studio"],
      permissions: {
        contents: "read",
        actions: "read",
        issues: "read",
        pull_requests: "read",
      },
    });
  });

  it("exchanges an app JWT for a read-scoped installation token", async () => {
    const { privateKey: reviewerKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = reviewerKey.export({ type: "pkcs8", format: "pem" }).toString();
    const calls: RecordedFetch[] = [];
    const fetchFn: GitHubFetchFn = (url, init) => {
      calls.push({
        url,
        method: init?.method,
        body: init?.body,
        authorization: init?.headers?.Authorization,
      });
      if (url.includes("/access_tokens")) {
        return Promise.resolve({
          ok: true,
          status: 201,
          json: () => Promise.resolve({ token: "minted-token" }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ id: 7 }) });
    };
    const minted = await mintInstallationToken({
      clientId: "Iv23test",
      privateKey: pem,
      ownerRepo: "Park-Hip/fanplay-studio",
      permissions: { contents: "read", pull_requests: "read", actions: "read" },
      fetchFn,
      nowFn: () => 1_700_000_000_000,
    });
    expect(minted.token).toBe("minted-token");
    expect(calls).toHaveLength(2);
    expect(calls[0]?.authorization).toMatch(/^Bearer eyJ/);
    const body = JSON.parse(calls[1]?.body ?? "{}") as {
      repositories?: string[];
      permissions?: Record<string, string>;
    };
    expect(body.repositories).toEqual(["fanplay-studio"]);
    expect(body.permissions?.actions).toBe("read");
    expect(body.permissions?.contents).toBe("read");
    expect(body.permissions?.pull_requests).toBe("read");
  });

  it("passes the requested write permissions through unchanged", async () => {
    const calls: RecordedFetch[] = [];
    const minted = await mintInstallationToken({
      clientId: "Iv23testclient",
      privateKey: privatePem,
      ownerRepo: "Park-Hip/fanplay-studio",
      permissions: { contents: "write", issues: "write" },
      fetchFn: recordingFetch(calls),
      nowFn: () => 1_700_000_000_000,
    });
    expect(minted.token).toBe("ghs_test_token");
    const body = JSON.parse(calls[1]?.body ?? "{}") as {
      permissions?: Record<string, string>;
    };
    expect(body.permissions).toEqual({ contents: "write", issues: "write" });
  });

  it("rejects hyphenated permission names before any fetch", async () => {
    const calls: RecordedFetch[] = [];
    await expect(
      mintInstallationToken({
        clientId: "Iv23testclient",
        privateKey: privatePem,
        ownerRepo: "Park-Hip/fanplay-studio",
        permissions: { "pull-requests": "write" },
        fetchFn: recordingFetch(calls),
        nowFn: () => 1_700_000_000_000,
      }),
    ).rejects.toThrow('GitHub App permission names use underscores, got "pull-requests"');
    expect(calls).toHaveLength(0);
  });

  it("fails without credentials and never puts the key in the error", async () => {
    await expect(
      mintInstallationToken({
        clientId: "",
        privateKey: privatePem,
        ownerRepo: "Park-Hip/fanplay-studio",
        permissions: { contents: "read" },
        fetchFn: () => Promise.reject(new Error("unused")),
      }),
    ).rejects.toThrow(/APP_CLIENT_ID/);
  });
});

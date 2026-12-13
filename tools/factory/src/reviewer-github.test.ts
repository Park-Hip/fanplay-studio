import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { mintInstallationToken } from "./reviewer-app-token.ts";
import { createGitHubClient, type FetchLike, type FetchResponseLike } from "./reviewer-github.ts";
import { TEST_SHA } from "./reviewer-test-fakes.ts";

interface SeenCall {
  url: string;
  init?: { method?: string; headers?: Record<string, string>; body?: string };
}

function jsonResponse(value: unknown, status = 200): FetchResponseLike {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(value),
    text: () => Promise.resolve(JSON.stringify(value)),
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
  };
}

function textResponse(text: string): FetchResponseLike {
  return {
    ok: true,
    status: 200,
    json: () => Promise.reject(new Error("not json")),
    text: () => Promise.resolve(text),
    arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)),
  };
}

function recordingFetch(handler: (call: SeenCall) => FetchResponseLike): {
  fetchFn: FetchLike;
  calls: SeenCall[];
} {
  const calls: SeenCall[] = [];
  const fetchFn: FetchLike = (url, init) => {
    const call: SeenCall = init === undefined ? { url } : { url, init };
    calls.push(call);
    return Promise.resolve(handler(call));
  };
  return { fetchFn, calls };
}

describe("createGitHubClient", () => {
  it("reads the diff with the diff Accept header and the read token", async () => {
    const { fetchFn, calls } = recordingFetch(() => textResponse("diff body"));
    const client = createGitHubClient({
      repo: "Park-Hip/fanplay-studio",
      readToken: "read-token",
      writeToken: "write-token",
      fetchFn,
    });
    await expect(client.getDiff(5)).resolves.toBe("diff body");
    expect(calls[0]?.url).toContain("/repos/Park-Hip/fanplay-studio/pulls/5");
    expect(calls[0]?.init?.headers?.Accept).toBe("application/vnd.github.diff");
    expect(calls[0]?.init?.headers?.Authorization).toBe("Bearer read-token");
  });

  it("unwraps the artifacts list response", async () => {
    const { fetchFn, calls } = recordingFetch(() =>
      jsonResponse({ total_count: 1, artifacts: [{ id: 99, name: "e2e-evidence" }] }),
    );
    const client = createGitHubClient({
      repo: "Park-Hip/fanplay-studio",
      readToken: "read-token",
      writeToken: "write-token",
      fetchFn,
    });
    await expect(client.listArtifacts(4242)).resolves.toEqual([{ id: 99, name: "e2e-evidence" }]);
    expect(calls[0]?.url).toContain("/actions/runs/4242/artifacts");
  });

  it("lists issue comments with the read token, paginated", async () => {
    const comments = [{ user: { login: "parkhip-bot-junior" }, body: "error" }];
    const { fetchFn, calls } = recordingFetch(() => jsonResponse(comments));
    const client = createGitHubClient({
      repo: "Park-Hip/fanplay-studio",
      readToken: "read-token",
      writeToken: "write-token",
      fetchFn,
    });
    await expect(client.listComments(5)).resolves.toEqual(comments);
    expect(calls[0]?.url).toContain("/repos/Park-Hip/fanplay-studio/issues/5/comments");
    expect(calls[0]?.url).toContain("per_page=100&page=1");
    expect(calls[0]?.init?.headers?.Authorization).toBe("Bearer read-token");
  });

  it("posts reviews with the write token and the exact payload", async () => {
    const { fetchFn, calls } = recordingFetch(() => jsonResponse({ id: 1 }, 201));
    const client = createGitHubClient({
      repo: "Park-Hip/fanplay-studio",
      readToken: "read-token",
      writeToken: "write-token",
      fetchFn,
    });
    await client.postReview(5, { commitId: TEST_SHA, event: "APPROVE", body: "ok" });
    expect(calls[0]?.init?.method).toBe("POST");
    expect(calls[0]?.init?.headers?.Authorization).toBe("Bearer write-token");
    expect(JSON.parse(calls[0]?.init?.body ?? "{}") as unknown).toEqual({
      commit_id: TEST_SHA,
      event: "APPROVE",
      body: "ok",
    });
  });

  it("decodes base64 file contents and maps 404 to null", async () => {
    const encoded = Buffer.from("# BRIEF", "utf8").toString("base64");
    const found = recordingFetch(() =>
      jsonResponse({ type: "file", encoding: "base64", content: encoded }),
    );
    const client = createGitHubClient({
      repo: "Park-Hip/fanplay-studio",
      readToken: "read-token",
      writeToken: "write-token",
      fetchFn: found.fetchFn,
    });
    await expect(client.getFileAtSha("games/test-game/BRIEF.md", TEST_SHA)).resolves.toBe(
      "# BRIEF",
    );
    const missing = recordingFetch(() => jsonResponse({ message: "Not Found" }, 404));
    const client2 = createGitHubClient({
      repo: "Park-Hip/fanplay-studio",
      readToken: "read-token",
      writeToken: "write-token",
      fetchFn: missing.fetchFn,
    });
    await expect(client2.getFileAtSha("games/test-game/BRIEF.md", TEST_SHA)).resolves.toBeNull();
  });
});

describe("mintInstallationToken", () => {
  it("exchanges an app JWT for a read-scoped installation token", async () => {
    const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
    const { fetchFn, calls } = recordingFetch((call) =>
      call.url.includes("/access_tokens")
        ? jsonResponse({ token: "minted-token" }, 201)
        : jsonResponse({ id: 7 }),
    );
    const token = await mintInstallationToken({
      clientId: "Iv23test",
      privateKey: pem,
      repo: "Park-Hip/fanplay-studio",
      fetchFn,
      nowFn: () => 1_700_000_000_000,
    });
    expect(token).toBe("minted-token");
    expect(calls).toHaveLength(2);
    expect(calls[0]?.init?.headers?.Authorization).toMatch(/^Bearer eyJ/);
    const body = JSON.parse(calls[1]?.init?.body ?? "{}") as {
      repositories?: string[];
      permissions?: Record<string, string>;
    };
    expect(body.repositories).toEqual(["fanplay-studio"]);
    expect(body.permissions?.actions).toBe("read");
    expect(body.permissions?.contents).toBe("read");
  });
});

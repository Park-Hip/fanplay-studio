import { generateKeyPairSync } from "node:crypto";
import { describe, expect, it } from "vitest";
import { mintInstallationToken, type FetchFn } from "./webhook-app-token.ts";
import { HttpReconcileClient } from "./webhook-github.ts";

const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

interface RecordedFetch {
  url: string;
  method?: string | undefined;
  body?: string | undefined;
  authorization?: string | undefined;
}

describe("mintInstallationToken", () => {
  it("exchanges an App JWT for a repository installation token", async () => {
    const calls: RecordedFetch[] = [];
    const fetchFn: FetchFn = (url, init) => {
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
    const token = await mintInstallationToken({
      clientId: "Iv23testclient",
      privateKey: privatePem,
      repository: "Park-Hip/fanplay-studio",
      fetchFn,
      now: () => 1_700_000_000_000,
    });
    expect(token).toBe("ghs_test_token");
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
        "pull-requests": "read",
      },
    });
  });

  it("fails without credentials and never puts the key in the error", async () => {
    await expect(
      mintInstallationToken({
        clientId: "",
        privateKey: privatePem,
        fetchFn: () => Promise.reject(new Error("unused")),
      }),
    ).rejects.toThrow(/APP_CLIENT_ID/);
  });
});

describe("HttpReconcileClient", () => {
  it("maps issues, comments, events, pulls, runs, and reviews from the REST API", async () => {
    const urls: string[] = [];
    const fetchFn: FetchFn = (url) => {
      urls.push(url);
      if (url.includes("/issues/12/comments")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve([
              { id: 4242, user: { login: "fanplay-studio-app[bot]" }, body: "state" },
            ]),
        });
      }
      if (url.includes("/issues/12/events")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve([
              { event: "labeled", label: { name: "idea" }, actor: { login: "parkhip" } },
            ]),
        });
      }
      if (url.includes("/issues?")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve([{ number: 12 }, { number: 13, pull_request: { url: "x" } }]),
        });
      }
      if (url.includes("/pulls/101/reviews")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () => Promise.resolve([{ user: { login: "parkhip-bot-junior" }, body: "ok" }]),
        });
      }
      if (url.includes("/pulls?")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve([
              {
                number: 101,
                base: { ref: "game/demo-game" },
                head: { ref: "issue/7-demo-game", sha: "abc" },
              },
            ]),
        });
      }
      if (url.includes("/actions/workflows/ci.yml/runs")) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              workflow_runs: [
                {
                  id: 77,
                  status: "completed",
                  conclusion: "success",
                  head_sha: "abc",
                  head_branch: "issue/7-demo-game",
                  html_url: "https://example.invalid/77",
                },
              ],
            }),
        });
      }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve([]) });
    };
    const client = new HttpReconcileClient({
      token: "tok",
      repository: "Park-Hip/fanplay-studio",
      fetchFn,
    });
    expect(await client.listOpenIdeaIssues()).toEqual([{ number: 12 }]);
    expect(await client.listIssueComments(12)).toEqual([
      { id: 4242, authorLogin: "fanplay-studio-app[bot]", body: "state" },
    ]);
    expect(await client.listIssueEvents(12)).toEqual([
      { event: "labeled", labelName: "idea", actorLogin: "parkhip" },
    ]);
    expect(await client.listOpenPullRequests()).toEqual([
      { number: 101, baseRef: "game/demo-game", headRef: "issue/7-demo-game", headSha: "abc" },
    ]);
    expect(await client.listPullReviews(101)).toEqual([
      { authorLogin: "parkhip-bot-junior", body: "ok" },
    ]);
    const runs = await client.listCiRuns("abc", "issue/7-demo-game");
    expect(runs[0]).toMatchObject({ id: 77, conclusion: "success", head_sha: "abc" });
    expect(urls.join("\n")).not.toContain("tok");
  });
});

import { describe, expect, it } from "vitest";
import {
  readReviewerTokenFacts,
  REVIEWER_LOGIN,
  reviewerTokenProblem,
  runPreflight,
  type ReviewerTokenFacts,
} from "./idea-preflight.ts";

const READY: ReviewerTokenFacts = {
  login: REVIEWER_LOGIN,
  scopes: "public_repo, read:org",
  permission: "write",
  repoPrivate: false,
};

describe("reviewerTokenProblem", () => {
  it("accepts a classic token of the reviewer with public_repo on a public repo", () => {
    expect(reviewerTokenProblem(READY)).toBeUndefined();
    expect(reviewerTokenProblem({ ...READY, scopes: "repo", repoPrivate: true })).toBeUndefined();
  });

  it("names a fine-grained token, which sends no scopes header", () => {
    expect(reviewerTokenProblem({ ...READY, scopes: null })).toContain("not a classic PAT");
  });

  it("rejects a token of another account, a missing scope or a read-only collaborator", () => {
    expect(reviewerTokenProblem({ ...READY, login: "Park-Hip" })).toContain("belongs to Park-Hip");
    expect(reviewerTokenProblem({ ...READY, scopes: "gist" })).toContain("public_repo scope");
    expect(reviewerTokenProblem({ ...READY, repoPrivate: true })).toContain("repo scope");
    expect(reviewerTokenProblem({ ...READY, permission: "read" })).toContain("has read permission");
  });
});

describe("readReviewerTokenFacts", () => {
  const respond = (body: unknown, init: ResponseInit = {}) =>
    new Response(JSON.stringify(body), init);

  it("reads the login, scopes header, repo visibility and collaborator permission", async () => {
    const seen: string[] = [];
    const facts = await readReviewerTokenFacts("t", "o/r", (url) => {
      seen.push(url);
      if (url.endsWith("/user")) {
        return Promise.resolve(
          respond({ login: REVIEWER_LOGIN }, { headers: { "X-OAuth-Scopes": "public_repo" } }),
        );
      }
      if (url.endsWith("/permission")) return Promise.resolve(respond({ permission: "write" }));
      return Promise.resolve(respond({ private: false }));
    });

    expect(facts).toEqual({ ...READY, scopes: "public_repo" });
    expect(seen).toEqual([
      "https://api.github.com/user",
      "https://api.github.com/repos/o/r",
      `https://api.github.com/repos/o/r/collaborators/${REVIEWER_LOGIN}/permission`,
    ]);
  });

  it("reports a rejected token", async () => {
    const facts = await readReviewerTokenFacts("bad", "o/r", () =>
      Promise.resolve(respond({ message: "Bad credentials" }, { status: 401 })),
    );
    expect(facts).toBe("GitHub rejected REVIEWER_GH_TOKEN (HTTP 401)");
  });
});

describe("runPreflight", () => {
  it("returns one line per failed or throwing check and nothing for passing ones", async () => {
    const problems = await runPreflight([
      { name: "ok", run: () => Promise.resolve(undefined) },
      { name: "token", run: () => Promise.resolve("expired") },
      { name: "site", run: () => Promise.reject(new Error("fetch failed")) },
    ]);
    expect(problems).toEqual(["token: expired", "site: fetch failed"]);
  });
});

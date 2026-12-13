import { describe, expect, it } from "vitest";
import type { WorkflowRun } from "./game-pr.ts";
import type { WebhookJob } from "./webhook-events.ts";
import type { ReconcileClient } from "./webhook-github.ts";
import {
  formatStateComment,
  reviewMarker,
  type LuotState,
  type LuotStatus,
} from "./pipeline-contract.ts";
import { reconcileOpenWork } from "./webhook-reconcile.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";
const SHA2 = "fedcba9876543210fedcba9876543210fedcba98";

function ciRun(overrides: Partial<WorkflowRun> = {}): WorkflowRun {
  return {
    id: 555,
    status: "completed",
    conclusion: "success",
    head_sha: SHA,
    head_branch: "issue/7-demo-game",
    html_url: "https://example.invalid/run/555",
    ...overrides,
  };
}

function stateComment(
  idea: number,
  status: LuotStatus,
  authorLogin = "fanplay-studio-app[bot]",
  id = 1,
): { id: number; authorLogin: string; body: string } {
  const state: LuotState = {
    version: 1,
    idea,
    slug: "demo-game",
    luot: 1,
    status,
    luotStartedAt: "2026-12-13T00:00:00.000Z",
    tasks: [],
    handledCommentIds: [],
  };
  return { id, authorLogin, body: formatStateComment(state) };
}

class FakeClient implements ReconcileClient {
  issues: { number: number }[] = [];
  comments = new Map<number, { id: number; authorLogin: string; body: string }[]>();
  events = new Map<
    number,
    { event: string; labelName: string | null; actorLogin: string | null }[]
  >();
  pulls: { number: number; baseRef: string; headRef: string; headSha: string }[] = [];
  runs = new Map<string, WorkflowRun[]>();
  reviews = new Map<number, { authorLogin: string; body: string }[]>();

  listOpenIdeaIssues() {
    return Promise.resolve(this.issues);
  }
  listIssueComments(issue: number) {
    return Promise.resolve(this.comments.get(issue) ?? []);
  }
  listIssueEvents(issue: number) {
    return Promise.resolve(this.events.get(issue) ?? []);
  }
  listOpenPullRequests() {
    return Promise.resolve(this.pulls);
  }
  listCiRuns(headSha: string, headRef: string) {
    return Promise.resolve(this.runs.get(`${headRef}@${headSha}`) ?? []);
  }
  listPullReviews(pr: number) {
    return Promise.resolve(this.reviews.get(pr) ?? []);
  }
}

function setup(): { client: FakeClient; jobs: WebhookJob[] } {
  const client = new FakeClient();
  client.issues = [{ number: 11 }, { number: 12 }, { number: 13 }];
  client.comments.set(11, [stateComment(11, "building")]);
  client.events.set(12, [
    { event: "labeled", labelName: "idea", actorLogin: "first-labeler" },
    { event: "labeled", labelName: "other", actorLogin: "someone" },
    { event: "labeled", labelName: "idea", actorLogin: "parkhip" },
  ]);
  client.pulls = [
    { number: 101, baseRef: "game/demo-game", headRef: "issue/7-demo-game", headSha: SHA },
    { number: 102, baseRef: "game/demo-game", headRef: "issue/8-demo-game", headSha: SHA2 },
    { number: 103, baseRef: "main", headRef: "issue/9-demo-game", headSha: SHA },
    { number: 104, baseRef: "game/demo-game", headRef: "sync/thing", headSha: SHA },
  ];
  client.runs.set(`issue/7-demo-game@${SHA}`, [ciRun({ id: 1, conclusion: "failure" }), ciRun()]);
  client.runs.set(`issue/8-demo-game@${SHA2}`, [
    ciRun({ head_sha: SHA2, head_branch: "issue/8-demo-game", conclusion: "failure" }),
  ]);
  client.reviews.set(101, [{ authorLogin: "parkhip-bot-junior", body: reviewMarker(SHA) }]);
  return { client, jobs: [] };
}

describe("reconcileOpenWork", () => {
  it("enqueues unplanned ideas with the latest idea label actor and skips planned ones", async () => {
    const { client, jobs } = setup();
    const queued = await reconcileOpenWork({
      client,
      appSlug: "fanplay-studio-app",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(queued).toEqual(jobs);
    expect(jobs).toContainEqual({ kind: "plan", idea: 12, sender: "parkhip" });
    expect(jobs.some((job) => job.kind === "plan" && job.idea === 11)).toBe(false);
    expect(jobs.some((job) => job.kind === "plan" && job.idea === 13)).toBe(false);
  });

  it("enqueues a plan job for an idea still in planning", async () => {
    const { client, jobs } = setup();
    client.comments.set(12, [stateComment(12, "planning")]);
    await reconcileOpenWork({
      client,
      appSlug: "fanplay-studio-app",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(jobs).toContainEqual({ kind: "plan", idea: 12, sender: "parkhip" });
  });

  it("does not enqueue plan jobs for building or stopped ideas", async () => {
    const { client, jobs } = setup();
    client.comments.set(12, [stateComment(12, "building")]);
    client.comments.set(13, [stateComment(13, "stopped")]);
    client.events.set(13, [{ event: "labeled", labelName: "idea", actorLogin: "parkhip" }]);
    await reconcileOpenWork({
      client,
      appSlug: "fanplay-studio-app",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(jobs.some((job) => job.kind === "plan")).toBe(false);
  });

  it("enqueues a plan job when the only state comment is from another login", async () => {
    const { client, jobs } = setup();
    client.comments.set(12, [stateComment(12, "building", "mallory")]);
    await reconcileOpenWork({
      client,
      appSlug: "fanplay-studio-app",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(jobs).toContainEqual({ kind: "plan", idea: 12, sender: "parkhip" });
  });

  it("enqueues review only for green game PRs with no reviewer marker on the head SHA", async () => {
    const { client, jobs } = setup();
    client.reviews.set(101, []);
    await reconcileOpenWork({
      client,
      appSlug: "fanplay-studio-app",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(jobs).toContainEqual({ kind: "review", pr: 101 });
    expect(jobs.some((job) => job.kind === "review" && job.pr === 102)).toBe(false);
    expect(jobs.some((job) => job.kind === "review" && job.pr === 103)).toBe(false);
    expect(jobs.some((job) => job.kind === "review" && job.pr === 104)).toBe(false);
  });

  it("does nothing for an already reviewed SHA", async () => {
    const { client, jobs } = setup();
    await reconcileOpenWork({
      client,
      appSlug: "fanplay-studio-app",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(jobs.some((job) => job.kind === "review" && job.pr === 101)).toBe(false);
  });

  it("skips idea work entirely when no app slug is configured", async () => {
    const { client, jobs } = setup();
    await reconcileOpenWork({
      client,
      appSlug: "",
      enqueue: (job) => {
        jobs.push(job);
        return true;
      },
      logger: () => undefined,
    });
    expect(jobs.some((job) => job.kind === "plan")).toBe(false);
  });
});

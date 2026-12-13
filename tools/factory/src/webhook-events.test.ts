import { describe, expect, it } from "vitest";
import { jobKey, mapWebhookEvent } from "./webhook-events.ts";

const SHA = "0123456789abcdef0123456789abcdef01234567";

function issuePayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    action: "labeled",
    label: { name: "idea" },
    issue: { number: 42 },
    sender: { login: "parkhip" },
    ...overrides,
  };
}

function workflowPayload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  const run: Record<string, unknown> = {
    name: "CI",
    event: "pull_request",
    conclusion: "success",
    head_branch: "issue/7-demo-game",
    head_sha: SHA,
    id: 98765,
    pull_requests: [{ number: 101 }],
    ...overrides,
  };
  return { action: "completed", workflow_run: run };
}

describe("mapWebhookEvent issues", () => {
  it("maps an idea label to a plan job with the sender login", () => {
    expect(mapWebhookEvent("issues", issuePayload())).toEqual({
      kind: "plan",
      idea: 42,
      sender: "parkhip",
    });
  });

  it("ignores other actions, labels, and malformed issues", () => {
    expect(mapWebhookEvent("issues", issuePayload({ action: "opened" }))).toBeNull();
    expect(mapWebhookEvent("issues", issuePayload({ label: { name: "revise" } }))).toBeNull();
    expect(mapWebhookEvent("issues", issuePayload({ issue: { number: 0 } }))).toBeNull();
    expect(mapWebhookEvent("issues", issuePayload({ sender: { login: "" } }))).toBeNull();
    expect(mapWebhookEvent("issues", null)).toBeNull();
    expect(mapWebhookEvent("issues", "idea")).toBeNull();
  });
});

describe("mapWebhookEvent workflow_run", () => {
  it("maps a green CI run on a task branch to a review job", () => {
    expect(mapWebhookEvent("workflow_run", workflowPayload())).toEqual({
      kind: "review",
      pr: 101,
      sha: SHA,
      runId: "98765",
    });
  });

  it("ignores failed CI, other workflows, and non-PR events", () => {
    expect(mapWebhookEvent("workflow_run", workflowPayload({ conclusion: "failure" }))).toBeNull();
    expect(mapWebhookEvent("workflow_run", workflowPayload({ conclusion: null }))).toBeNull();
    expect(mapWebhookEvent("workflow_run", workflowPayload({ name: "Policy" }))).toBeNull();
    expect(mapWebhookEvent("workflow_run", workflowPayload({ event: "push" }))).toBeNull();
    expect(
      mapWebhookEvent("workflow_run", { ...workflowPayload(), action: "in_progress" }),
    ).toBeNull();
  });

  it("ignores non-task branches and zero or two pull requests", () => {
    expect(mapWebhookEvent("workflow_run", workflowPayload({ head_branch: "main" }))).toBeNull();
    expect(
      mapWebhookEvent("workflow_run", workflowPayload({ head_branch: "issue/x-demo" })),
    ).toBeNull();
    expect(mapWebhookEvent("workflow_run", workflowPayload({ pull_requests: [] }))).toBeNull();
    expect(
      mapWebhookEvent(
        "workflow_run",
        workflowPayload({ pull_requests: [{ number: 1 }, { number: 2 }] }),
      ),
    ).toBeNull();
    expect(mapWebhookEvent("workflow_run", workflowPayload({ head_sha: "abc" }))).toBeNull();
  });

  it("ignores ping and unknown events", () => {
    expect(mapWebhookEvent("ping", { zen: "ok" })).toBeNull();
    expect(mapWebhookEvent("pull_request", workflowPayload())).toBeNull();
  });
});

describe("jobKey", () => {
  it("keys jobs by kind and identity", () => {
    expect(jobKey({ kind: "plan", idea: 3, sender: "a" })).toBe("plan:3");
    expect(jobKey({ kind: "plan", idea: 3, sender: "b" })).toBe("plan:3");
    expect(jobKey({ kind: "review", pr: 9, sha: SHA.toUpperCase(), runId: "1" })).toBe(
      `review:9:${SHA}`,
    );
    expect(jobKey({ kind: "review", pr: 9 })).toBe("review:9");
  });
});

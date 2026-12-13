import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { WebhookJob } from "./webhook-events.ts";
import { WebhookQueue } from "./webhook-queue.ts";
import { createWebhookServer } from "./webhook-server.ts";
import {
  DeliveryDeduplicator,
  computeHubSignature,
  verifyHubSignature,
} from "./webhook-signature.ts";

const SECRET = "test-webhook-secret";
const SHA = "0123456789abcdef0123456789abcdef01234567";
let server: ReturnType<typeof createWebhookServer> | undefined;
let queue: WebhookQueue | undefined;
let executed: WebhookJob[] = [];
let baseUrl = "";

beforeEach(async () => {
  executed = [];
  queue = new WebhookQueue((job) => {
    executed.push(job);
    return Promise.resolve(0);
  });
  server = createWebhookServer({ secret: SECRET, queue });
  const port = await server.listen(0);
  baseUrl = `http://127.0.0.1:${port}`;
});

afterEach(async () => {
  await queue?.shutdown(1000);
  await server?.close();
});

function send(
  body: string,
  headers: Record<string, string> = {},
  path = "/factory/github",
): Promise<Response> {
  return fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body,
  });
}

function signed(body: string, event: string, delivery: string): Record<string, string> {
  return {
    "X-Hub-Signature-256": computeHubSignature(SECRET, Buffer.from(body, "utf8")),
    "X-GitHub-Event": event,
    "X-GitHub-Delivery": delivery,
  };
}

const ideaBody = JSON.stringify({
  action: "labeled",
  label: { name: "idea" },
  issue: { number: 42 },
  sender: { login: "parkhip" },
});

describe("hub signature", () => {
  it("accepts a valid signature over the exact raw bytes", () => {
    const raw = Buffer.from(' { "b": 1,  "a": [1, 2] } ', "utf8");
    expect(verifyHubSignature(SECRET, raw, computeHubSignature(SECRET, raw))).toBe(true);
  });

  it("rejects invalid, tampered, malformed, and missing signatures", () => {
    const raw = Buffer.from('{"a":1}', "utf8");
    const good = computeHubSignature(SECRET, raw);
    expect(verifyHubSignature(SECRET, raw, good)).toBe(true);
    expect(verifyHubSignature(SECRET, Buffer.from('{"a":2}', "utf8"), good)).toBe(false);
    expect(verifyHubSignature("other-secret", raw, good)).toBe(false);
    expect(verifyHubSignature(SECRET, raw, "sha256=xyz")).toBe(false);
    expect(verifyHubSignature(SECRET, raw, undefined)).toBe(false);
    expect(verifyHubSignature(SECRET, raw, ["sha256=abc"])).toBe(false);
  });

  it("deduplicates delivery ids and evicts beyond capacity", () => {
    const dedup = new DeliveryDeduplicator(2);
    expect(dedup.remember("a")).toBe(true);
    expect(dedup.remember("a")).toBe(false);
    expect(dedup.remember(undefined)).toBe(true);
    expect(dedup.remember("b")).toBe(true);
    expect(dedup.remember("c")).toBe(true);
    expect(dedup.remember("a")).toBe(true);
  });
});

describe("webhook HTTP server", () => {
  it("returns 202 for a signed idea event and queues one plan job", async () => {
    const response = await send(ideaBody, signed(ideaBody, "issues", "delivery-1"));
    expect(response.status).toBe(202);
    await queue?.whenIdle();
    expect(executed).toEqual([{ kind: "plan", idea: 42, sender: "parkhip" }]);
  });

  it("signs over raw bytes, so respaced JSON with the original signature is rejected", async () => {
    const respaced = `{ "sender": {"login":"parkhip"}, "issue": {"number":42}, "label": {"name":"idea"}, "action":"labeled" }`;
    const headers = signed(ideaBody, "issues", "delivery-raw");
    const response = await send(respaced, headers);
    expect(response.status).toBe(401);
    expect(executed).toEqual([]);
  });

  it("rejects bad and missing signatures with 401 before queueing", async () => {
    const bad = await send(ideaBody, {
      "X-Hub-Signature-256": `sha256=${"0".repeat(64)}`,
      "X-GitHub-Event": "issues",
      "X-GitHub-Delivery": "delivery-bad",
    });
    expect(bad.status).toBe(401);
    const missing = await send(ideaBody, { "X-GitHub-Event": "issues" });
    expect(missing.status).toBe(401);
    await queue?.whenIdle();
    expect(executed).toEqual([]);
  });

  it("answers ping with 200 and ignores other signed events with 202", async () => {
    const pingBody = JSON.stringify({ zen: "ok" });
    expect((await send(pingBody, signed(pingBody, "ping", "delivery-ping"))).status).toBe(200);
    const otherBody = JSON.stringify({ action: "opened", issue: { number: 1 } });
    expect((await send(otherBody, signed(otherBody, "issues", "delivery-opened"))).status).toBe(
      202,
    );
    await queue?.whenIdle();
    expect(executed).toEqual([]);
  });

  it("queues a review job for a signed green workflow_run event", async () => {
    const body = JSON.stringify({
      action: "completed",
      workflow_run: {
        name: "CI",
        event: "pull_request",
        conclusion: "success",
        head_branch: "issue/7-demo-game",
        head_sha: SHA,
        id: 98765,
        pull_requests: [{ number: 101 }],
      },
    });
    expect((await send(body, signed(body, "workflow_run", "delivery-run"))).status).toBe(202);
    await queue?.whenIdle();
    expect(executed).toEqual([{ kind: "review", pr: 101, sha: SHA, runId: "98765" }]);
  });

  it("deduplicates a repeated delivery id", async () => {
    const headers = signed(ideaBody, "issues", "delivery-dup");
    expect((await send(ideaBody, headers)).status).toBe(202);
    expect((await send(ideaBody, headers)).status).toBe(202);
    await queue?.whenIdle();
    expect(executed).toHaveLength(1);
  });

  it("returns 404 for any other route or method", async () => {
    expect((await send(ideaBody, signed(ideaBody, "issues", "d-404"), "/nope")).status).toBe(404);
    const getResponse = await fetch(`${baseUrl}/factory/github`);
    expect(getResponse.status).toBe(404);
  });

  it("returns 400 for signed invalid JSON", async () => {
    const body = "not json";
    expect((await send(body, signed(body, "issues", "delivery-json"))).status).toBe(400);
  });

  it("returns 413 when the body exceeds the configured limit", async () => {
    const smallQueue = new WebhookQueue(() => Promise.resolve(0));
    const small = createWebhookServer({ secret: SECRET, queue: smallQueue, maxBodyBytes: 16 });
    const port = await small.listen(0);
    try {
      const body = JSON.stringify({ data: "x".repeat(100) });
      const response = await fetch(`http://127.0.0.1:${port}/factory/github`, {
        method: "POST",
        headers: {
          "X-Hub-Signature-256": computeHubSignature(SECRET, Buffer.from(body, "utf8")),
          "X-GitHub-Event": "ping",
          "X-GitHub-Delivery": "delivery-big",
        },
        body,
      });
      expect(response.status).toBe(413);
    } finally {
      await small.close();
      await smallQueue.shutdown(1000);
    }
  });
});

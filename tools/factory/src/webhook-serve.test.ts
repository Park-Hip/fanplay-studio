import { computeHubSignature } from "./webhook-signature.ts";
import { afterEach, describe, expect, it, vi } from "vitest";
import { startWebhookService, type RunningWebhookService } from "./webhook-serve.ts";

const SECRET = "serve-test-secret";
let service: RunningWebhookService | undefined;

afterEach(async () => {
  await service?.close();
  service = undefined;
  vi.restoreAllMocks();
});

describe("startWebhookService", () => {
  it("prints ready, serves ping, and skips reconciliation when minutes are 0", async () => {
    const logs: string[] = [];
    const reconcileNow = vi.fn(() => Promise.resolve());
    service = await startWebhookService({
      port: 0,
      secret: SECRET,
      reconcileMinutes: 0,
      reconcileNow,
      logger: (line) => logs.push(line),
      spawnCommand: () => Promise.resolve({ code: 0, timedOut: false, aborted: false }),
    });
    expect(logs).toContain("ready");
    expect(reconcileNow).not.toHaveBeenCalled();
    const body = JSON.stringify({ zen: "ok" });
    const response = await fetch(`http://127.0.0.1:${service.port}/factory/github`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Hub-Signature-256": computeHubSignature(SECRET, Buffer.from(body, "utf8")),
        "X-GitHub-Event": "ping",
        "X-GitHub-Delivery": "serve-ping-1",
      },
      body,
    });
    expect(response.status).toBe(200);
    await service.close();
  });

  it("reconciles once at start-up and on the injected interval", async () => {
    const reconcileNow = vi.fn(() => Promise.resolve());
    let intervalCallback: (() => void) | undefined;
    let intervalMs: number | undefined;
    const fakeSetInterval = (callback: () => void, ms?: number) => {
      intervalCallback = callback;
      intervalMs = ms;
      return { unref: () => undefined } as unknown as ReturnType<typeof setInterval>;
    };
    const fakeClearInterval = vi.fn();
    service = await startWebhookService({
      port: 0,
      secret: SECRET,
      reconcileMinutes: 15,
      reconcileNow,
      logger: () => undefined,
      spawnCommand: () => Promise.resolve({ code: 0, timedOut: false, aborted: false }),
      setIntervalFn: fakeSetInterval as unknown as typeof setInterval,
      clearIntervalFn: fakeClearInterval as unknown as typeof clearInterval,
    });
    expect(intervalMs).toBe(15 * 60_000);
    await vi.waitFor(() => {
      expect(reconcileNow).toHaveBeenCalledTimes(1);
    });
    intervalCallback?.();
    await vi.waitFor(() => {
      expect(reconcileNow).toHaveBeenCalledTimes(2);
    });
    await service.close();
    expect(fakeClearInterval).toHaveBeenCalled();
  });

  it("requires a webhook secret", async () => {
    await expect(
      startWebhookService({ port: 0, secret: "", env: {}, reconcileMinutes: 0 }),
    ).rejects.toThrow(/FACTORY_WEBHOOK_SECRET/);
  });
});

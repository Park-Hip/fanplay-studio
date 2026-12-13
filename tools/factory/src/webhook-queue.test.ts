import { describe, expect, it, vi } from "vitest";
import type { WebhookJob } from "./webhook-events.ts";
import { WebhookQueue } from "./webhook-queue.ts";

function deferred<T>(): { promise: Promise<T>; resolve: (value: T) => void } {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

const plan = (idea: number): WebhookJob => ({ kind: "plan", idea, sender: "parkhip" });

describe("WebhookQueue", () => {
  it("runs exactly one job at a time in FIFO order", async () => {
    const gate = deferred<number>();
    const order: string[] = [];
    let active = 0;
    let maxActive = 0;
    const queue = new WebhookQueue(async (job) => {
      active++;
      maxActive = Math.max(maxActive, active);
      order.push(job.kind === "plan" ? `plan:${job.idea}` : `review:${job.pr}`);
      try {
        if (job.kind === "plan" && job.idea === 1) return await gate.promise;
        return 0;
      } finally {
        active--;
      }
    });
    queue.enqueue(plan(1));
    queue.enqueue(plan(2));
    queue.enqueue({ kind: "review", pr: 5 });
    expect(order).toEqual(["plan:1"]);
    expect(queue.pendingCount).toBe(2);
    gate.resolve(0);
    await queue.whenIdle();
    expect(order).toEqual(["plan:1", "plan:2", "review:5"]);
    expect(maxActive).toBe(1);
  });

  it("collapses identical pending jobs but queues one behind an identical running job", async () => {
    const gate = deferred<number>();
    const seen: number[] = [];
    const queue = new WebhookQueue(async (job) => {
      if (job.kind === "plan") seen.push(job.idea);
      if (job.kind === "plan" && job.idea === 1 && seen.length === 1) await gate.promise;
      return 0;
    });
    expect(queue.enqueue(plan(1))).toBe(true);
    expect(queue.enqueue(plan(1))).toBe(true);
    expect(queue.enqueue(plan(1))).toBe(false);
    expect(queue.enqueue(plan(2))).toBe(true);
    expect(queue.enqueue(plan(2))).toBe(false);
    expect(queue.pendingCount).toBe(2);
    gate.resolve(0);
    await queue.whenIdle();
    expect(seen).toEqual([1, 1, 2]);
  });

  it("keeps draining after an executor throws", async () => {
    const queue = new WebhookQueue((job) => {
      if (job.kind === "plan" && job.idea === 1) throw new Error("boom");
      return Promise.resolve(0);
    });
    queue.enqueue(plan(1));
    queue.enqueue(plan(2));
    await queue.whenIdle();
    expect(queue.pendingCount).toBe(0);
    expect(queue.isRunning).toBe(false);
  });

  it("shutdown lets the running job finish within the grace period", async () => {
    const gate = deferred<number>();
    const queue = new WebhookQueue(async () => gate.promise);
    queue.enqueue(plan(1));
    const shutdown = queue.shutdown(10_000);
    expect(queue.isAccepting).toBe(false);
    expect(queue.enqueue(plan(2))).toBe(false);
    gate.resolve(0);
    await shutdown;
    expect(queue.isRunning).toBe(false);
  });

  it("shutdown aborts the running job after the grace period", async () => {
    const abortSeen = vi.fn();
    const queue = new WebhookQueue(
      (_job, signal) =>
        new Promise<number>((resolve) => {
          signal.addEventListener(
            "abort",
            () => {
              abortSeen();
              resolve(1);
            },
            { once: true },
          );
        }),
    );
    queue.enqueue(plan(1));
    await queue.shutdown(10);
    expect(abortSeen).toHaveBeenCalledOnce();
  });
});

import { jobKey, type WebhookJob } from "./webhook-events.ts";

export type WebhookJobExecutor = (job: WebhookJob, signal: AbortSignal) => Promise<number>;

interface PendingJob {
  job: WebhookJob;
  key: string;
}

/**
 * In-memory FIFO queue that runs exactly one job at a time.
 * Identical pending jobs collapse; a job equal to the running one still queues once.
 */
export class WebhookQueue {
  private readonly pending: PendingJob[] = [];
  private readonly executor: WebhookJobExecutor;
  private running: PendingJob | null = null;
  private controller: AbortController | null = null;
  private processing = false;
  private accepting = true;
  private idleWaiters: (() => void)[] = [];
  private drainPromise: Promise<void> | null = null;

  constructor(executor: WebhookJobExecutor) {
    this.executor = executor;
  }

  /** Queues a job unless an identical job is already pending. Returns true when queued. */
  enqueue(job: WebhookJob): boolean {
    if (!this.accepting) return false;
    const key = jobKey(job);
    if (this.pending.some((entry) => entry.key === key)) return false;
    this.pending.push({ job, key });
    this.pump();
    return true;
  }

  get pendingCount(): number {
    return this.pending.length;
  }

  get isRunning(): boolean {
    return this.running !== null;
  }

  get isAccepting(): boolean {
    return this.accepting;
  }

  stopAccepting(): void {
    this.accepting = false;
  }

  /** Resolves when no job is running and the queue is empty. */
  whenIdle(): Promise<void> {
    if (!this.running && this.pending.length === 0 && !this.processing) {
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      this.idleWaiters.push(resolve);
    });
  }

  /**
   * Stops accepting jobs, lets the running job finish for up to `graceMs`,
   * then aborts its signal so the executor can kill its process tree.
   */
  async shutdown(graceMs: number): Promise<void> {
    this.stopAccepting();
    const runningNow = this.running;
    if (!runningNow) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const graceElapsed = new Promise<"grace">((resolve) => {
      timer = setTimeout(() => {
        resolve("grace");
      }, graceMs);
    });
    const outcome = await Promise.race([this.whenIdle().then(() => "idle" as const), graceElapsed]);
    if (timer) clearTimeout(timer);
    if (outcome === "grace") {
      this.controller?.abort();
      // Give a signal-aware executor a brief chance to unwind; never hang shutdown.
      await Promise.race([
        this.whenIdle(),
        new Promise<void>((resolve) => {
          setTimeout(resolve, 5_000);
        }),
      ]);
    }
  }

  private notifyIdle(): void {
    if (this.running || this.pending.length > 0 || this.processing) return;
    const waiters = this.idleWaiters.splice(0);
    for (const resolve of waiters) resolve();
  }

  private pump(): void {
    if (this.processing) {
      if (this.drainPromise) return;
    }
    this.processing = true;
    this.drainPromise = this.drain();
  }

  private async drain(): Promise<void> {
    try {
      for (;;) {
        const next = this.pending.shift();
        if (!next) break;
        this.running = next;
        const controller = new AbortController();
        this.controller = controller;
        try {
          await this.executor(next.job, controller.signal);
        } catch {
          // Executors report exit codes; a throw must not stall the queue.
        } finally {
          this.running = null;
          if (this.controller === controller) this.controller = null;
        }
      }
    } finally {
      this.processing = false;
      this.drainPromise = null;
      this.notifyIdle();
      if (this.pending.length > 0) this.pump();
    }
  }
}

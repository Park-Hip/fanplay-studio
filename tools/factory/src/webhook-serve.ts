import { mintInstallationToken, type GitHubFetchFn } from "./github-app-token.ts";
import { HttpReconcileClient } from "./webhook-github.ts";
import { WebhookQueue } from "./webhook-queue.ts";
import { reconcileOpenWork } from "./webhook-reconcile.ts";
import { createWebhookJobRunner, type SpawnCommandFn } from "./webhook-runner.ts";
import { createWebhookServer } from "./webhook-server.ts";
import { ROOT, UsageError } from "./workspace.ts";

export const DEFAULT_WEBHOOK_PORT = 8810;
export const DEFAULT_RECONCILE_MINUTES = 15;
export const SHUTDOWN_GRACE_MS = 60_000;

export interface WebhookServeOptions {
  port?: number | undefined;
  checkout?: string | undefined;
  reconcileMinutes?: number | undefined;
  env?: NodeJS.ProcessEnv | undefined;
  secret?: string | undefined;
  spawnCommand?: SpawnCommandFn | undefined;
  fetchFn?: GitHubFetchFn | undefined;
  logger?: ((line: string) => void) | undefined;
  now?: (() => number) | undefined;
  shutdownGraceMs?: number | undefined;
  queue?: WebhookQueue | undefined;
  reconcileNow?: (() => Promise<void>) | undefined;
  setIntervalFn?: typeof setInterval | undefined;
  clearIntervalFn?: typeof clearInterval | undefined;
}

export interface RunningWebhookService {
  port: number;
  queue: WebhookQueue;
  reconcileNow: () => Promise<void>;
  close: () => Promise<void>;
}

function assertPort(port: number): void {
  if (!Number.isSafeInteger(port) || port < 0 || port > 65_535) {
    throw new UsageError(`--port must be an integer between 0 and 65535, got ${port}`);
  }
}

function assertReconcileMinutes(minutes: number): void {
  if (!Number.isFinite(minutes) || minutes < 0) {
    throw new UsageError(`--reconcile-minutes must be a non-negative number, got ${minutes}`);
  }
}

/**
 * Starts the webhook service: loopback HTTP on `POST /factory/github`, a
 * one-job-at-a-time queue, and reconciliation over open GitHub work.
 * A reconcile interval of 0 disables both the timer and the start-up pass.
 */
export async function startWebhookService(
  options: WebhookServeOptions = {},
): Promise<RunningWebhookService> {
  const env = options.env ?? process.env;
  const logger =
    options.logger ??
    ((line: string) => {
      console.log(line);
    });
  const secret = options.secret ?? env.FACTORY_WEBHOOK_SECRET;
  if (!secret) throw new UsageError("FACTORY_WEBHOOK_SECRET is required for webhook-serve.");
  const port = options.port ?? DEFAULT_WEBHOOK_PORT;
  assertPort(port);
  const reconcileMinutes = options.reconcileMinutes ?? DEFAULT_RECONCILE_MINUTES;
  assertReconcileMinutes(reconcileMinutes);
  const checkout = options.checkout ?? ROOT;
  const runner = createWebhookJobRunner({
    checkout,
    env,
    logger,
    ...(options.spawnCommand ? { spawnCommand: options.spawnCommand } : {}),
    ...(options.now ? { now: options.now } : {}),
  });
  const queue = options.queue ?? new WebhookQueue(runner);
  const server = createWebhookServer({ secret, queue });

  const defaultReconcile = async (): Promise<void> => {
    const repository = env.GITHUB_REPOSITORY ?? "Park-Hip/fanplay-studio";
    const minted = await mintInstallationToken({
      clientId: env.APP_CLIENT_ID ?? "",
      privateKey: env.APP_PRIVATE_KEY ?? "",
      ownerRepo: repository,
      permissions: {
        contents: "read",
        actions: "read",
        issues: "read",
        "pull-requests": "read",
      },
      ...(options.fetchFn ? { fetchFn: options.fetchFn } : {}),
    });
    const token = minted.token;
    const client = new HttpReconcileClient({
      token,
      repository,
      ...(options.fetchFn ? { fetchFn: options.fetchFn } : {}),
    });
    await reconcileOpenWork({
      client,
      appSlug: env.APP_SLUG ?? "",
      enqueue: (job) => queue.enqueue(job),
      logger,
    });
  };
  const reconcileNow = options.reconcileNow ?? defaultReconcile;
  const runReconcileSafely = async (): Promise<void> => {
    try {
      await reconcileNow();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      logger(`[webhook] reconcile failed: ${message}`);
    }
  };

  const actualPort = await server.listen(port);
  logger("ready");

  const setIntervalFn = options.setIntervalFn ?? setInterval;
  const clearIntervalFn = options.clearIntervalFn ?? clearInterval;
  let timer: ReturnType<typeof setInterval> | undefined;
  if (reconcileMinutes > 0) {
    timer = setIntervalFn(() => {
      void runReconcileSafely();
    }, reconcileMinutes * 60_000);
    timer.unref();
    void runReconcileSafely();
  }

  let closed = false;
  const close = async (): Promise<void> => {
    if (closed) return;
    closed = true;
    queue.stopAccepting();
    if (timer) clearIntervalFn(timer);
    const serverClosed = server.close();
    await queue.shutdown(options.shutdownGraceMs ?? SHUTDOWN_GRACE_MS);
    await serverClosed;
  };

  return { port: actualPort, queue, reconcileNow: runReconcileSafely, close };
}

/** Starts the service and waits for SIGTERM or SIGINT, then shuts down cleanly. */
export async function runWebhookServeCli(options: WebhookServeOptions = {}): Promise<number> {
  const service = await startWebhookService(options);
  await new Promise<void>((resolve) => {
    const onSignal = () => {
      resolve();
    };
    process.once("SIGTERM", onSignal);
    process.once("SIGINT", onSignal);
  });
  await service.close();
  return 0;
}

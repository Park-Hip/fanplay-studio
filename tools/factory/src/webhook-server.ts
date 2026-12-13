import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { mapWebhookEvent } from "./webhook-events.ts";
import type { WebhookQueue } from "./webhook-queue.ts";
import { DeliveryDeduplicator, verifyHubSignature } from "./webhook-signature.ts";

export const WEBHOOK_PATH = "/factory/github";
export const MAX_BODY_BYTES = 5 * 1024 * 1024;

export interface WebhookServerOptions {
  secret: string;
  queue: WebhookQueue;
  maxBodyBytes?: number | undefined;
  deduplicator?: DeliveryDeduplicator | undefined;
}

export interface WebhookHttpServer {
  listen(port: number): Promise<number>;
  close(): Promise<void>;
}

function send(response: ServerResponse, status: number, body: string): void {
  if (response.writableEnded) return;
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8" });
  response.end(body);
}

function headerString(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

async function readRawBody(request: IncomingMessage, maxBodyBytes: number): Promise<Buffer | null> {
  const chunks: Buffer[] = [];
  let total = 0;
  for await (const chunk of request) {
    const buffer: Buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as string);
    total += buffer.length;
    if (total > maxBodyBytes) return null;
    chunks.push(buffer);
  }
  return Buffer.concat(chunks);
}

export function createWebhookServer(options: WebhookServerOptions): WebhookHttpServer {
  if (!options.secret) throw new Error("webhook secret is required");
  const maxBodyBytes = options.maxBodyBytes ?? MAX_BODY_BYTES;
  const deduplicator = options.deduplicator ?? new DeliveryDeduplicator();
  let server: Server | null = null;

  const handle = async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    if (request.method !== "POST" || url.pathname !== WEBHOOK_PATH) {
      send(response, 404, "not found");
      return;
    }
    const rawBody = await readRawBody(request, maxBodyBytes);
    if (rawBody === null) {
      send(response, 413, "payload too large");
      return;
    }
    const signature = request.headers["x-hub-signature-256"];
    if (!verifyHubSignature(options.secret, rawBody, signature)) {
      send(response, 401, "invalid signature");
      return;
    }
    const delivery = headerString(request.headers["x-github-delivery"]);
    if (!deduplicator.remember(delivery)) {
      send(response, 202, "duplicate");
      return;
    }
    let payload: unknown;
    try {
      payload = JSON.parse(rawBody.toString("utf8")) as unknown;
    } catch {
      send(response, 400, "invalid json");
      return;
    }
    const eventName = headerString(request.headers["x-github-event"]) ?? "";
    if (eventName === "ping") {
      send(response, 200, "pong");
      return;
    }
    const job = mapWebhookEvent(eventName, payload);
    if (job) options.queue.enqueue(job);
    send(response, 202, "accepted");
  };

  return {
    listen(port: number): Promise<number> {
      return new Promise((resolve, reject) => {
        server = createServer((request, response) => {
          handle(request, response).catch(() => {
            send(response, 500, "internal error");
          });
        });
        server.once("error", reject);
        server.listen(port, "127.0.0.1", () => {
          const address = server?.address();
          if (address && typeof address === "object") resolve(address.port);
          else reject(new Error("webhook server has no address"));
        });
      });
    },
    async close(): Promise<void> {
      const current = server;
      server = null;
      if (!current) return;
      await new Promise<void>((resolve) => {
        current.close(() => {
          resolve();
        });
        current.closeAllConnections();
      });
    },
  };
}

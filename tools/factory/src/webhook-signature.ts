import { createHmac, timingSafeEqual } from "node:crypto";

export const MAX_DELIVERY_IDS = 1000;

/** Computes the `X-Hub-Signature-256` value GitHub sends for a raw request body. */
export function computeHubSignature(secret: string, rawBody: Buffer): string {
  const digest = createHmac("sha256", secret).update(rawBody).digest("hex");
  return `sha256=${digest}`;
}

/**
 * Verifies a signature header over the raw body bytes in constant time.
 * Returns false for a missing, malformed, or mismatched header.
 */
export function verifyHubSignature(
  secret: string,
  rawBody: Buffer,
  headerValue: string | string[] | undefined,
): boolean {
  if (typeof headerValue !== "string") return false;
  if (!headerValue.startsWith("sha256=")) return false;
  const providedHex = headerValue.slice("sha256=".length);
  if (!/^[0-9a-fA-F]{64}$/.test(providedHex)) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const provided = Buffer.from(providedHex, "hex");
  if (provided.length !== expected.length) return false;
  return timingSafeEqual(provided, expected);
}

/** Remembers the most recent GitHub delivery ids so a redelivery is ignored. */
export class DeliveryDeduplicator {
  private readonly seen = new Set<string>();
  private readonly capacity: number;

  constructor(capacity: number = MAX_DELIVERY_IDS) {
    if (!Number.isSafeInteger(capacity) || capacity <= 0) {
      throw new Error(`delivery capacity must be a positive integer, got ${capacity}`);
    }
    this.capacity = capacity;
  }

  /** Returns true the first time an id is seen, false for a duplicate. */
  remember(deliveryId: string | undefined): boolean {
    if (deliveryId === undefined || deliveryId === "") return true;
    if (this.seen.has(deliveryId)) return false;
    this.seen.add(deliveryId);
    while (this.seen.size > this.capacity) {
      const oldest = this.seen.values().next().value;
      if (oldest === undefined) break;
      this.seen.delete(oldest);
    }
    return true;
  }

  get size(): number {
    return this.seen.size;
  }
}

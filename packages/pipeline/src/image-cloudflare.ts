import sharp from "sharp";
import { readPngDimensions } from "./visual-contract.ts";

/**
 * REST adapter for Cloudflare Workers AI model
 * `@cf/black-forest-labs/flux-2-klein-4b`.
 *
 * The adapter speaks multipart/form-data exactly as Cloudflare documents for
 * this model: `prompt`, `width`, `height`, and an optional binary
 * `input_image_0` reference. The model is distilled with a fixed 4-step
 * inference, so this adapter never sends a `steps` field. Output edges must
 * stay within 256..1920 and reference inputs must be fully decodable PNGs
 * strictly smaller than 512x512; both rules are checked before any transport
 * call happens.
 *
 * A successful REST response carries a result envelope whose `result.image`
 * is a base64 string. The adapter checks the envelope, decodes the base64,
 * refuses URL-valued output instead of fetching it, and normalizes whatever
 * image bytes came back into a PNG of exactly the requested size.
 *
 * Credentials enter only through {@link createCloudflareFluxClient} options.
 * Only the CLI reads `CLOUDFLARE_ACCOUNT_ID` / `CLOUDFLARE_API_TOKEN` from the
 * environment and passes them in. Provider-supplied text is never trusted:
 * error messages redact the exact token, the exact account id and any
 * `Authorization` / `Bearer` pattern, request identifiers are kept only when
 * they match a safe identifier shape and contain no credential, and the raw
 * response body never reaches a message. The transport is injectable so
 * offline tests can exercise this code without claiming API proof.
 */

export const CLOUDFLARE_FLUX_MODEL = "@cf/black-forest-labs/flux-2-klein-4b";
export const CLOUDFLARE_FLUX_MIN_EDGE = 256;
export const CLOUDFLARE_FLUX_MAX_EDGE = 1920;
/** Reference inputs must be strictly smaller than 512x512, so 511 is the cap. */
export const CLOUDFLARE_REFERENCE_MAX_EDGE = 511;

const API_BASE_URL = "https://api.cloudflare.com/client/v4/accounts";
const REQUEST_TIMEOUT_MS = 120_000;
const MAX_PROVIDER_MESSAGE_LENGTH = 300;

/** One HTTP request handed to the injectable transport. */
export interface ImageTransportRequest {
  url: string;
  method: "POST";
  headers: Readonly<Record<string, string>>;
  body: FormData;
}

/** The slice of an HTTP response the adapter needs. */
export interface ImageTransportResponse {
  status: number;
  bodyText: string;
  headers: Readonly<Record<string, string>> | undefined;
}

/**
 * Sends one request and returns status, text body and headers. The default
 * implementation uses `fetch`; tests inject a fake. A fake run is test
 * evidence only and never counts as proof that the real API was called.
 */
export type ImageTransport = (request: ImageTransportRequest) => Promise<ImageTransportResponse>;

export interface FluxGenerateRequest {
  prompt: string;
  width: number;
  height: number;
  /** Optional PNG reference image, fully decodable and strictly smaller than 512x512. */
  referenceImage: Uint8Array | undefined;
}

export interface FluxGenerateResult {
  /** Provider image bytes decoded from base64 and normalized to PNG. */
  png: Buffer;
  width: number;
  height: number;
  /** Cloudflare request identifier from response headers, when present. */
  requestId: string | undefined;
}

export interface ImageGenerationClient {
  generate(request: FluxGenerateRequest): Promise<FluxGenerateResult>;
}

export interface CloudflareFluxOptions {
  accountId: string;
  apiToken: string;
  transport: ImageTransport | undefined;
}

interface ImageProviderErrorOptions {
  status: number | undefined;
  requestId: string | undefined;
}

/**
 * A provider-side failure with a sanitized message. Messages may carry the
 * HTTP status, a Cloudflare error code/message and the request identifier,
 * but never the token, headers or raw response body.
 */
export class ImageProviderError extends Error {
  readonly status: number | undefined;
  readonly requestId: string | undefined;

  constructor(message: string, options: ImageProviderErrorOptions) {
    super(message);
    this.name = "ImageProviderError";
    this.status = options.status;
    this.requestId = options.requestId;
  }
}

function noOptions(): ImageProviderErrorOptions {
  return { status: undefined, requestId: undefined };
}

/**
 * Removes credential material from provider-supplied text. Redacts the exact
 * token and account id handed to this client plus any `Authorization` or
 * `Bearer` credential pattern, because a provider error can echo the request
 * headers back. Redaction runs before truncation so a credential can never
 * survive in a partially sliced form.
 */
function redactSecrets(value: string, secrets: readonly string[]): string {
  let result = value
    .replace(/authorization\s*[:=]\s*bearer\s+[^\s,;]+/gi, "authorization: Bearer [redacted]")
    .replace(/authorization\s*[:=]\s*[^\s,;]+/gi, "authorization: [redacted]")
    .replace(/bearer\s+[^\s,;]+/gi, "Bearer [redacted]");
  for (const secret of secrets) {
    if (secret.length > 0) result = result.split(secret).join("[redacted]");
  }
  return result;
}

function sanitizeProviderText(value: string, secrets: readonly string[]): string {
  const collapsed = value.replace(/\s+/g, " ").trim();
  return redactSecrets(collapsed, secrets).slice(0, MAX_PROVIDER_MESSAGE_LENGTH);
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9-]{0,127}$/;

/**
 * Keeps a request identifier only when it has a safe identifier shape, does
 * not contain credential material, and does not look like an authorization
 * value. Anything else is dropped instead of being carried into reports.
 */
function requestIdFromHeaders(
  headers: Readonly<Record<string, string>> | undefined,
  secrets: readonly string[],
): string | undefined {
  if (!headers) return undefined;
  for (const [name, value] of Object.entries(headers)) {
    const lowered = name.toLowerCase();
    if (lowered !== "cf-ray" && lowered !== "x-request-id") continue;
    const candidate = value.trim();
    if (candidate.length === 0) continue;
    if (!REQUEST_ID_PATTERN.test(candidate)) continue;
    if (candidate.toLowerCase().includes("bearer")) continue;
    if (secrets.some((secret) => secret.length > 0 && candidate.includes(secret))) continue;
    return candidate;
  }
  return undefined;
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

/**
 * Sanitized Cloudflare error text from an envelope `errors` array, if any.
 * Both the code and the message are provider-supplied strings, so both pass
 * through credential redaction before they can reach a message or report.
 */
function envelopeErrorText(
  envelope: Record<string, unknown>,
  secrets: readonly string[],
): string | undefined {
  const errors = envelope.errors;
  if (!Array.isArray(errors) || errors.length === 0) return undefined;
  const first = asRecord(errors[0]);
  if (!first) return undefined;
  const parts: string[] = [];
  if (typeof first.code === "number") {
    parts.push(`code ${String(first.code)}`);
  } else if (typeof first.code === "string" && first.code.trim().length > 0) {
    parts.push(`code ${sanitizeProviderText(first.code, secrets)}`);
  }
  if (typeof first.message === "string" && first.message.trim().length > 0) {
    parts.push(sanitizeProviderText(first.message, secrets));
  }
  return parts.length > 0 ? parts.join(": ") : undefined;
}

function assertOutputEdge(name: "width" | "height", value: number): void {
  if (
    !Number.isInteger(value) ||
    value < CLOUDFLARE_FLUX_MIN_EDGE ||
    value > CLOUDFLARE_FLUX_MAX_EDGE
  ) {
    throw new ImageProviderError(
      `${name} must be an integer between ${String(CLOUDFLARE_FLUX_MIN_EDGE)} and ${String(CLOUDFLARE_FLUX_MAX_EDGE)}`,
      noOptions(),
    );
  }
}

/**
 * Reference gate: the crop must fully decode as a PNG through the shared
 * decoder, not merely carry a readable header. Header-only or truncated PNGs
 * are rejected here instead of being sent to the provider.
 */
async function assertReferenceImage(bytes: Uint8Array): Promise<void> {
  if (bytes.length === 0) {
    throw new ImageProviderError("reference image is empty", noOptions());
  }
  const dimensions = await readPngDimensions(Buffer.from(bytes));
  if (!dimensions) {
    throw new ImageProviderError("reference image is not a fully decodable PNG", noOptions());
  }
  if (
    dimensions.width > CLOUDFLARE_REFERENCE_MAX_EDGE ||
    dimensions.height > CLOUDFLARE_REFERENCE_MAX_EDGE
  ) {
    throw new ImageProviderError(
      `reference image must be smaller than 512x512 (at most ${String(CLOUDFLARE_REFERENCE_MAX_EDGE)} per edge)`,
      noOptions(),
    );
  }
}

/** Real transport: one `fetch` POST. The body is FormData, so `fetch` sets the multipart boundary. */
async function fetchTransport(request: ImageTransportRequest): Promise<ImageTransportResponse> {
  const response = await fetch(request.url, {
    method: request.method,
    headers: request.headers,
    body: request.body,
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const headers: Record<string, string> = {};
  response.headers.forEach((value, name) => {
    headers[name.toLowerCase()] = value;
  });
  return { status: response.status, bodyText: await response.text(), headers };
}

/**
 * Decodes a base64 image value from the result envelope. URL-valued output is
 * rejected outright: this adapter never downloads arbitrary URLs that a
 * provider response might contain.
 */
function decodeBase64Image(value: unknown, status: number, requestId: string | undefined): Buffer {
  const options = { status, requestId };
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ImageProviderError(
      "Cloudflare response did not contain a base64 image in result.image",
      options,
    );
  }
  const trimmed = value.trim();
  if (/^(https?:)?\/\//i.test(trimmed)) {
    throw new ImageProviderError(
      "Cloudflare returned an image URL instead of base64; refusing to fetch output URLs",
      options,
    );
  }
  let base64 = trimmed;
  if (trimmed.startsWith("data:")) {
    const match = /^data:image\/(png|jpeg|webp);base64,([\s\S]+)$/i.exec(trimmed);
    if (!match) {
      throw new ImageProviderError(
        "Cloudflare returned an unsupported data URL instead of a base64 image",
        options,
      );
    }
    base64 = match[2] ?? "";
  }
  const compact = base64.replace(/\s+/g, "");
  if (compact.length === 0 || !/^[A-Za-z0-9+/]+={0,2}$/.test(compact)) {
    throw new ImageProviderError("Cloudflare returned a malformed base64 image", options);
  }
  const decoded = Buffer.from(compact, "base64");
  if (decoded.length === 0) {
    throw new ImageProviderError("Cloudflare returned an empty image", options);
  }
  return decoded;
}

/** Normalizes decoded provider bytes to a PNG of exactly the requested size. */
async function normalizeToPng(
  decoded: Buffer,
  expectedWidth: number,
  expectedHeight: number,
  status: number,
  requestId: string | undefined,
): Promise<FluxGenerateResult> {
  const options = { status, requestId };
  let png: Buffer;
  try {
    png = await sharp(decoded).png().toBuffer();
  } catch {
    throw new ImageProviderError(
      "Cloudflare returned image bytes that could not be decoded",
      options,
    );
  }
  const dimensions = await readPngDimensions(png);
  if (!dimensions) {
    throw new ImageProviderError(
      "Cloudflare returned image bytes that could not be decoded as PNG",
      options,
    );
  }
  if (dimensions.width !== expectedWidth || dimensions.height !== expectedHeight) {
    throw new ImageProviderError(
      `Cloudflare returned a ${String(dimensions.width)}x${String(dimensions.height)} image but ${String(expectedWidth)}x${String(expectedHeight)} was requested`,
      options,
    );
  }
  return { png, width: dimensions.width, height: dimensions.height, requestId };
}

async function generateWithTransport(
  transport: ImageTransport,
  url: string,
  apiToken: string,
  secrets: readonly string[],
  request: FluxGenerateRequest,
): Promise<FluxGenerateResult> {
  if (request.prompt.trim().length === 0) {
    throw new ImageProviderError("prompt must be a non-empty string", noOptions());
  }
  assertOutputEdge("width", request.width);
  assertOutputEdge("height", request.height);
  if (request.referenceImage !== undefined) {
    await assertReferenceImage(request.referenceImage);
  }

  const body = new FormData();
  body.append("prompt", request.prompt);
  body.append("width", String(request.width));
  body.append("height", String(request.height));
  if (request.referenceImage !== undefined) {
    const referenceBytes = new Uint8Array(request.referenceImage);
    body.append(
      "input_image_0",
      new Blob([referenceBytes], { type: "image/png" }),
      "reference.png",
    );
  }

  let response: ImageTransportResponse;
  try {
    response = await transport({
      url,
      method: "POST",
      headers: {
        authorization: `Bearer ${apiToken}`,
        accept: "application/json",
      },
      body,
    });
  } catch {
    throw new ImageProviderError(
      "Cloudflare request failed before a response was received (network error or timeout)",
      noOptions(),
    );
  }

  const requestId = requestIdFromHeaders(response.headers, secrets);
  const options = { status: response.status, requestId };
  let parsed: unknown;
  try {
    parsed = JSON.parse(response.bodyText) as unknown;
  } catch {
    throw new ImageProviderError(
      `Cloudflare returned HTTP ${String(response.status)} with a non-JSON response`,
      options,
    );
  }
  const envelope = asRecord(parsed);
  if (!envelope) {
    throw new ImageProviderError(
      `Cloudflare returned HTTP ${String(response.status)} with an unexpected response shape`,
      options,
    );
  }
  const providerError = envelopeErrorText(envelope, secrets);
  if (response.status < 200 || response.status >= 300 || envelope.success !== true) {
    const detail = providerError ?? `HTTP ${String(response.status)}`;
    throw new ImageProviderError(`Cloudflare image request failed: ${detail}`, options);
  }
  const result = asRecord(envelope.result);
  const decoded = decodeBase64Image(result?.image, response.status, requestId);
  return normalizeToPng(decoded, request.width, request.height, response.status, requestId);
}

/**
 * Builds the FLUX.2 Klein 4B client for one Cloudflare account. The token and
 * account id are used only to build the request; they are never logged or
 * included in error messages.
 */
export function createCloudflareFluxClient(options: CloudflareFluxOptions): ImageGenerationClient {
  const accountId = options.accountId.trim();
  const apiToken = options.apiToken.trim();
  if (accountId.length === 0) {
    throw new ImageProviderError("CLOUDFLARE_ACCOUNT_ID is missing or blank", noOptions());
  }
  if (apiToken.length === 0) {
    throw new ImageProviderError("CLOUDFLARE_API_TOKEN is missing or blank", noOptions());
  }
  const transport = options.transport ?? fetchTransport;
  const url = `${API_BASE_URL}/${encodeURIComponent(accountId)}/ai/run/${CLOUDFLARE_FLUX_MODEL}`;
  const secrets: readonly string[] = [apiToken, accountId];
  return {
    generate: (request: FluxGenerateRequest): Promise<FluxGenerateResult> =>
      generateWithTransport(transport, url, apiToken, secrets, request),
  };
}

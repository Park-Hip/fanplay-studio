export type KitErrorCode =
  /** The SDK reported the API as unavailable. Retry later in critical flows. */
  | "API_UNAVAILABLE"
  /** Arguments were rejected, by the kit or by the SDK. */
  | "INVALID_PARAMS"
  /** The payload is larger than the SDK allows. */
  | "SIZE_LIMIT_EXCEEDED"
  /** `save()` was called before `load()` resolved. The SDK rejects this. */
  | "SAVE_BEFORE_LOAD"
  /** Anything else, including SDK rejections that carry no error object. */
  | "UNKNOWN";

export class KitError extends Error {
  override readonly name = "KitError";
  readonly code: KitErrorCode;

  constructor(code: KitErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.code = code;
  }
}

/**
 * `ytgame.SdkErrorType` is an ambient `const enum`, so its runtime values follow the declaration
 * order in the official typings: UNKNOWN, API_UNAVAILABLE, INVALID_PARAMS, SIZE_LIMIT_EXCEEDED.
 */
const SDK_ERROR_TYPES: readonly KitErrorCode[] = [
  "UNKNOWN",
  "API_UNAVAILABLE",
  "INVALID_PARAMS",
  "SIZE_LIMIT_EXCEEDED",
];

/**
 * Normalizes whatever an SDK promise rejected with into a `KitError`.
 * The SDK docs warn that the rejection value may be `undefined`.
 */
export function toKitError(error: unknown, action: string): KitError {
  if (error instanceof KitError) return error;
  const errorType = (error as { errorType?: unknown } | undefined)?.errorType;
  const code =
    typeof errorType === "number" ? (SDK_ERROR_TYPES[errorType] ?? "UNKNOWN") : "UNKNOWN";
  const detail = error instanceof Error ? `: ${error.message}` : "";
  return new KitError(code, `${action} failed${detail}`, { cause: error });
}

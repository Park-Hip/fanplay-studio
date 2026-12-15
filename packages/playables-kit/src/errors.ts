export type KitErrorCode =
  "API_UNAVAILABLE" | "INVALID_PARAMS" | "SIZE_LIMIT_EXCEEDED" | "SAVE_BEFORE_LOAD" | "UNKNOWN";

export class KitError extends Error {
  override readonly name = "KitError";
  readonly code: KitErrorCode;

  constructor(code: KitErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.code = code;
  }
}

const SDK_ERROR_TYPES: readonly KitErrorCode[] = [
  "UNKNOWN",
  "API_UNAVAILABLE",
  "INVALID_PARAMS",
  "SIZE_LIMIT_EXCEEDED",
];

export function toKitError(error: unknown, action: string): KitError {
  if (error instanceof KitError) return error;
  const errorType = (error as { errorType?: unknown } | undefined)?.errorType;
  const code =
    typeof errorType === "number" ? (SDK_ERROR_TYPES[errorType] ?? "UNKNOWN") : "UNKNOWN";
  const detail = error instanceof Error ? `: ${error.message}` : "";
  return new KitError(code, `${action} failed${detail}`, { cause: error });
}

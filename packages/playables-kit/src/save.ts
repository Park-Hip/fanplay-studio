import { KitError, toKitError } from "./errors.ts";
import type { PlayablesHost } from "./host.ts";

/** Hard limit from the certification rules (MUST be < 3 MiB). */
export const SAVE_LIMIT_BYTES = 3 * 1024 * 1024;
/** Recommended limit from the certification rules (SHOULD be < 500 KiB). */
export const SAVE_SOFT_LIMIT_BYTES = 500 * 1024;

export interface SaveOptions<T> {
  /**
   * Schema version of the save data. Bump it whenever the shape of `T` changes, and teach
   * `migrate` how to read the previous versions: the rules require reading old saves.
   */
  version: number;
  /** Data for a player who has never saved. */
  initial: () => T;
  /** Upgrades data written by an older `version`. */
  migrate?: (data: unknown, fromVersion: number) => T;
  /** Receives non-fatal problems, such as an unreadable save or a save above the soft limit. */
  onWarning?: (message: string) => void;
}

export interface SaveStore<T> {
  /** Loads the save. MUST resolve before the first `save()`. Safe to call more than once. */
  load(): Promise<T>;
  /**
   * Persists `data`. Writes are serialized: while one is in flight, only the latest pending
   * value is written next. Resolves once `data` (or a newer value) is stored.
   */
  save(data: T): Promise<void>;
  /** The last loaded or saved value, or `undefined` before `load()` resolves. */
  readonly current: T | undefined;
  /** Resolves once every queued write has settled. */
  flush(): Promise<void>;
}

interface Envelope {
  v: number;
  d: unknown;
}

function isEnvelope(value: unknown): value is Envelope {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as { v?: unknown }).v === "number" &&
    "d" in value
  );
}

/**
 * Size used for the limit check. The SDK does not say how it measures the string, so this
 * assumes the worst case of 2 bytes per UTF-16 code unit.
 */
export function measureSaveBytes(serialized: string): number {
  return serialized.length * 2;
}

export function createSaveStore<T>(host: PlayablesHost, options: SaveOptions<T>): SaveStore<T> {
  const warn = options.onWarning ?? (() => undefined);
  let current: T | undefined;
  let loading: Promise<T> | undefined;
  let loaded = false;
  let pending:
    | { serialized: string; waiters: { resolve: () => void; reject: (e: unknown) => void }[] }
    | undefined;
  let writing: Promise<void> | undefined;

  const decode = (raw: string): T => {
    if (raw === "") return options.initial();
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      warn("Save data is not valid JSON; starting from the initial state.");
      return options.initial();
    }
    if (!isEnvelope(parsed)) {
      warn("Save data has no version envelope; starting from the initial state.");
      return options.initial();
    }
    if (parsed.v === options.version) return parsed.d as T;
    if (parsed.v < options.version && options.migrate) return options.migrate(parsed.d, parsed.v);
    warn(
      `Cannot read save version ${parsed.v} with game save version ${options.version}; starting from the initial state.`,
    );
    return options.initial();
  };

  const drain = async (): Promise<void> => {
    while (pending) {
      const batch = pending;
      pending = undefined;
      try {
        await host.game.saveData(batch.serialized);
        for (const waiter of batch.waiters) waiter.resolve();
      } catch (error) {
        const kitError = toKitError(error, "saveData");
        for (const waiter of batch.waiters) waiter.reject(kitError);
      }
    }
  };

  return {
    get current() {
      return current;
    },
    load() {
      loading ??= host.game.loadData().then(
        (raw) => {
          current = decode(raw);
          loaded = true;
          return current;
        },
        (error: unknown) => {
          loading = undefined;
          throw toKitError(error, "loadData");
        },
      );
      return loading;
    },
    save(data) {
      if (!loaded) {
        return Promise.reject(
          new KitError("SAVE_BEFORE_LOAD", "save() called before load() resolved."),
        );
      }
      // JSON.stringify always emits well-formed UTF-16 (lone surrogates are escaped), which the
      // SDK requires.
      const serialized = JSON.stringify({ v: options.version, d: data } satisfies Envelope);
      const bytes = measureSaveBytes(serialized);
      if (bytes >= SAVE_LIMIT_BYTES) {
        return Promise.reject(
          new KitError(
            "SIZE_LIMIT_EXCEEDED",
            `Save data is ${bytes} bytes; the limit is ${SAVE_LIMIT_BYTES}.`,
          ),
        );
      }
      if (bytes >= SAVE_SOFT_LIMIT_BYTES) {
        warn(`Save data is ${bytes} bytes; keep it under ${SAVE_SOFT_LIMIT_BYTES}.`);
      }
      current = data;
      return new Promise<void>((resolve, reject) => {
        const waiters = [...(pending?.waiters ?? []), { resolve, reject }];
        pending = { serialized, waiters };
        writing ??= drain().finally(() => {
          writing = undefined;
        });
      });
    },
    async flush() {
      while (writing) await writing;
    },
  };
}

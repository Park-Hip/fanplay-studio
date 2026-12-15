import { KitError, toKitError } from "./errors.ts";
import { ContentType, findPlayablesSdk, type PlayablesHost } from "./host.ts";
import { resolveLanguage } from "./language.ts";
import { createLocalHost } from "./local-host.ts";
import { createSaveStore, type SaveOptions, type SaveStore } from "./save.ts";

export type KitEnvironment = "playables" | "local";
export type LifecyclePhase = "booting" | "loading" | "ready";
type Unsubscribe = () => void;

export interface PlayablesKitOptions<T, L extends string> {
  languages: readonly [L, ...L[]];
  save: SaveOptions<T>;

  host?: PlayablesHost;

  onWarning?: (message: string) => void;
}

export interface PlayablesKit<T, L extends string> {
  readonly env: KitEnvironment;
  readonly host: PlayablesHost;
  readonly lifecycle: {
    readonly phase: LifecyclePhase;

    firstFrameReady(): void;

    gameReady(): void;
  };
  readonly pause: {
    readonly paused: boolean;

    onPause(callback: () => void): Unsubscribe;
    onResume(callback: () => void): Unsubscribe;
  };
  readonly audio: {
    readonly enabled: boolean;

    subscribe(callback: (enabled: boolean) => void): Unsubscribe;
  };
  readonly save: SaveStore<T>;

  language(): Promise<L>;

  sendScore(value: number): Promise<void>;

  openVideo(videoId: string): Promise<void>;

  openPlayable(playableId: string): Promise<void>;
  readonly health: {
    logError(): void;
    logWarning(): void;
  };
  readonly ads: {
    interstitial(): Promise<void>;

    rewarded(rewardId: string): Promise<boolean>;
  };

  dispose(): void;
}

export function createPlayablesKit<T, L extends string>(
  options: PlayablesKitOptions<T, L>,
): PlayablesKit<T, L> {
  if (!options.languages.some((tag) => tag.toLowerCase().split("-")[0] === "en")) {
    throw new KitError("INVALID_PARAMS", "Playables MUST support English; add 'en' to languages.");
  }
  const warn =
    options.onWarning ??
    ((message: string) => {
      console.warn(`[playables-kit] ${message}`);
    });
  const host = options.host ?? findPlayablesSdk() ?? createLocalHost();
  const env: KitEnvironment = host.IN_PLAYABLES_ENV ? "playables" : "local";

  let phase: LifecyclePhase = "booting";
  let paused = false;
  let audioEnabled = host.system.isAudioEnabled();
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();

  const save = createSaveStore(host, {
    ...options.save,
    onWarning: options.save.onWarning ?? warn,
  });

  const notify = <A extends unknown[]>(listeners: Set<(...args: A) => void>, ...args: A) => {
    for (const listener of [...listeners]) {
      try {
        listener(...args);
      } catch (error) {
        host.health.logError();
        console.error(error);
      }
    }
  };

  const sdkSubscriptions = [
    host.system.onPause(() => {
      if (paused) return;
      paused = true;
      notify(pauseListeners);

      if (save.current !== undefined) void save.flush();
    }),
    host.system.onResume(() => {
      if (!paused) return;
      paused = false;
      notify(resumeListeners);
    }),
    host.system.onAudioEnabledChange((enabled) => {
      if (enabled === audioEnabled) return;
      audioEnabled = enabled;
      notify(audioListeners, enabled);
    }),
  ];

  const subscribe = <A extends unknown[]>(
    listeners: Set<(...args: A) => void>,
    callback: (...args: A) => void,
  ): Unsubscribe => {
    listeners.add(callback);
    return () => {
      listeners.delete(callback);
    };
  };

  const call = async <R>(action: string, run: () => Promise<R>): Promise<R> => {
    try {
      return await run();
    } catch (error) {
      throw toKitError(error, action);
    }
  };

  return {
    env,
    host,
    lifecycle: {
      get phase() {
        return phase;
      },
      firstFrameReady() {
        if (phase !== "booting") return;
        phase = "loading";
        host.game.firstFrameReady();
      },
      gameReady() {
        if (phase === "ready") return;
        if (phase === "booting") {
          warn("gameReady() called before firstFrameReady(); calling firstFrameReady() first.");
          this.firstFrameReady();
        }
        phase = "ready";
        host.game.gameReady();
      },
    },
    pause: {
      get paused() {
        return paused;
      },
      onPause: (callback) => subscribe(pauseListeners, callback),
      onResume: (callback) => subscribe(resumeListeners, callback),
    },
    audio: {
      get enabled() {
        return audioEnabled;
      },
      subscribe(callback) {
        callback(audioEnabled);
        return subscribe(audioListeners, callback);
      },
    },
    save,
    async language() {
      try {
        return resolveLanguage(await host.system.getLanguage(), options.languages);
      } catch (error) {
        warn(`getLanguage() failed; using '${options.languages[0]}'. ${String(error)}`);
        return options.languages[0];
      }
    },
    sendScore(value) {
      if (!Number.isSafeInteger(value)) {
        return Promise.reject(
          new KitError("INVALID_PARAMS", `Score must be a safe integer, got ${value}.`),
        );
      }
      return call("sendScore", () => host.engagement.sendScore({ value }));
    },
    openVideo(videoId) {
      return call("openYTContent", () =>
        host.engagement.openYTContent({ id: videoId, contentType: ContentType.VIDEO }),
      );
    },
    openPlayable(playableId) {
      return call("openYTContent", () =>
        host.engagement.openYTContent({ id: playableId, contentType: ContentType.PLAYABLE }),
      );
    },
    health: {
      logError: () => {
        host.health.logError();
      },
      logWarning: () => {
        host.health.logWarning();
      },
    },
    ads: {
      interstitial: () => call("requestInterstitialAd", () => host.ads.requestInterstitialAd()),
      rewarded: (rewardId) => call("requestRewardedAd", () => host.ads.requestRewardedAd(rewardId)),
    },
    dispose() {
      for (const unsubscribe of sdkSubscriptions) unsubscribe();
      pauseListeners.clear();
      resumeListeners.clear();
      audioListeners.clear();
    },
  };
}

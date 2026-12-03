import type { PlayablesHost } from "./host.ts";

export type LocalHostCall =
  | { type: "firstFrameReady" }
  | { type: "gameReady" }
  | { type: "loadData" }
  | { type: "saveData"; data: string }
  | { type: "sendScore"; value: number }
  | { type: "openYTContent"; id: string; contentType: number | undefined }
  | { type: "logError" }
  | { type: "logWarning" }
  | { type: "requestInterstitialAd" }
  | { type: "requestRewardedAd"; rewardId: string };

export interface LocalHostOptions {
  /** BCP-47 tag returned by `getLanguage()`. Defaults to "en-US". */
  language?: string;
  /** Initial audio state. Defaults to `true`. */
  audioEnabled?: boolean;
  /** Initial cloud-save content. Defaults to "" (no save yet), like a first-time player. */
  savedData?: string;
  /** Whether a rewarded ad grants its reward. Defaults to `true`. */
  rewardGranted?: boolean;
}

/** A `PlayablesHost` plus controls to simulate what YouTube would do. */
export interface LocalHost extends PlayablesHost {
  /** Every SDK call the game made, in order. */
  readonly calls: readonly LocalHostCall[];
  /** Current cloud-save content. */
  readonly savedData: string;
  /** Simulates YouTube pausing the game (backgrounding, opening a video, exiting). */
  pause(): void;
  /** Simulates YouTube resuming the game. */
  resume(): void;
  /** Simulates the player toggling mute in YouTube or on the device. */
  setAudioEnabled(enabled: boolean): void;
}

/**
 * In-memory stand-in for the Playables SDK, used for local development and tests.
 *
 * It keeps saves in memory only: the certification rules forbid any save mechanism other than
 * `saveData`, and this code ships in the game bundle.
 */
export function createLocalHost(options: LocalHostOptions = {}): LocalHost {
  const calls: LocalHostCall[] = [];
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  let audioEnabled = options.audioEnabled ?? true;
  let savedData = options.savedData ?? "";
  let paused = false;

  const subscribe = <T>(set: Set<T>, listener: T) => {
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  };

  return {
    IN_PLAYABLES_ENV: false,
    SDK_VERSION: "local",
    get calls() {
      return calls;
    },
    get savedData() {
      return savedData;
    },
    game: {
      firstFrameReady: () => {
        calls.push({ type: "firstFrameReady" });
      },
      gameReady: () => {
        calls.push({ type: "gameReady" });
      },
      loadData: () => {
        calls.push({ type: "loadData" });
        return Promise.resolve(savedData);
      },
      saveData: (data) => {
        calls.push({ type: "saveData", data });
        savedData = data;
        return Promise.resolve();
      },
    },
    system: {
      isAudioEnabled: () => audioEnabled,
      onAudioEnabledChange: (callback) => subscribe(audioListeners, callback),
      onPause: (callback) => subscribe(pauseListeners, callback),
      onResume: (callback) => subscribe(resumeListeners, callback),
      getLanguage: () => Promise.resolve(options.language ?? "en-US"),
    },
    engagement: {
      sendScore: ({ value }) => {
        calls.push({ type: "sendScore", value });
        return Promise.resolve();
      },
      openYTContent: ({ id, contentType }) => {
        calls.push({ type: "openYTContent", id, contentType });
        return Promise.resolve();
      },
    },
    health: {
      logError: () => {
        calls.push({ type: "logError" });
      },
      logWarning: () => {
        calls.push({ type: "logWarning" });
      },
    },
    ads: {
      requestInterstitialAd: () => {
        calls.push({ type: "requestInterstitialAd" });
        return Promise.resolve();
      },
      requestRewardedAd: (rewardId) => {
        calls.push({ type: "requestRewardedAd", rewardId });
        return Promise.resolve(options.rewardGranted ?? true);
      },
    },
    pause() {
      if (paused) return;
      paused = true;
      for (const listener of [...pauseListeners]) listener();
    },
    resume() {
      if (!paused) return;
      paused = false;
      for (const listener of [...resumeListeners]) listener();
    },
    setAudioEnabled(enabled) {
      if (enabled === audioEnabled) return;
      audioEnabled = enabled;
      for (const listener of [...audioListeners]) listener(enabled);
    },
  };
}

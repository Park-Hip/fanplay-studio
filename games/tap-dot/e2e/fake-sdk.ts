/**
 * CONTRACT FILE: shared by every factory game. Do not edit in a game; change the template.
 *
 * A stand-in for https://www.youtube.com/game_api/v1 that behaves like YouTube Playables
 * (`IN_PLAYABLES_ENV === true`) and records every call, so tests can check the integration the
 * certification reviewers check.
 */
export interface FakeSdkConfig {
  language?: string;
  audioEnabled?: boolean;
  savedData?: string;
}

export interface FakeSdkCall {
  type: string;
  at: number;
  args: unknown[];
}

export interface FakeSdkControls {
  readonly calls: FakeSdkCall[];
  readonly savedData: string;
  pause(): void;
  resume(): void;
  setAudioEnabled(enabled: boolean): void;
}

declare global {
  interface Window {
    __ytgameFake?: FakeSdkControls;
  }
}

/** Runs in the page. Must stay self-contained: it is serialized with `toString()`. */
function installFakeYtgame(config: FakeSdkConfig): void {
  const calls: FakeSdkCall[] = [];
  const pauseListeners = new Set<() => void>();
  const resumeListeners = new Set<() => void>();
  const audioListeners = new Set<(enabled: boolean) => void>();
  let savedData = config.savedData ?? "";
  let audioEnabled = config.audioEnabled ?? true;
  let loaded = false;

  const record = (type: string, ...args: unknown[]) => {
    calls.push({ type, at: performance.now(), args });
  };
  const subscribe = <T>(set: Set<T>, listener: T) => {
    set.add(listener);
    return () => {
      set.delete(listener);
    };
  };

  Object.assign(window, {
    ytgame: {
      IN_PLAYABLES_ENV: true,
      SDK_VERSION: "fake",
      game: {
        firstFrameReady: () => {
          record("firstFrameReady");
        },
        gameReady: () => {
          record("gameReady");
        },
        loadData: () => {
          record("loadData");
          loaded = true;
          return Promise.resolve(savedData);
        },
        saveData: (data: string) => {
          record("saveData", data);
          // The real SDK rejects saves made before a successful load.
          if (!loaded) return Promise.reject(new Error("saveData before loadData"));
          savedData = data;
          return Promise.resolve();
        },
      },
      system: {
        isAudioEnabled: () => audioEnabled,
        onAudioEnabledChange: (cb: (enabled: boolean) => void) => subscribe(audioListeners, cb),
        onPause: (cb: () => void) => subscribe(pauseListeners, cb),
        onResume: (cb: () => void) => subscribe(resumeListeners, cb),
        getLanguage: () => {
          record("getLanguage");
          return Promise.resolve(config.language ?? "en-US");
        },
      },
      engagement: {
        sendScore: (score: { value: number }) => {
          record("sendScore", score);
          return Promise.resolve();
        },
        openYTContent: (content: unknown) => {
          record("openYTContent", content);
          return Promise.resolve();
        },
      },
      health: {
        logError: () => {
          record("logError");
        },
        logWarning: () => {
          record("logWarning");
        },
      },
      ads: {
        requestInterstitialAd: () => {
          record("requestInterstitialAd");
          return Promise.resolve();
        },
        requestRewardedAd: (rewardId: string) => {
          record("requestRewardedAd", rewardId);
          return Promise.resolve(true);
        },
      },
    },
    __ytgameFake: {
      calls,
      get savedData() {
        return savedData;
      },
      pause: () => {
        for (const listener of [...pauseListeners]) listener();
      },
      resume: () => {
        for (const listener of [...resumeListeners]) listener();
      },
      setAudioEnabled: (enabled: boolean) => {
        audioEnabled = enabled;
        for (const listener of [...audioListeners]) listener(enabled);
      },
    } satisfies FakeSdkControls,
  });
}

export function fakeSdkScript(config: FakeSdkConfig): string {
  return `(${installFakeYtgame.toString()})(${JSON.stringify(config)});`;
}

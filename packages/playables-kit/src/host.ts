// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="../types/ytgame.d.ts" />

export interface PlayablesHost {
  readonly IN_PLAYABLES_ENV: boolean;
  readonly SDK_VERSION: string;
  readonly game: {
    firstFrameReady(): void;
    gameReady(): void;
    loadData(): Promise<string>;
    saveData(data: string): Promise<void>;
  };
  readonly system: {
    isAudioEnabled(): boolean;
    onAudioEnabledChange(callback: (isAudioEnabled: boolean) => void): () => void;
    onPause(callback: () => void): () => void;
    onResume(callback: () => void): () => void;
    getLanguage(): Promise<string>;
  };
  readonly engagement: {
    sendScore(score: { value: number }): Promise<void>;
    openYTContent(content: { id: string; contentType?: ContentType }): Promise<void>;
  };
  readonly health: {
    logError(): void;
    logWarning(): void;
  };
  readonly ads: {
    requestInterstitialAd(): Promise<void>;
    requestRewardedAd(rewardId: string): Promise<boolean>;
  };
}

export const ContentType = {
  VIDEO: 0,
  PLAYABLE: 1,
} as const;
export type ContentType = (typeof ContentType)[keyof typeof ContentType];

type AssertAssignable<T extends U, U> = T;

export type SdkCompat = AssertAssignable<typeof ytgame, PlayablesHost>;

export const PLAYABLES_SDK_URL = "https://www.youtube.com/game_api/v1";

export function findPlayablesSdk(scope: object = globalThis): PlayablesHost | undefined {
  const candidate = (scope as { ytgame?: PlayablesHost }).ytgame;
  return candidate?.IN_PLAYABLES_ENV === true ? candidate : undefined;
}

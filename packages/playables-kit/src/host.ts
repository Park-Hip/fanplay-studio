// The official typings are a global script, not a module, so they can only be pulled in by
// reference. This makes `ytgame` visible to every package that imports the kit.
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="../types/ytgame.d.ts" />

/**
 * The subset of the YouTube Playables SDK (`window.ytgame`) that the kit depends on.
 *
 * It is a structural mirror of the official typings in `types/ytgame.d.ts`, so the real SDK
 * object satisfies it as-is (see `SdkCompat` below), and a local in-memory host can stand in for
 * it during development and tests.
 *
 * @see https://developers.google.com/youtube/gaming/playables/reference/sdk
 */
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

/**
 * Runtime values of `ytgame.engagement.ContentType`.
 *
 * The official typings declare it as an ambient `const enum`, which cannot be referenced under
 * `isolatedModules`, so the values are restated here in declaration order (VIDEO, PLAYABLE).
 */
export const ContentType = {
  VIDEO: 0,
  PLAYABLE: 1,
} as const;
export type ContentType = (typeof ContentType)[keyof typeof ContentType];

type AssertAssignable<T extends U, U> = T;

/**
 * Compile-time proof that the official SDK object is a valid `PlayablesHost`.
 * If Google changes the SDK in an incompatible way, `pnpm typecheck` fails here.
 */
export type SdkCompat = AssertAssignable<typeof ytgame, PlayablesHost>;

/** Script URL of the Playables SDK. It MUST be loaded before any game code. */
export const PLAYABLES_SDK_URL = "https://www.youtube.com/game_api/v1";

/**
 * Returns the real SDK when the game runs inside YouTube Playables, otherwise `undefined`.
 *
 * Outside of YouTube the SDK script still loads but runs as a no-op with
 * `IN_PLAYABLES_ENV === false`, so it must not be used as a host there.
 */
export function findPlayablesSdk(scope: object = globalThis): PlayablesHost | undefined {
  const candidate = (scope as { ytgame?: PlayablesHost }).ytgame;
  return candidate?.IN_PLAYABLES_ENV === true ? candidate : undefined;
}

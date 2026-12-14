import type Phaser from "phaser";
import {
  publishDebugState,
  registerLevelPlaythrough,
  type ScreenPoint,
} from "@fanplay/playables-kit/test-hooks";
import { LEVEL_COUNT, levelByNumber, type Step } from "./data/levels.ts";
import type { SaveData } from "./kit.ts";

export interface HookAccess {
  /** Everything the gameplay tests read, in one serializable record. */
  gameState(): Readonly<Record<string, unknown>>;
  /** Monkey-test invariants: non-empty strings list what broke. */
  invariants(): string[];
  readSave(): SaveData;
  writeSample(): Promise<SaveData>;
  currentLevel(): number;
  status(): "playing" | "won";
  solutionPoint(levelNumber: number, step: Step): ScreenPoint;
  nextLevelPoint(): ScreenPoint | null;
  language: string;
}

/** Publishes the Playables debug state, save round trip, invariants and playthrough hook. */
export function publishGameHooks(scene: Phaser.Scene, access: HookAccess): void {
  const phaser = scene.game;
  const sound = scene.sound;
  publishDebugState<SaveData>(
    {
      get frame() {
        return phaser.loop.frame;
      },
      get paused() {
        return phaser.isPaused;
      },
      get muted() {
        return sound.mute;
      },
      language: access.language,
      get game() {
        return access.gameState();
      },
    },
    {
      game: scene.game,
      save: {
        read: () => access.readSave(),
        writeSample: () => access.writeSample(),
      },
      checkInvariants: () => access.invariants(),
    },
  );
  registerLevelPlaythrough<Step>({
    levelCount: () => LEVEL_COUNT,
    currentLevel: () => access.currentLevel(),
    status: () => access.status(),
    solution: (levelNumber) => levelByNumber(levelNumber).solution,
    pointFor: (step) => access.solutionPoint(access.currentLevel(), step),
    nextLevelPoint: () => access.nextLevelPoint(),
  });
}

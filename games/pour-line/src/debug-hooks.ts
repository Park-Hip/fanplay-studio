import type Phaser from "phaser";
import { publishDebugState, registerLevelPlaythrough } from "@fanplay/playables-kit/test-hooks";
import type { GlassBox } from "./glass-view.ts";
import type { SaveData } from "./kit.ts";
import { pixelRatio } from "./viewport.ts";

export type HookPhase = "menu" | "playing" | "cleared" | "won";
interface Point {
  x: number;
  y: number;
}

/** Live accessors the scene hands to the E2E debug hooks. All values are read-only. */
export interface HookSource {
  readonly game: Phaser.Game;
  readonly sound: Phaser.Sound.BaseSoundManager;
  readonly language: string;
  phase(): HookPhase;
  level(): number;
  pours(): number;
  target(): number;
  amounts(): readonly number[];
  caps(): readonly number[];
  selected(): number;
  levelsCleared(): number;
  bestPours(levelId: number): number;
  bestScore(): number;
  glasses(): readonly GlassBox[];
  restartPoint(): Point;
  panelButton(): Point | null;
  resultText(): string;
  texts(): readonly string[];
  levelCount(): number;
  solution(level: number): readonly number[];
  glassCenter(index: number): Point;
  readSave(): SaveData;
  writeSample(): Promise<SaveData>;
}

/** Publishes the shared DebugState plus the game-specific fields the gameplay tests read. */
export function publishGameHooks(source: HookSource): void {
  const ratio = pixelRatio();
  const css = (point: Point): Point => ({ x: point.x / ratio, y: point.y / ratio });
  const gameState = (): Record<string, unknown> => {
    const button = source.panelButton();
    return {
      phase: source.phase(),
      level: source.level(),
      pours: source.pours(),
      target: source.target(),
      amounts: source.amounts().join(","),
      caps: source.caps().join(","),
      selected: source.selected(),
      levelsCleared: source.levelsCleared(),
      bestPours1: source.bestPours(1),
      bestPours2: source.bestPours(2),
      bestPours3: source.bestPours(3),
      bestScore: source.bestScore(),
      glasses: source.glasses().map((box) => ({
        ...css({ x: box.x, y: box.y }),
        bottom: box.bottom / ratio,
        height: box.height / ratio,
        width: box.width / ratio,
        cap: box.cap,
        line: box.line === null ? null : box.line / ratio,
      })),
      restartButton: css(source.restartPoint()),
      nextButton: button === null ? null : css(button),
      resultText: source.resultText(),
      texts: [...source.texts()],
    };
  };
  const phaser = source.game;
  publishDebugState<SaveData>(
    {
      get frame() {
        return phaser.loop.frame;
      },
      get paused() {
        return phaser.isPaused;
      },
      get muted() {
        return source.sound.mute;
      },
      language: source.language,
      get game() {
        return gameState();
      },
    },
    {
      game: source.game,
      save: {
        read: () => source.readSave(),
        writeSample: () => source.writeSample(),
      },
    },
  );
  registerLevelPlaythrough<number>({
    levelCount: () => source.levelCount(),
    currentLevel: () => source.level(),
    status: () => (source.phase() === "cleared" || source.phase() === "won" ? "won" : "playing"),
    solution: (level) => source.solution(level),
    pointFor: (index) => css(source.glassCenter(index)),
    nextLevelPoint: () => {
      const button = source.panelButton();
      return button === null ? null : css(button);
    },
  });
}

import Phaser from "phaser";
import {
  publishDebugState,
  registerLevelPlaythrough,
  type ScreenPoint,
} from "@fanplay/playables-kit/test-hooks";
import { BottomButtons } from "../button-view.ts";
import { BoardView, GAME_FONT_FAMILY } from "../grid-view.ts";
import { PlantView } from "../plant-view.ts";
import { stringsFor, type Strings } from "../i18n.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import {
  computeReachable,
  indexOfKind,
  initialRotations,
  isPipe,
  openingsFor,
  parseTiles,
  rotatedRotations,
  type TileInfo,
} from "../pipe-logic.ts";
import { LEVELS, levelByNumber, type Level, type Step } from "../spec.ts";
import { visualAssetStates } from "../visual-assets.ts";
import { pixelRatio } from "../viewport.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

const BACKGROUND = 0x17352a;
type TextStyle = Phaser.Types.GameObjects.Text.TextStyle;

function clampLevel(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(LEVELS.length, Math.max(1, Math.trunc(value)));
}

export class PlayScene extends Phaser.Scene {
  private save!: SaveData;
  private language!: Language;
  private strings!: Strings;
  private level: Level = levelByNumber(1);
  private tiles: TileInfo[] = [];
  private rotations: number[] = [];
  private goalIndex = 0;
  private won = false;
  private titleText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private instructionText!: Phaser.GameObjects.Text;
  private winText!: Phaser.GameObjects.Text;
  private board!: BoardView;
  private bottom!: BottomButtons;
  private plant!: PlantView;

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    const highest = clampLevel(data.save.highestLevel);
    const sessions = data.save.sessions;
    this.save = { sessions, highestLevel: highest };
    this.language = data.language;
    this.strings = stringsFor(data.language);
    this.level = levelByNumber(highest);
    this.won = false;
  }

  create(): void {
    this.cameras.main.setBackgroundColor(BACKGROUND);
    this.plant = new PlantView(this);
    this.titleText = this.makeText(this.strings.title, "#f4f6ff", "700");
    this.levelText = this.makeText("", "#f4f6ff", "700");
    this.instructionText = this.makeText(this.strings.instruction, "#f4f6ff");
    this.winText = this.makeText("", "#ffd66b", "700").setVisible(false);
    this.board = new BoardView(this, (index) => {
      this.onCellTap(index);
    });
    const labels = { next: this.strings.nextLevel, replay: this.strings.replay };
    this.bottom = new BottomButtons(this, labels, this.handleNextTap, this.handleReplayTap);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });
    this.loadLevel(this.level);
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishHooks();
    this.registerPlaythrough();
  }

  private makeText(text: string, color: string, weight?: string): Phaser.GameObjects.Text {
    const style: TextStyle = { fontFamily: GAME_FONT_FAMILY, color, align: "center" };
    if (weight) style.fontStyle = weight;
    return this.add.text(0, 0, text, style).setOrigin(0.5).setDepth(30);
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    const rows: readonly (readonly [Phaser.GameObjects.Text, number, number])[] = [
      [this.titleText, 0.07, 0.055],
      [this.levelText, 0.13, 0.045],
      [this.instructionText, 0.19, 0.042],
      [this.winText, 0.76, 0.052],
    ];
    for (const [text, yFactor, sizeFactor] of rows) {
      text
        .setPosition(width / 2, height * yFactor)
        .setFontSize(`${String(Math.round(unit * sizeFactor))}px`)
        .setWordWrapWidth(width * 0.9);
    }
    if (this.board.size > 0) {
      this.board.layout(width, height, this.level.cols, this.level.rows);
      this.plant.layout(this.board.centerOf(this.goalIndex), this.board.stepSize);
    }
    this.bottom.layout(width, height, unit, this.won && this.level.id < LEVELS.length);
  };

  private loadLevel(level: Level): void {
    this.level = level;
    this.tiles = parseTiles(level.tiles);
    this.rotations = initialRotations(this.tiles);
    this.goalIndex = indexOfKind(this.tiles, "goal");
    this.won = false;
    this.levelText.setText(`${this.strings.level} ${String(level.id)}`);
    this.instructionText.setText(this.strings.instruction).setVisible(true);
    this.winText.setVisible(false);
    this.board.rebuild(level.cols * level.rows);
    this.plant.reset();
    this.layout();
    this.syncReachable();
  }

  private syncReachable(): boolean {
    const reachable = computeReachable(
      this.tiles,
      this.rotations,
      this.level.cols,
      this.level.rows,
    );
    const isWon = reachable.has(this.goalIndex);
    this.won = isWon;
    const openings = this.tiles.map((tile, index) =>
      openingsFor(tile, this.rotations[index] ?? tile.baseRotation),
    );
    this.board.refresh({
      cols: this.level.cols,
      rows: this.level.rows,
      tiles: this.tiles,
      openings,
      reachable,
      won: isWon,
    });
    return isWon;
  }

  private onCellTap(index: number): void {
    if (this.won) return;
    const tile = this.tiles[index];
    if (!tile || !isPipe(tile)) return;
    this.rotations = rotatedRotations(this.tiles, this.rotations, index);
    this.board.pulse(index);
    if (this.syncReachable()) {
      this.winLevel();
    }
  }

  private winLevel(): void {
    const isLast = this.level.id >= LEVELS.length;
    this.instructionText.setVisible(false);
    this.winText.setText(isLast ? this.strings.allClear : this.strings.won).setVisible(true);
    this.persistWin();
    this.layout();
    this.plant.bounce();
  }

  private readonly handleReplayTap = (): void => {
    this.rotations = initialRotations(this.tiles);
    this.won = false;
    this.winText.setVisible(false);
    this.instructionText.setText(this.strings.instruction).setVisible(true);
    this.plant.reset();
    this.syncReachable();
    this.layout();
  };

  private readonly handleNextTap = (): void => {
    if (!this.won || this.level.id >= LEVELS.length) return;
    this.loadLevel(levelByNumber(this.level.id + 1));
  };

  private persistWin(): void {
    const nextHighest = clampLevel(Math.max(this.save.highestLevel, this.level.id + 1));
    this.save = { ...this.save, highestLevel: nextHighest };
    void kit.save.save({ ...this.save }).catch(() => undefined);
  }

  private cssPoint(point: { x: number; y: number }): ScreenPoint {
    const ratio = pixelRatio();
    return { x: point.x / ratio, y: point.y / ratio };
  }

  private registerPlaythrough(): void {
    registerLevelPlaythrough<Step>({
      levelCount: () => LEVELS.length,
      currentLevel: () => this.level.id,
      status: () => (this.won ? "won" : "playing"),
      pointFor: (step) => this.cssPoint(this.board.centerOf(step.cell)),
      nextLevelPoint: () => {
        if (!this.won || this.level.id >= LEVELS.length) return null;
        return this.cssPoint(this.bottom.next.centerPoint);
      },
    });
  }

  private publishHooks(): void {
    const phaser = this.game;
    const sound = this.sound;
    const language = this.language;
    const game = (): {
      level: number;
      status: string;
      rotations: number[];
      replayPoint: ScreenPoint;
      visualAssets: ReturnType<typeof visualAssetStates>;
    } => ({
      level: this.level.id,
      status: this.won ? "won" : "playing",
      rotations: [...this.rotations],
      replayPoint: this.cssPoint(this.bottom.replay.centerPoint),
      visualAssets: visualAssetStates(this.plant.refs, this.plant.images, (id) =>
        this.textures.exists(id),
      ),
    });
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
        language,
        get game() {
          return game();
        },
      },
      {
        game: this.game,
        save: {
          read: () => ({ ...this.save }),
          writeSample: async () => {
            const next: SaveData = { ...this.save, sessions: this.save.sessions + 1 };
            this.save = next;
            await kit.save.save(next);
            return { ...next };
          },
        },
      },
    );
  }
}

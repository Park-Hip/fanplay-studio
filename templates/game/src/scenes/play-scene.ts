import Phaser from "phaser";
import {
  publishDebugState,
  registerLevelPlaythrough,
  type ScreenPoint,
} from "@fanplay/playables-kit/test-hooks";
import { GAME_FONT_FAMILY, GridView } from "../grid-view.ts";
import { stringsFor, type Strings } from "../i18n.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import { LEVELS, levelByNumber, type Level, type Step } from "../spec.ts";
import {
  layoutVisualImages,
  visualAssetStates,
  visualRefsFromRegistry,
  type VisualAssetRef,
} from "../visual-assets.ts";
import { pixelRatio } from "../viewport.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

/**
 * Minimal placeholder gameplay: tap the glowing cell, then the next glowing cell, following each
 * level's stored `solution` in `design/spec.json`. It exists so the template passes the shared
 * playthrough contract out of the box; the implement agent replaces this scene with the game in
 * `GAME_DESIGN.md`, keeping the debug state and playthrough hook registration pattern.
 */
export class PlayScene extends Phaser.Scene {
  private save!: SaveData;
  private language!: Language;
  private strings!: Strings;
  private level: Level = levelByNumber(1);
  private stepIndex = 0;
  private won = false;
  private titleText!: Phaser.GameObjects.Text;
  private levelText!: Phaser.GameObjects.Text;
  private instructionText!: Phaser.GameObjects.Text;
  private winText!: Phaser.GameObjects.Text;
  private grid!: GridView;
  private nextZone!: Phaser.GameObjects.Zone;
  private nextBox!: Phaser.GameObjects.Rectangle;
  private nextText!: Phaser.GameObjects.Text;
  private nextCenter: ScreenPoint = { x: 0, y: 0 };
  private visualRefs: VisualAssetRef[] = [];
  private visualImages: { id: string; image: Phaser.GameObjects.Image }[] = [];

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    this.save = { ...data.save };
    this.language = data.language;
    this.strings = stringsFor(data.language);
    this.level = levelByNumber(1);
    this.stepIndex = 0;
    this.won = false;
  }

  create(): void {
    this.visualRefs = visualRefsFromRegistry(this.registry.get("visualAssets") as unknown);
    this.visualImages = [];
    for (const ref of this.visualRefs) {
      if (!this.textures.exists(ref.id)) continue;
      const image = this.add.image(0, 0, ref.id).setOrigin(0.5);
      this.visualImages.push({ id: ref.id, image });
    }
    this.titleText = this.makeText(this.strings.title, "#f4f6ff", "700");
    this.levelText = this.makeText("", "#f4f6ff", "700");
    this.instructionText = this.makeText(this.strings.instruction, "#a9b0d6");
    this.winText = this.makeText("", "#ffd66b", "700").setVisible(false);
    this.grid = new GridView(this, (index) => {
      this.onCellTap(index);
    });
    this.grid.rebuild(this.level.cols * this.level.rows);

    this.nextBox = this.add.rectangle(0, 0, 10, 10, 0xffc83d).setOrigin(0.5).setVisible(false);
    this.nextText = this.makeText(this.strings.nextLevel, "#141830", "700").setVisible(false);
    this.nextZone = this.add.zone(0, 0, 10, 10).setOrigin(0.5);
    this.nextZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.onNextTap();
    });
    this.hideNextButton();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });
    this.layout();
    this.renderLevel();

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishHooks();
    this.registerPlaythrough();
  }

  private makeText(text: string, color: string, weight?: string): Phaser.GameObjects.Text {
    return this.add
      .text(0, 0, text, {
        fontFamily: GAME_FONT_FAMILY,
        ...(weight ? { fontStyle: weight } : {}),
        color,
        align: "center",
      })
      .setOrigin(0.5);
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    const wrapWidth = width * 0.86;
    this.titleText
      .setPosition(width / 2, height * 0.07)
      .setFontSize(`${String(Math.round(unit * 0.055))}px`)
      .setWordWrapWidth(wrapWidth);
    this.levelText
      .setPosition(width / 2, height * 0.145)
      .setFontSize(`${String(Math.round(unit * 0.045))}px`)
      .setWordWrapWidth(wrapWidth);
    this.instructionText
      .setPosition(width / 2, height * 0.205)
      .setFontSize(`${String(Math.round(unit * 0.042))}px`)
      .setWordWrapWidth(wrapWidth);
    this.winText
      .setPosition(width / 2, height * 0.79)
      .setFontSize(`${String(Math.round(unit * 0.052))}px`)
      .setWordWrapWidth(wrapWidth);
    this.grid.layout(width, height, this.level.cols, this.level.rows);
    layoutVisualImages(this.visualImages, width, unit);

    const nextWidth = Math.min(width * 0.66, unit * 0.78);
    const nextHeight = Math.max(unit * 0.11, height * 0.07);
    const nextY = height * 0.9;
    this.nextBox.setPosition(width / 2, nextY).setSize(nextWidth, nextHeight);
    this.nextText
      .setPosition(width / 2, nextY)
      .setFontSize(`${String(Math.round(unit * 0.045))}px`)
      .setWordWrapWidth(nextWidth * 0.9);
    this.nextZone.setPosition(width / 2, nextY).setSize(nextWidth, nextHeight);
    this.nextCenter = { x: width / 2, y: nextY };
  };

  private renderLevel(): void {
    this.stepIndex = 0;
    this.won = false;
    this.levelText.setText(`${this.strings.level} ${String(this.level.id)}`);
    this.instructionText.setText(this.strings.instruction).setVisible(true);
    this.winText.setVisible(false);
    this.hideNextButton();
    this.grid.setInteractive(true);
    this.highlightCurrent();
  }

  private highlightCurrent(): void {
    this.grid.highlight(this.level.solution[this.stepIndex]?.cell);
  }

  private onCellTap(index: number): void {
    if (this.won) return;
    if (this.level.solution[this.stepIndex]?.cell !== index) return;
    this.stepIndex += 1;
    if (this.stepIndex >= this.level.solution.length) {
      this.winLevel();
      return;
    }
    this.highlightCurrent();
  }

  private winLevel(): void {
    this.won = true;
    const isLast = this.level.id >= LEVELS.length;
    this.grid.markWon();
    this.instructionText.setVisible(false);
    this.winText.setText(isLast ? this.strings.allClear : this.strings.won).setVisible(true);
    if (!isLast) this.showNextButton();
  }

  private showNextButton(): void {
    this.nextBox.setVisible(true);
    this.nextText.setVisible(true);
    this.nextZone.setInteractive({ useHandCursor: true });
  }

  private hideNextButton(): void {
    this.nextBox.setVisible(false);
    this.nextText.setVisible(false);
    this.nextZone.disableInteractive();
  }

  private onNextTap(): void {
    if (!this.won || this.level.id >= LEVELS.length) return;
    this.level = levelByNumber(this.level.id + 1);
    if (this.grid.size !== this.level.cols * this.level.rows) {
      this.grid.rebuild(this.level.cols * this.level.rows);
    }
    this.layout();
    this.renderLevel();
  }

  /** Layout lookup only: CSS-pixel center of a grid cell in the current layout. */
  private pointForCell(cellIndex: number): ScreenPoint {
    const ratio = pixelRatio();
    const center = this.grid.centerOf(cellIndex);
    return { x: center.x / ratio, y: center.y / ratio };
  }

  private registerPlaythrough(): void {
    registerLevelPlaythrough<Step>({
      levelCount: () => LEVELS.length,
      currentLevel: () => this.level.id,
      status: () => (this.won ? "won" : "playing"),
      pointFor: (step) => this.pointForCell(step.cell),
      nextLevelPoint: () => {
        if (!this.won || this.level.id >= LEVELS.length) return null;
        const ratio = pixelRatio();
        return { x: this.nextCenter.x / ratio, y: this.nextCenter.y / ratio };
      },
    });
  }

  private publishHooks(): void {
    const phaser = this.game;
    const sound = this.sound;
    const language = this.language;
    const game = (): {
      level: number;
      step: number;
      status: string;
      visualAssets: ReturnType<typeof visualAssetStates>;
    } => ({
      level: this.level.id,
      step: this.stepIndex,
      status: this.won ? "won" : "playing",
      visualAssets: visualAssetStates(this.visualRefs, this.visualImages, (id) =>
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
            const next: SaveData = { sessions: this.save.sessions + 1 };
            this.save = next;
            await kit.save.save(next);
            return { ...next };
          },
        },
      },
    );
  }
}

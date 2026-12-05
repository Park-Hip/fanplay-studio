import type Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import { fontSize, THEME } from "./theme.ts";

export type Phase = "menu" | "playing";

const LOGO_BASE_RADIUS = 100;

export interface HudValues {
  cleared: number;
  total: number;
  level: number;
  moves: number;
}

/** All on-screen text and the play button. Owns layout so every aspect ratio works. */
export class Hud {
  private readonly logo: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly progress: Phaser.GameObjects.Text;
  private readonly button: Phaser.GameObjects.Container;
  private readonly buttonPlate: Phaser.GameObjects.Rectangle;
  private readonly buttonLabel: Phaser.GameObjects.Text;
  private readonly level: Phaser.GameObjects.Text;
  private readonly moves: Phaser.GameObjects.Text;
  private phase: Phase = "menu";
  private values: HudValues = { cleared: 0, total: 0, level: 1, moves: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly strings: Strings,
  ) {
    const text = (color: string, weight = "700") =>
      scene.add
        .text(0, 0, "", { fontFamily: THEME.fontFamily, fontStyle: weight, color })
        .setOrigin(0.5)
        .setDepth(10);
    // Four tiles, one per colour of the board, suggesting the grid without drawing it twice.
    this.logo = scene.add.container(0, 0).setDepth(10);
    const tileColors = [THEME.mainBlock, THEME.blockA, THEME.blockB, THEME.goal];
    tileColors.forEach((color, index) => {
      const tile = scene.add
        .rectangle((index % 2) * 46 - 23, Math.floor(index / 2) * 46 - 23, 38, 38, color)
        .setOrigin(0.5);
      this.logo.add(tile);
    });
    this.logo.setAngle(-8);

    this.buttonPlate = scene.add
      .rectangle(0, 0, 100, 40, THEME.accent)
      .setStrokeStyle(3, THEME.accentDeep)
      .setOrigin(0.5);
    this.buttonLabel = scene.add
      .text(0, 0, "", { fontFamily: THEME.fontFamily, fontStyle: "800", color: THEME.boardText })
      .setOrigin(0.5);
    this.button = scene.add.container(0, 0, [this.buttonPlate, this.buttonLabel]).setDepth(10);

    this.title = text(THEME.text, "800").setText(strings.title);
    this.progress = text(THEME.textMuted, "600");
    this.level = text(THEME.text, "800").setOrigin(0, 0);
    this.moves = text(THEME.text, "800").setOrigin(1, 0);
  }

  /**
   * Places everything. The menu is stacked downwards from the title using measured text heights:
   * fixed fractions of the screen collide at some aspect ratios, especially in Vietnamese.
   */
  layout(width: number, height: number): void {
    const unit = Math.min(width, height);
    const margin = unit * 0.05;
    const gap = unit * 0.022;

    this.title.setFontSize(fontSize(width, height, 0.1));
    this.progress
      .setFontSize(fontSize(width, height, 0.045))
      .setText(this.strings.levelsCleared(this.values.cleared, this.values.total));
    this.buttonLabel.setFontSize(fontSize(width, height, 0.05));
    this.level.setFontSize(fontSize(width, height, 0.042));
    this.moves.setFontSize(fontSize(width, height, 0.042));

    const titleY = height * 0.36;
    this.title.setPosition(width / 2, titleY);
    this.progress.setPosition(
      width / 2,
      titleY + this.title.displayHeight / 2 + gap + this.progress.displayHeight / 2,
    );

    const logoSize = unit * 0.08;
    this.logo
      .setScale((logoSize * 2) / LOGO_BASE_RADIUS)
      .setPosition(width / 2, titleY - this.title.displayHeight / 2 - gap - logoSize);

    const buttonHeight = unit * 0.128;
    this.buttonPlate.setSize(Math.min(width * 0.7, unit * 0.55), buttonHeight);
    const afterProgress =
      this.progress.y + this.progress.displayHeight / 2 + gap + buttonHeight / 2;
    this.button.setPosition(width / 2, Math.max(height * 0.71, afterProgress));

    this.level.setPosition(margin, margin);
    this.moves.setPosition(width - margin, margin);
  }

  show(phase: Phase, values: HudValues): void {
    this.phase = phase;
    this.values = values;
    const playing = phase === "playing";
    this.logo.setVisible(!playing);
    this.title.setVisible(!playing);
    this.progress.setVisible(!playing);
    this.button.setVisible(!playing);
    this.level.setVisible(playing);
    this.moves.setVisible(playing);

    if (playing) {
      this.level.setText(this.strings.level(values.level));
      this.setMoves(values.moves);
    } else {
      this.progress.setText(this.strings.levelsCleared(values.cleared, values.total));
      this.buttonLabel.setText(this.strings.play);
    }
    this.layout(this.scene.scale.width, this.scene.scale.height);
  }

  setMoves(moves: number): void {
    this.values = { ...this.values, moves };
    this.moves.setText(this.strings.moves(moves));
  }
}

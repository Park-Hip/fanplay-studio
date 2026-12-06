import type Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import { fontSize, THEME } from "./theme.ts";

export type Phase = "menu" | "playing" | "cleared";

const LOGO_BASE_RADIUS = 100;

export interface HudValues {
  cleared: number;
  total: number;
  level: number;
  moves: number;
  par: number;
  won: boolean;
}

/** All on-screen text and the play button. Owns layout so every aspect ratio works. */
export class Hud {
  private readonly logo: Phaser.GameObjects.Container;
  private readonly title: Phaser.GameObjects.Text;
  private readonly progress: Phaser.GameObjects.Text;
  private readonly button: Phaser.GameObjects.Container;
  private readonly buttonPlate: Phaser.GameObjects.Rectangle;
  private readonly buttonLabel: Phaser.GameObjects.Text;
  private readonly restart: Phaser.GameObjects.Container;
  private readonly restartPlate: Phaser.GameObjects.Rectangle;
  private readonly restartLabel: Phaser.GameObjects.Text;
  private readonly level: Phaser.GameObjects.Text;
  private readonly moves: Phaser.GameObjects.Text;
  private readonly result: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly scene: Phaser.Scene;
  private readonly strings: Strings;
  private phase: Phase = "menu";
  private values: HudValues = { cleared: 0, total: 0, level: 1, moves: 0, par: 0, won: false };

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.scene = scene;
    this.strings = strings;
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

    this.restartPlate = scene.add
      .rectangle(0, 0, 100, 34, THEME.accentDeep)
      .setStrokeStyle(2, THEME.accent)
      .setOrigin(0.5);
    this.restartLabel = scene.add
      .text(0, 0, strings.restart, {
        fontFamily: THEME.fontFamily,
        fontStyle: "800",
        color: THEME.boardText,
      })
      .setOrigin(0.5);
    this.restart = scene.add
      .container(0, 0, [this.restartPlate, this.restartLabel])
      .setDepth(10)
      .setVisible(false);

    this.title = text(THEME.text, "800").setText(strings.title);
    this.progress = text(THEME.textMuted, "600");
    this.level = text(THEME.text, "800").setOrigin(0, 0);
    this.moves = text(THEME.text, "800").setOrigin(1, 0);
    this.result = text(THEME.text, "800");
    this.detail = text(THEME.textMuted, "700");
  }

  /**
   * Places everything. Screens are stacked downwards from the title using measured text heights:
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
    this.restartLabel.setFontSize(fontSize(width, height, 0.04));
    this.level.setFontSize(fontSize(width, height, 0.042));
    this.moves.setFontSize(fontSize(width, height, 0.042));
    this.result.setFontSize(fontSize(width, height, 0.085));
    this.detail.setFontSize(fontSize(width, height, 0.045));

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

    const restartHeight = unit * 0.09;
    this.restartPlate.setSize(Math.min(width * 0.6, unit * 0.36), restartHeight);
    this.restart.setPosition(width / 2, height - margin - restartHeight / 2);

    if (this.phase === "cleared") {
      const resultY = height * 0.4;
      this.result.setPosition(width / 2, resultY);
      this.detail.setPosition(
        width / 2,
        resultY + this.result.displayHeight / 2 + gap + this.detail.displayHeight / 2,
      );
      const afterDetail =
        this.detail.y + this.detail.displayHeight / 2 + gap * 2 + buttonHeight / 2;
      this.button.setPosition(width / 2, Math.max(height * 0.7, afterDetail));
    } else {
      const afterProgress =
        this.progress.y + this.progress.displayHeight / 2 + gap + buttonHeight / 2;
      this.button.setPosition(width / 2, Math.max(height * 0.71, afterProgress));
    }

    this.level.setPosition(margin, margin);
    this.moves.setPosition(width - margin, margin);
  }

  show(phase: Phase, values: HudValues): void {
    this.phase = phase;
    this.values = values;
    const menu = phase === "menu";
    const playing = phase === "playing";
    const cleared = phase === "cleared";

    this.logo.setVisible(menu);
    this.title.setVisible(menu);
    this.progress.setVisible(menu);
    this.button.setVisible(menu || cleared);
    this.restart.setVisible(playing);
    this.level.setVisible(playing);
    this.moves.setVisible(playing);
    this.result.setVisible(cleared);
    this.detail.setVisible(cleared);

    if (playing) {
      this.level.setText(this.strings.level(values.level, values.par));
      this.setMoves(values.moves);
    } else if (cleared) {
      this.result.setText(values.won ? this.strings.wonTitle : this.strings.clearedTitle);
      this.detail.setText(
        values.won
          ? this.strings.wonDetail(values.moves, values.par, values.total)
          : this.strings.clearedDetail(values.moves, values.par),
      );
      this.buttonLabel.setText(values.won ? this.strings.playAgain : this.strings.next);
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

  /** The on-screen result line (moves + par), for tests to check the UI actually shows it. */
  get resultText(): string {
    return this.detail.visible ? this.detail.text : "";
  }

  /** True when a pointer (Phaser screen pixels) is on the on-screen restart button. */
  restartHit(x: number, y: number): boolean {
    if (!this.restart.visible) return false;
    return (
      Math.abs(x - this.restart.x) <= this.restartPlate.width / 2 &&
      Math.abs(y - this.restart.y) <= this.restartPlate.height / 2
    );
  }

  /** Centre of the restart button in Phaser screen pixels, so tests can tap it. */
  restartButtonPoint(): { x: number; y: number } {
    return { x: this.restart.x, y: this.restart.y };
  }

  /** Every text string currently on screen, for the language test to read the real UI. */
  visibleTexts(): string[] {
    const items: { text: Phaser.GameObjects.Text; shown: boolean }[] = [
      { text: this.title, shown: this.title.visible },
      { text: this.progress, shown: this.progress.visible },
      { text: this.level, shown: this.level.visible },
      { text: this.moves, shown: this.moves.visible },
      { text: this.result, shown: this.result.visible },
      { text: this.detail, shown: this.detail.visible },
      { text: this.buttonLabel, shown: this.button.visible },
      { text: this.restartLabel, shown: this.restart.visible },
    ];
    return items
      .filter((item) => item.shown && item.text.text !== "")
      .map((item) => item.text.text);
  }
}

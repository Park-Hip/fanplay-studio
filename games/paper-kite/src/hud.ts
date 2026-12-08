import type Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import { fontSize, THEME } from "./theme.ts";

type Phase = "menu" | "playing" | "over";

/** All on-screen text. Owns layout so every aspect ratio is handled in one place. */
export class Hud {
  private readonly title: Phaser.GameObjects.Text;
  private readonly subtitle: Phaser.GameObjects.Text;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly score: Phaser.GameObjects.Text;
  private readonly strings: Strings;

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.strings = strings;
    const text = (color: string, weight = "700") =>
      scene.add
        .text(0, 0, "", { fontFamily: THEME.fontFamily, fontStyle: weight, color })
        .setOrigin(0.5)
        .setDepth(10);
    this.title = text(THEME.text, "800");
    this.subtitle = text(THEME.textMuted, "600");
    this.prompt = text(THEME.text, "700");
    // Top-right, right-aligned: the kite flies up and down a left-third column, so the score must
    // stay clear of it at every aspect ratio.
    this.score = text(THEME.text, "800").setOrigin(1, 0);

    scene.tweens.add({
      targets: this.prompt,
      alpha: { from: 1, to: 0.45 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  layout(width: number, height: number): void {
    const unit = Math.min(width, height);
    const margin = unit * 0.05;
    this.title.setFontSize(fontSize(width, height, 0.11)).setPosition(width / 2, height * 0.3);
    this.subtitle.setFontSize(fontSize(width, height, 0.045)).setPosition(width / 2, height * 0.4);
    this.prompt.setFontSize(fontSize(width, height, 0.05)).setPosition(width / 2, height * 0.58);
    this.score.setFontSize(fontSize(width, height, 0.055)).setPosition(width - margin, margin);
  }

  show(phase: Phase, values: { score: number; best: number; newBest?: boolean }): void {
    const { strings } = this;
    const playing = phase === "playing";
    this.title.setVisible(!playing);
    this.subtitle.setVisible(!playing);
    this.prompt.setVisible(!playing);
    this.score.setVisible(playing);

    if (phase === "menu") {
      this.title.setText(strings.title);
      this.subtitle.setText(strings.best(values.best));
      this.prompt.setText(strings.tapToFly);
    } else if (phase === "over") {
      this.title.setText(values.newBest === true ? strings.newBest : strings.crashed);
      this.subtitle.setText(`${strings.score(values.score)}  ·  ${strings.best(values.best)}`);
      this.prompt.setText(strings.tapToRetry);
    } else {
      this.setScore(values.score);
    }
  }

  setScore(score: number): void {
    this.score.setText(this.strings.score(score));
  }
}

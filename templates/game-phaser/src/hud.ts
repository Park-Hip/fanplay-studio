import type Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import { fontSize, THEME } from "./theme.ts";

type Phase = "menu" | "playing" | "over";

const LOGO_BASE_RADIUS = 100;

/** All on-screen text. Owns layout so every aspect ratio is handled in one place. */
export class Hud {
  private readonly logo: Phaser.GameObjects.Star;
  private readonly title: Phaser.GameObjects.Text;
  private readonly subtitle: Phaser.GameObjects.Text;
  private readonly prompt: Phaser.GameObjects.Text;
  private readonly score: Phaser.GameObjects.Text;
  private readonly time: Phaser.GameObjects.Text;
  private readonly strings: Strings;

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.strings = strings;
    const text = (color: string, weight = "700") =>
      scene.add
        .text(0, 0, "", { fontFamily: THEME.fontFamily, fontStyle: weight, color })
        .setOrigin(0.5)
        .setDepth(10);
    // Built once at a fixed size and scaled in layout(): Phaser's Star does not update its size or
    // origin when its radii change, so resizing it directly would make it orbit off-centre.
    this.logo = scene.add
      .star(0, 0, 5, LOGO_BASE_RADIUS * 0.45, LOGO_BASE_RADIUS, THEME.accent)
      .setStrokeStyle(LOGO_BASE_RADIUS * 0.08, THEME.accentDeep)
      .setDepth(10);
    this.title = text(THEME.text, "800");
    this.subtitle = text(THEME.textMuted, "600");
    this.prompt = text(THEME.text, "700");
    this.score = text(THEME.text, "800").setOrigin(0, 0);
    this.time = text(THEME.text, "800").setOrigin(1, 0);

    scene.tweens.add({ targets: this.logo, angle: 360, duration: 24_000, repeat: -1 });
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
    const titleY = height * 0.34;
    this.logo
      .setScale((unit * 0.075) / LOGO_BASE_RADIUS)
      .setPosition(width / 2, titleY - unit * 0.2);
    this.title.setFontSize(fontSize(width, height, 0.11)).setPosition(width / 2, titleY);
    this.subtitle.setFontSize(fontSize(width, height, 0.05)).setPosition(width / 2, height * 0.46);
    this.prompt.setFontSize(fontSize(width, height, 0.055)).setPosition(width / 2, height * 0.64);
    this.score.setFontSize(fontSize(width, height, 0.06)).setPosition(margin, margin);
    this.time.setFontSize(fontSize(width, height, 0.06)).setPosition(width - margin, margin);
  }

  show(phase: Phase, values: { score: number; best: number; newBest: boolean }): void {
    const { strings } = this;
    const playing = phase === "playing";
    this.logo.setVisible(!playing);
    this.title.setVisible(!playing);
    this.subtitle.setVisible(!playing);
    this.prompt.setVisible(!playing);
    this.score.setVisible(playing);
    this.time.setVisible(playing);

    if (phase === "menu") {
      this.title.setText(strings.title);
      this.subtitle.setText(strings.best(values.best));
      this.prompt.setText(strings.tapToPlay);
    } else if (phase === "over") {
      this.title.setText(values.newBest ? strings.newBest : strings.roundOver);
      this.subtitle.setText(`${strings.score(values.score)}  ·  ${strings.best(values.best)}`);
      this.prompt.setText(strings.tapToPlayAgain);
    } else {
      this.setScore(values.score);
    }
  }

  setScore(score: number): void {
    this.score.setText(this.strings.score(score));
  }

  setTimeLeft(seconds: number): void {
    this.time.setText(this.strings.timeLeft(seconds));
    this.time.setColor(seconds <= 5 ? "#ff8a7a" : THEME.text);
  }
}

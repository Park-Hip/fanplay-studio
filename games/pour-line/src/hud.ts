import type Phaser from "phaser";
import type { Level } from "./data/levels.ts";
import type { Geometry } from "./layout.ts";
import type { Strings } from "./i18n.ts";
import { fontPx, THEME } from "./theme.ts";

/** The top strip (level, goal, pours, record), the level-1 hint, and the restart button. */
export class HudView {
  private readonly strings: Strings;
  private readonly goal: Phaser.GameObjects.Text;
  private readonly stats: Phaser.GameObjects.Text;
  private readonly hint: Phaser.GameObjects.Text;
  private readonly plate: Phaser.GameObjects.Rectangle;
  private readonly label: Phaser.GameObjects.Text;
  private geometry: Geometry | null = null;
  private playing = false;
  private hintWanted = false;

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.strings = strings;
    const text = (color: string, weight: string) =>
      scene.add
        .text(0, 0, "", { fontFamily: THEME.fontFamily, fontStyle: weight, color, align: "center" })
        .setOrigin(0.5)
        .setDepth(10);
    this.goal = text(THEME.text, "800");
    this.stats = text("#ffd34d", "700");
    this.hint = text(THEME.textMuted, "600");

    this.plate = scene.add.rectangle(0, 0, 10, 10, THEME.button).setOrigin(0.5).setDepth(12);
    this.label = scene.add
      .text(0, 0, strings.restart, {
        fontFamily: THEME.fontFamily,
        fontStyle: "800",
        color: THEME.onButton,
      })
      .setOrigin(0.5)
      .setDepth(13);
    this.setVisible(false);
  }

  layout(geometry: Geometry): void {
    this.geometry = geometry;
    const { width, height, hudHeight } = geometry;
    const landscape = geometry.form === "landscape";
    const wrap = width * 0.92;
    this.goal
      .setFontSize(fontPx(width, height, landscape ? 0.036 : 0.045, 26))
      .setWordWrapWidth(wrap);
    this.stats.setFontSize(fontPx(width, height, 0.04, 24)).setWordWrapWidth(wrap);
    this.hint.setFontSize(fontPx(width, height, 0.034, 20)).setWordWrapWidth(width * 0.9);
    this.label.setFontSize(fontPx(width, height, 0.04, 22));

    if (landscape) {
      this.goal.setPosition(width / 2, hudHeight * 0.5);
      this.stats.setPosition(width / 2, hudHeight * 0.8);
    } else {
      this.goal.setPosition(width / 2, hudHeight * 0.34);
      this.stats.setPosition(width / 2, hudHeight * 0.68);
    }
    this.hint.setPosition(width / 2, hudHeight + geometry.hintHeight / 2);

    const { restart } = geometry;
    this.plate.setPosition(restart.x, restart.y).setSize(restart.width, restart.height);
    this.label.setPosition(restart.x, restart.y).setWordWrapWidth(restart.width * 0.9);
  }

  update(level: Level, pours: number, best: number, showHint: boolean): void {
    this.hintWanted = showHint;
    const bestText = best > 0 ? this.strings.best(best) : this.strings.bestNone;
    const goal = `${this.strings.level(level.id)} · ${this.strings.goal(level.target)}`;
    const stats = `${this.strings.pours(pours)} · ${bestText}`;
    if (this.geometry?.form === "landscape") {
      this.goal.setText(`${goal} · ${stats}`);
      this.stats.setText("").setVisible(false);
    } else {
      this.goal.setText(goal);
      this.stats.setText(stats).setVisible(this.playing);
    }
    this.hint.setText(this.strings.hint);
    this.applyVisibility();
  }

  setVisible(playing: boolean): void {
    this.playing = playing;
    this.applyVisibility();
  }

  restartHit(x: number, y: number): boolean {
    if (!this.playing) return false;
    return (
      Math.abs(x - this.plate.x) <= this.plate.width / 2 &&
      Math.abs(y - this.plate.y) <= this.plate.height / 2
    );
  }

  restartPoint(): { x: number; y: number } {
    return { x: this.plate.x, y: this.plate.y };
  }

  visibleTexts(): string[] {
    const items = [
      { text: this.goal, shown: this.goal.visible },
      { text: this.stats, shown: this.stats.visible },
      { text: this.hint, shown: this.hint.visible },
      { text: this.label, shown: this.playing },
    ];
    return items
      .filter((item) => item.shown && item.text.text !== "")
      .map((item) => item.text.text);
  }

  private applyVisibility(): void {
    const landscape = this.geometry?.form === "landscape";
    this.goal.setVisible(this.playing);
    this.stats.setVisible(this.playing && !landscape);
    this.hint.setVisible(this.playing && this.hintWanted);
    this.plate.setVisible(this.playing);
    this.label.setVisible(this.playing);
  }
}

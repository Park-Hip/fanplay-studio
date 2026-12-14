import Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import { RULES, THEME, type LayoutMode } from "./theme.ts";

export interface WinValues {
  readonly stars: number;
  readonly taps: number;
  readonly best: number | null;
  readonly lastLevel: boolean;
}

interface Parts {
  readonly overlay: Phaser.GameObjects.Rectangle;
  readonly panel: Phaser.GameObjects.Graphics;
  readonly title: Phaser.GameObjects.Text;
  readonly detail: Phaser.GameObjects.Text;
  readonly best: Phaser.GameObjects.Text;
  readonly stars: Phaser.GameObjects.Graphics[];
  readonly buttonPlate: Phaser.GameObjects.Rectangle;
  readonly buttonLabel: Phaser.GameObjects.Text;
}

/** The win sheet: dimmed garden, white card, three stars revealed one by one, one button. */
export class WinPanel {
  private readonly scene: Phaser.Scene;
  private readonly strings: Strings;
  private parts: Parts | null = null;
  private values: WinValues | null = null;
  private mode: LayoutMode = "portrait";
  private width = 0;
  private height = 0;
  private buttonRect = new Phaser.Geom.Rectangle(0, 0, 0, 0);
  private pulse: Phaser.Tweens.Tween[] = [];

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.scene = scene;
    this.strings = strings;
  }

  get visible(): boolean {
    return this.parts !== null;
  }

  show(values: WinValues, mode: LayoutMode, width: number, height: number): void {
    this.hide();
    this.values = values;
    this.mode = mode;
    this.width = width;
    this.height = height;
    this.parts = this.build();
    this.layout();
    for (const [index, star] of this.parts.stars.entries()) {
      star.setAlpha(0).setScale(0.6);
      this.pulse.push(
        this.scene.tweens.add({
          targets: star,
          alpha: 1,
          scaleX: 1,
          scaleY: 1,
          duration: 220,
          delay: index * RULES.starStaggerMs,
          ease: "Back.easeOut",
        }),
      );
    }
  }

  resize(mode: LayoutMode, width: number, height: number): void {
    if (!this.parts) return;
    this.mode = mode;
    this.width = width;
    this.height = height;
    this.layout();
  }

  hide(): void {
    for (const tween of this.pulse) tween.stop();
    this.pulse = [];
    const parts = this.parts;
    if (!parts) return;
    parts.overlay.destroy();
    parts.panel.destroy();
    parts.title.destroy();
    parts.detail.destroy();
    parts.best.destroy();
    for (const star of parts.stars) star.destroy();
    parts.buttonPlate.destroy();
    parts.buttonLabel.destroy();
    this.parts = null;
    this.values = null;
  }

  hit(x: number, y: number): boolean {
    return this.parts !== null && Phaser.Geom.Rectangle.Contains(this.buttonRect, x, y);
  }

  buttonPoint(): { x: number; y: number } {
    return { x: this.buttonRect.centerX, y: this.buttonRect.centerY };
  }

  visibleTexts(): string[] {
    const parts = this.parts;
    if (!parts) return [];
    return [parts.title, parts.detail, parts.best, parts.buttonLabel]
      .filter((text) => text.text !== "")
      .map((text) => text.text);
  }

  private build(): Parts {
    const overlay = this.scene.add
      .rectangle(0, 0, 10, 10, THEME.panel, 0.7)
      .setOrigin(0.5)
      .setDepth(20);
    const panel = this.scene.add.graphics().setDepth(21);
    const text = (color: string, weight: string) =>
      this.scene.add
        .text(0, 0, "", {
          fontFamily: THEME.fontFamily,
          fontStyle: weight,
          color,
          align: "center",
        })
        .setOrigin(0.5)
        .setDepth(22);
    const title = text(THEME.textDark, "800");
    const detail = text(THEME.textMuted, "700");
    const best = text(THEME.textMuted, "700");
    const buttonPlate = this.scene.add
      .rectangle(0, 0, 10, 10, THEME.button)
      .setOrigin(0.5)
      .setDepth(22);
    const buttonLabel = text(THEME.textLight, "800");
    buttonLabel.setDepth(23);
    const stars = [0, 1, 2].map(() => this.scene.add.graphics().setDepth(22));
    return { overlay, panel, title, detail, best, stars, buttonPlate, buttonLabel };
  }

  private layout(): void {
    const parts = this.parts;
    const values = this.values;
    if (!parts || !values) return;
    const { width, height, mode } = this;
    const panelWidth =
      mode === "landscape" ? width * 0.45 : mode === "square" ? width * 0.75 : width * 0.85;
    const panelHeight = Math.min(height * 0.62, panelWidth * 0.95);
    const centerX = width / 2;
    const centerY = height / 2;
    const top = centerY - panelHeight / 2;

    parts.overlay.setPosition(centerX, centerY).setSize(width, height);
    parts.panel.clear();
    parts.panel.fillStyle(THEME.panel, 1);
    parts.panel.fillRoundedRect(
      centerX - panelWidth / 2,
      top,
      panelWidth,
      panelHeight,
      panelWidth * 0.05,
    );

    const buttonWidth = panelWidth * 0.62;
    const buttonHeight = Math.max(RULES.minTapCss * this.pixelScale(), panelHeight * 0.16);
    const buttonY = top + panelHeight * 0.83;
    this.buttonRect.setTo(
      centerX - buttonWidth / 2,
      buttonY - buttonHeight / 2,
      buttonWidth,
      buttonHeight,
    );

    parts.title
      .setPosition(centerX, top + panelHeight * 0.16)
      .setFontSize(`${String(Math.round(panelWidth * 0.085))}px`)
      .setWordWrapWidth(panelWidth * 0.86)
      .setText(this.strings.winTitle);
    parts.detail
      .setPosition(centerX, top + panelHeight * 0.32)
      .setFontSize(`${String(Math.round(panelWidth * 0.046))}px`)
      .setWordWrapWidth(panelWidth * 0.86)
      .setText(this.strings.winTaps(values.taps));
    parts.best
      .setPosition(centerX, top + panelHeight * 0.43)
      .setFontSize(`${String(Math.round(panelWidth * 0.046))}px`)
      .setWordWrapWidth(panelWidth * 0.86)
      .setText(values.best === null ? "" : this.strings.best(values.best));

    const outer = panelWidth * 0.07;
    const inner = outer * 0.45;
    const spread = panelWidth * 0.16;
    parts.stars.forEach((star, index) => {
      const earned = index < values.stars;
      star
        .clear()
        .setPosition(centerX + (index - 1) * spread, top + panelHeight * 0.6)
        .fillStyle(earned ? THEME.star : THEME.starOff, 1);
      star.fillPoints(this.starPoints(outer, inner), true);
    });

    parts.buttonPlate.setPosition(centerX, buttonY).setSize(buttonWidth, buttonHeight);
    parts.buttonLabel
      .setPosition(centerX, buttonY)
      .setFontSize(`${String(Math.round(Math.min(panelWidth * 0.052, buttonHeight * 0.45)))}px`)
      .setWordWrapWidth(buttonWidth * 0.9)
      .setText(values.lastLevel ? this.strings.playAgain : this.strings.nextLevel);
  }

  private starPoints(outer: number, inner: number): Phaser.Math.Vector2[] {
    const points: Phaser.Math.Vector2[] = [];
    for (let index = 0; index < 10; index += 1) {
      const radius = index % 2 === 0 ? outer : inner;
      const angle = -Math.PI / 2 + (index * Math.PI) / 5;
      points.push(new Phaser.Math.Vector2(Math.cos(angle) * radius, Math.sin(angle) * radius));
    }
    return points;
  }

  private pixelScale(): number {
    return this.scene.scale.zoom > 0 ? 1 / this.scene.scale.zoom : 1;
  }
}

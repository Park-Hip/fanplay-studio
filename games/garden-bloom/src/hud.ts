import Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import { THEME, fontPx, type LayoutMode } from "./theme.ts";

export type ButtonName = "restart" | "prev" | "next";

interface ButtonView {
  readonly name: ButtonName;
  readonly plate: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
  readonly rect: Phaser.Geom.Rectangle;
  enabled: boolean;
}

export interface HudValues {
  readonly level: number;
  readonly total: number;
  readonly taps: number;
  readonly par: number;
  readonly stars: number;
  readonly hint: string | null;
}

/** Text and the three HUD buttons; owns its layout so every aspect ratio stays inside frame. */
export class Hud {
  private readonly scene: Phaser.Scene;
  private readonly strings: Strings;
  private readonly levelText: Phaser.GameObjects.Text;
  private readonly tapsText: Phaser.GameObjects.Text;
  private readonly starsText: Phaser.GameObjects.Text;
  private readonly hintText: Phaser.GameObjects.Text;
  private readonly buttons: ButtonView[] = [];
  private unit = 0;

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.scene = scene;
    this.strings = strings;
    const text = (color: string, weight: string) =>
      scene.add
        .text(0, 0, "", {
          fontFamily: THEME.fontFamily,
          fontStyle: weight,
          color,
          align: "center",
        })
        .setOrigin(0.5);
    this.levelText = text(THEME.textDark, "800").setOrigin(0, 0.5);
    this.tapsText = text(THEME.textDark, "700");
    this.starsText = text(THEME.textMuted, "700").setOrigin(1, 0.5);
    this.hintText = text(THEME.textMuted, "700");

    for (const name of ["restart", "prev", "next"] as const) {
      const plate = scene.add.rectangle(0, 0, 10, 10, THEME.button).setOrigin(0.5);
      const label = scene.add
        .text(0, 0, "", {
          fontFamily: THEME.fontFamily,
          fontStyle: "800",
          color: THEME.textLight,
        })
        .setOrigin(0.5);
      this.buttons.push({
        name,
        plate,
        label,
        rect: new Phaser.Geom.Rectangle(0, 0, 0, 0),
        enabled: true,
      });
    }
  }

  layout(width: number, height: number, mode: LayoutMode): void {
    this.unit = Math.min(width, height);
    if (mode === "landscape") this.layoutColumn(width, height);
    else this.layoutStrip(width, height);
  }

  setValues(values: HudValues): void {
    this.levelText.setText(this.strings.level(values.level, values.total));
    this.tapsText.setText(this.strings.taps(values.taps, values.par));
    this.starsText.setText(this.strings.totalStars(values.stars));
    this.hintText.setText(values.hint ?? "");
    this.hintText.setVisible(values.hint !== null);
  }

  setButtons(prevEnabled: boolean, nextEnabled: boolean): void {
    this.setEnabled("prev", prevEnabled);
    this.setEnabled("next", nextEnabled);
    this.setEnabled("restart", true);
  }

  /** Button under a game-pixel point, or `null` when outside or disabled. */
  hit(x: number, y: number): ButtonName | null {
    for (const button of this.buttons) {
      if (!button.enabled) continue;
      if (Phaser.Geom.Rectangle.Contains(button.rect, x, y)) return button.name;
    }
    return null;
  }

  centerOf(name: ButtonName): { x: number; y: number } {
    const rect = this.button(name).rect;
    return { x: rect.centerX, y: rect.centerY };
  }

  sizeOf(name: ButtonName): { width: number; height: number } {
    const rect = this.button(name).rect;
    return { width: rect.width, height: rect.height };
  }

  visibleTexts(): string[] {
    const texts: Phaser.GameObjects.Text[] = [
      this.levelText,
      this.tapsText,
      this.starsText,
      this.hintText,
    ];
    for (const button of this.buttons) texts.push(button.label);
    return texts.filter((text) => text.visible && text.text !== "").map((text) => text.text);
  }

  private layoutStrip(width: number, height: number): void {
    const unit = this.unit;
    const margin = width * 0.05;
    const labelPx = fontPx(unit, 0.032);
    const rowOne = height * 0.038;
    const hintRow = height * 0.088;
    const wrap = width * 0.9;

    this.levelText
      .setPosition(margin, rowOne)
      .setOrigin(0, 0.5)
      .setFontSize(labelPx)
      .setWordWrapWidth(width * 0.3);
    this.starsText
      .setPosition(width - margin, rowOne)
      .setFontSize(labelPx)
      .setWordWrapWidth(width * 0.28);
    this.tapsText
      .setPosition(width / 2, rowOne)
      .setFontSize(labelPx)
      .setWordWrapWidth(width * 0.44);
    this.hintText
      .setPosition(width / 2, hintRow)
      .setFontSize(fontPx(unit, 0.028))
      .setWordWrapWidth(wrap);

    const gap = width * 0.025;
    const buttonHeight = Math.max(44 * this.pixelScale(), height * 0.075);
    const buttonWidth = (width - margin * 2 - gap * 2) / 3;
    const centerY = height - height * 0.07;
    const buttonPx = `${String(Math.min(unit * 0.034, buttonHeight * 0.42))}px`;
    const names: readonly ButtonName[] = ["restart", "prev", "next"];
    names.forEach((name, index) => {
      const centerX = margin + buttonWidth / 2 + index * (buttonWidth + gap);
      this.placeButton(name, centerX, centerY, buttonWidth, buttonHeight, buttonPx);
    });
  }

  private layoutColumn(width: number, height: number): void {
    const column = width * 0.28;
    const left = column * 0.1;
    const labelPx = fontPx(this.unit, 0.032);
    this.levelText
      .setPosition(left, height * 0.06)
      .setOrigin(0, 0.5)
      .setFontSize(labelPx)
      .setWordWrapWidth(column * 0.8);
    this.tapsText
      .setPosition(left, height * 0.115)
      .setOrigin(0, 0.5)
      .setFontSize(labelPx)
      .setWordWrapWidth(column * 0.82);
    this.starsText
      .setPosition(left, height * 0.17)
      .setOrigin(0, 0.5)
      .setFontSize(labelPx)
      .setWordWrapWidth(column * 0.8);
    this.hintText
      .setPosition(left, height * 0.225)
      .setOrigin(0, 0.5)
      .setFontSize(fontPx(this.unit, 0.026))
      .setWordWrapWidth(column * 0.82);

    const buttonHeight = Math.max(44 * this.pixelScale(), height * 0.085);
    const gap = height * 0.02;
    const bottom = height - height * 0.04;
    const buttonWidth = column * 0.82;
    const buttonPx = `${String(Math.min(this.unit * 0.032, buttonHeight * 0.42))}px`;
    const order: readonly ButtonName[] = ["next", "prev", "restart"];
    order.forEach((name, index) => {
      const centerY = bottom - buttonHeight / 2 - index * (buttonHeight + gap);
      this.placeButton(name, column / 2, centerY, buttonWidth, buttonHeight, buttonPx);
    });
  }

  private placeButton(
    name: ButtonName,
    x: number,
    y: number,
    width: number,
    height: number,
    font: string,
  ): void {
    const button = this.button(name);
    button.plate.setPosition(x, y).setSize(width, height);
    button.label
      .setPosition(x, y)
      .setFontSize(font)
      .setWordWrapWidth(width * 0.9)
      .setText(this.labelFor(name));
    button.rect.setTo(x - width / 2, y - height / 2, width, height);
    this.applyEnabled(button);
  }

  private labelFor(name: ButtonName): string {
    if (name === "restart") return this.strings.restart;
    if (name === "prev") return this.strings.prev;
    return this.strings.next;
  }

  private setEnabled(name: ButtonName, enabled: boolean): void {
    const button = this.button(name);
    button.enabled = enabled;
    this.applyEnabled(button);
  }

  private applyEnabled(button: ButtonView): void {
    button.plate.setAlpha(button.enabled ? 1 : 0.4);
    button.label.setAlpha(button.enabled ? 1 : 0.4);
  }

  private button(name: ButtonName): ButtonView {
    const button = this.buttons.find((candidate) => candidate.name === name);
    if (!button) throw new Error(`Missing HUD button ${name}`);
    return button;
  }

  private pixelScale(): number {
    // Layout runs in physical pixels; one CSS pixel is `zoom` physical pixels.
    return this.scene.scale.zoom > 0 ? 1 / this.scene.scale.zoom : 1;
  }
}

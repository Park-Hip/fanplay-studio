import type Phaser from "phaser";
import type { Level } from "./data/levels.ts";
import type { Geometry } from "./layout.ts";
import { THEME } from "./theme.ts";

const RADIUS_RATIO = 0.18;
const INSET_RATIO = 0.09;

interface Column {
  readonly index: number;
  readonly container: Phaser.GameObjects.Container;
  readonly body: Phaser.GameObjects.Graphics;
  readonly label: Phaser.GameObjects.Text;
  readonly centerX: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
  readonly cap: number;
  readonly labelY: number;
  readonly hitLeft: number;
  readonly hitRight: number;
  readonly hitTop: number;
  readonly hitBottom: number;
}

/** Read-only geometry for the debug state and layout tests, in Phaser (physical) pixels. */
export interface GlassBox {
  readonly x: number;
  readonly y: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
  readonly cap: number;
  readonly line: number | null;
}

function glassPath(
  graphics: Phaser.GameObjects.Graphics,
  left: number,
  top: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  graphics.beginPath();
  graphics.moveTo(left, top);
  graphics.lineTo(left + width, top);
  graphics.lineTo(left + width, top + height - r);
  graphics.arc(left + width - r, top + height - r, r, 0, Math.PI / 2);
  graphics.lineTo(left + r, top + height);
  graphics.arc(left + r, top + height - r, r, Math.PI / 2, Math.PI);
  graphics.lineTo(left, top);
  graphics.closePath();
}

function drawDashes(
  graphics: Phaser.GameObjects.Graphics,
  left: number,
  right: number,
  y: number,
  width: number,
): void {
  const dash = Math.max(3, width * 0.16);
  const gap = Math.max(2, width * 0.1);
  for (let x = left; x < right; x += dash + gap) {
    graphics.lineBetween(x, y, Math.min(x + dash, right), y);
  }
}

/**
 * Draws the glasses, their water, target lines and amount labels, and owns one tall tap zone per
 * glass. Layout only: the scene owns the pour rules and passes the current amounts in.
 */
export class GlassView {
  private readonly scene: Phaser.Scene;
  private readonly amountText: (amount: number, cap: number) => string;
  private columns: Column[] = [];
  private target = 0;

  constructor(scene: Phaser.Scene, amountText: (amount: number, cap: number) => string) {
    this.scene = scene;
    this.amountText = amountText;
  }

  layout(level: Level, geometry: Geometry): void {
    this.clear();
    this.target = level.target;
    const count = level.caps.length;
    const slot = geometry.area.width / count;
    const maxCap = Math.max(...level.caps, 1);

    for (let index = 0; index < count; index += 1) {
      const cap = level.caps[index] ?? 0;
      const width = Math.min(geometry.glassWidth, slot * 0.8);
      const height = geometry.maxGlassHeight * (cap / maxCap);
      const centerX = geometry.area.x + slot * (index + 0.5);
      const bottom = geometry.glassBottom;

      const container = this.scene.add.container(0, 0).setDepth(6);
      const body = this.scene.add.graphics();
      container.add(body);
      const label = this.scene.add
        .text(0, 0, "", {
          fontFamily: THEME.fontFamily,
          fontStyle: "700",
          color: THEME.text,
        })
        .setOrigin(0.5)
        .setFontSize(`${String(Math.round(geometry.labelSize))}px`);
      container.add(label);

      this.columns.push({
        index,
        container,
        body,
        label,
        centerX,
        bottom,
        width,
        height,
        cap,
        labelY: bottom + geometry.labelSize,
        hitLeft: centerX - slot * 0.46,
        hitRight: centerX + slot * 0.46,
        hitTop: geometry.pointerTop,
        hitBottom: geometry.pointerBottom,
      });
    }
  }

  /** The glass whose tall column contains a Phaser point, or -1. Layout lookup only. */
  indexAt(x: number, y: number): number {
    const column = this.columns.find(
      (candidate) =>
        x >= candidate.hitLeft &&
        x <= candidate.hitRight &&
        y >= candidate.hitTop &&
        y <= candidate.hitBottom,
    );
    return column?.index ?? -1;
  }

  render(amounts: readonly number[], selected: number): void {
    for (const column of this.columns) {
      const amount = Math.min(Math.max(amounts[column.index] ?? 0, 0), column.cap);
      const lift = selected === column.index ? column.height * 0.06 : 0;
      const left = column.centerX - column.width / 2;
      const top = column.bottom - column.height - lift;
      const radius = column.width * RADIUS_RATIO;
      const inset = column.width * INSET_RATIO;
      const g = column.body.clear();

      g.fillStyle(THEME.glassInner, 1);
      glassPath(g, left, top, column.width, column.height, radius);
      g.fillPath();

      const waterHeight = column.height * (column.cap > 0 ? amount / column.cap : 0);
      if (waterHeight > 0) {
        const waterTop = top + column.height - waterHeight;
        g.fillStyle(THEME.water, 1);
        glassPath(
          g,
          left + inset,
          waterTop,
          column.width - inset * 2,
          column.bottom - lift - waterTop - inset,
          radius * 0.7,
        );
        g.fillPath();
        g.fillStyle(THEME.waterShine, 0.85);
        g.fillRect(
          left + inset * 2,
          waterTop + inset * 0.4,
          column.width - inset * 4,
          Math.max(1, column.width * 0.025),
        );
      }

      if (column.cap >= this.target) {
        const lineY = top + column.height * (1 - this.target / column.cap);
        g.lineStyle(Math.max(2, column.width * 0.035), THEME.target, 1);
        drawDashes(g, left + inset, left + column.width - inset, lineY, column.width - inset * 2);
      }

      g.lineStyle(
        Math.max(2, column.width * 0.03),
        selected === column.index ? THEME.selected : THEME.glassLine,
        1,
      );
      glassPath(g, left, top, column.width, column.height, radius);
      g.strokePath();

      column.label
        .setText(this.amountText(amount, column.cap))
        .setPosition(column.centerX, column.labelY - lift);
    }
  }

  setVisible(visible: boolean): void {
    for (const column of this.columns) column.container.setVisible(visible);
  }

  centerOf(index: number): { x: number; y: number } {
    const column = this.column(index);
    return { x: column.centerX, y: column.bottom - column.height / 2 };
  }

  boxOf(index: number): GlassBox {
    const column = this.column(index);
    const line =
      column.cap >= this.target
        ? column.bottom - column.height * (this.target / Math.max(column.cap, 1))
        : null;
    return {
      x: column.centerX,
      y: column.bottom - column.height / 2,
      bottom: column.bottom,
      width: column.width,
      height: column.height,
      cap: column.cap,
      line,
    };
  }

  /** A short horizontal wobble for an invalid pour, under 300 ms. */
  shake(index: number): void {
    const column = this.column(index);
    const amplitude = column.width * 0.09;
    this.scene.tweens.killTweensOf(column.container);
    column.container.x = -amplitude;
    this.scene.tweens.add({
      targets: column.container,
      x: amplitude,
      duration: 90,
      yoyo: true,
      ease: "Sine.easeInOut",
      onComplete: () => {
        column.container.x = 0;
      },
    });
  }

  /** A green border flash on the glass that reached the target. */
  flash(index: number): void {
    const column = this.column(index);
    const lift = column.height * 0.06;
    const highlight = this.scene.add.graphics();
    column.container.add(highlight);
    highlight.lineStyle(Math.max(3, column.width * 0.06), THEME.clear, 1);
    glassPath(
      highlight,
      column.centerX - column.width / 2,
      column.bottom - column.height - lift,
      column.width,
      column.height,
      column.width * RADIUS_RATIO,
    );
    highlight.strokePath();
    this.scene.tweens.add({
      targets: highlight,
      alpha: 0,
      duration: 340,
      ease: "Sine.easeOut",
      onComplete: () => {
        highlight.destroy();
      },
    });
  }

  private column(index: number): Column {
    const column = this.columns[index];
    if (!column) throw new Error(`No glass ${String(index)}`);
    return column;
  }

  private clear(): void {
    for (const column of this.columns) column.container.destroy(true);
    this.columns = [];
  }
}

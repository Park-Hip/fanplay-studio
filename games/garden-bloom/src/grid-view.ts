import type Phaser from "phaser";
import { RULES, THEME } from "./theme.ts";

interface CellView {
  readonly index: number;
  readonly container: Phaser.GameObjects.Container;
  readonly bg: Phaser.GameObjects.Graphics;
  readonly plant: Phaser.GameObjects.Graphics;
  readonly ring: Phaser.GameObjects.Graphics;
}

export interface GridBounds {
  /** Top-left corner of the square garden, in game (physical) pixels. */
  readonly x: number;
  readonly y: number;
  readonly side: number;
}

/** Draws the garden: rounded plots, a gray drooping sprout or a five-petal bloom per plot. */
export class GridView {
  private readonly scene: Phaser.Scene;
  private cells: CellView[] = [];
  private rows = 0;
  private cols = 0;
  private step = 0;
  private bounds: GridBounds = { x: 0, y: 0, side: 0 };
  private values: readonly number[] = [];
  private hint: number | null = null;
  private pulse: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  get gridBounds(): GridBounds {
    return this.bounds;
  }

  cellSize(): number {
    return this.step;
  }

  build(rows: number, cols: number): void {
    this.destroyCells();
    this.rows = rows;
    this.cols = cols;
    for (let index = 0; index < rows * cols; index += 1) {
      const bg = this.scene.add.graphics();
      const plant = this.scene.add.graphics();
      const ring = this.scene.add.graphics();
      const container = this.scene.add.container(0, 0, [bg, plant, ring]);
      this.cells.push({ index, container, bg, plant, ring });
    }
  }

  /** Places the garden square centered on `centerX, centerY`, then redraws every plot. */
  layout(centerX: number, centerY: number, side: number): void {
    this.step = side / Math.max(1, this.cols);
    this.bounds = { x: centerX - side / 2, y: centerY - side / 2, side };
    for (const cell of this.cells) {
      const row = Math.floor(cell.index / this.cols);
      const col = cell.index % this.cols;
      cell.container.setPosition(
        this.bounds.x + (col + 0.5) * this.step,
        this.bounds.y + (row + 0.5) * this.step,
      );
      this.drawCell(cell);
    }
  }

  render(values: readonly number[], hint: number | null): void {
    this.values = [...values];
    this.hint = hint;
    for (const cell of this.cells) this.drawCell(cell);
    this.applyHint();
  }

  pop(index: number): void {
    const cell = this.cells[index];
    if (!cell) return;
    this.scene.tweens.killTweensOf(cell.container);
    cell.container.setScale(1);
    this.scene.tweens.add({
      targets: cell.container,
      scaleX: 1.08,
      scaleY: 1.08,
      duration: RULES.tapGrowMs,
      yoyo: true,
      ease: "Sine.easeInOut",
    });
  }

  /** Plot index at a game-pixel point, or `null` outside the garden. */
  cellAt(x: number, y: number): number | null {
    const { x: originX, y: originY, side } = this.bounds;
    if (this.step <= 0 || side <= 0) return null;
    if (x < originX || y < originY || x >= originX + side || y >= originY + side) return null;
    const col = Math.floor((x - originX) / this.step);
    const row = Math.floor((y - originY) / this.step);
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return null;
    return row * this.cols + col;
  }

  centerOf(index: number): { x: number; y: number } {
    const row = Math.floor(index / Math.max(1, this.cols));
    const col = index % Math.max(1, this.cols);
    return {
      x: this.bounds.x + (col + 0.5) * this.step,
      y: this.bounds.y + (row + 0.5) * this.step,
    };
  }

  private drawCell(cell: CellView): void {
    const size = this.step * 0.94;
    const bloom = this.values[cell.index] === 1;
    cell.bg.clear();
    cell.bg.fillStyle(bloom ? THEME.bloomFill : THEME.wiltFill, 1);
    cell.bg.fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.18);
    cell.plant.clear();
    if (bloom) this.drawBloom(cell.plant, cell.index, size);
    else this.drawSprout(cell.plant, size);
  }

  private drawBloom(plant: Phaser.GameObjects.Graphics, index: number, size: number): void {
    const colors = THEME.petals;
    const petal = colors[index % colors.length] ?? THEME.hint;
    const distance = size * 0.19;
    const radius = size * 0.13;
    plant.fillStyle(petal, 1);
    for (let petalIndex = 0; petalIndex < 5; petalIndex += 1) {
      const angle = -Math.PI / 2 + (petalIndex * Math.PI * 2) / 5;
      plant.fillCircle(Math.cos(angle) * distance, Math.sin(angle) * distance, radius);
    }
    plant.fillStyle(THEME.pollen, 1);
    plant.fillCircle(0, 0, size * 0.1);
  }

  private drawSprout(plant: Phaser.GameObjects.Graphics, size: number): void {
    plant.lineStyle(Math.max(2, size * 0.045), THEME.sprout, 1);
    plant.beginPath();
    plant.moveTo(0, size * 0.22);
    plant.lineTo(size * 0.02, size * 0.04);
    plant.lineTo(size * 0.17, -size * 0.06);
    plant.strokePath();
    plant.fillStyle(THEME.sprout, 1);
    plant.fillCircle(size * 0.17, -size * 0.06, Math.max(2, size * 0.035));
  }

  private applyHint(): void {
    if (this.pulse) {
      this.pulse.stop();
      this.pulse = null;
    }
    const size = this.step * 0.94;
    for (const cell of this.cells) {
      cell.ring.clear();
      cell.ring.setAlpha(1);
      if (cell.index !== this.hint) continue;
      const inset = size * 0.035;
      cell.ring.lineStyle(Math.max(3, this.step * 0.07), THEME.hint, 1);
      cell.ring.strokeRoundedRect(
        -size / 2 - inset,
        -size / 2 - inset,
        size + inset * 2,
        size + inset * 2,
        size * 0.2,
      );
    }
    const target = this.cells.find((cell) => cell.index === this.hint);
    if (!target) return;
    this.pulse = this.scene.tweens.add({
      targets: target.ring,
      alpha: 0.25,
      duration: RULES.hintPulseMs,
      yoyo: true,
      repeat: -1,
      ease: "Sine.easeInOut",
    });
  }

  private destroyCells(): void {
    if (this.pulse) {
      this.pulse.stop();
      this.pulse = null;
    }
    for (const cell of this.cells) cell.container.destroy();
    this.cells = [];
  }
}

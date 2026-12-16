import Phaser from "phaser";
import type { TileInfo } from "./pipe-logic.ts";

export const GAME_FONT_FAMILY =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';

const EMPTY_FILL = 0x1e3d31;
const CELL_FILL = 0x27513f;
const CELL_STROKE = 0x9fd8b4;
const DRY_PIPE = 0xd98c5f;
const WATER_PIPE = 0x38b6ff;
const SOURCE_BLUE = 0x2ea8ff;
const KNOB_YELLOW = 0xffd66b;

const DIR_X = [0, 1, 0, -1];
const DIR_Y = [-1, 0, 1, 0];
const DIR_RIGHT = 1;
const DIR_LEFT = 3;

interface CellView {
  readonly index: number;
  readonly zone: Phaser.GameObjects.Zone;
  readonly box: Phaser.GameObjects.Rectangle;
  readonly graphics: Phaser.GameObjects.Graphics;
}

export interface BoardFrame {
  readonly cols: number;
  readonly rows: number;
  readonly tiles: readonly TileInfo[];
  readonly openings: readonly (readonly number[])[];
  readonly reachable: ReadonlySet<number>;
  readonly won: boolean;
}

export class BoardView {
  private cells: CellView[] = [];
  private centers: { x: number; y: number }[] = [];
  private step = 0;
  private cols = 0;
  private rows = 0;
  private readonly droplets: Phaser.GameObjects.Graphics;

  private readonly scene: Phaser.Scene;
  private readonly onTap: (index: number) => void;
  private frame: BoardFrame | undefined;

  constructor(scene: Phaser.Scene, onTap: (index: number) => void) {
    this.scene = scene;
    this.onTap = onTap;
    this.droplets = this.scene.add.graphics().setDepth(6).setVisible(false);
  }

  get size(): number {
    return this.cells.length;
  }

  get stepSize(): number {
    return this.step;
  }

  rebuild(count: number): void {
    for (const cell of this.cells) {
      cell.zone.destroy();
      cell.box.destroy();
      cell.graphics.destroy();
    }
    this.cells = [];
    for (let index = 0; index < count; index += 1) {
      const box = this.scene.add
        .rectangle(0, 0, 10, 10, CELL_FILL)
        .setOrigin(0.5)
        .setStrokeStyle(2, CELL_STROKE)
        .setDepth(1);
      const graphics = this.scene.add.graphics().setDepth(2);
      const zone = this.scene.add.zone(0, 0, 10, 10).setOrigin(0.5).setDepth(10);
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.onTap(index);
      });
      zone.setInteractive({ useHandCursor: true });
      this.cells.push({ index, zone, box, graphics });
    }
    this.centers = this.cells.map(() => ({ x: 0, y: 0 }));
  }

  layout(width: number, height: number, cols: number, rows: number): void {
    this.cols = cols;
    this.rows = rows;
    this.step = Math.max(16, Math.floor(Math.min((width * 0.92) / cols, (height * 0.44) / rows)));
    const boxSize = Math.max(8, this.step - 3);
    const originX = width / 2 - ((cols - 1) * this.step) / 2;
    const originY = height * 0.47 - ((rows - 1) * this.step) / 2;
    for (const cell of this.cells) {
      const x = originX + (cell.index % cols) * this.step;
      const y = originY + Math.floor(cell.index / cols) * this.step;
      cell.zone.setPosition(x, y).setSize(this.step, this.step);
      cell.box.setPosition(x, y).setSize(boxSize, boxSize);
      cell.graphics.setPosition(x, y);
      this.centers[cell.index] = { x, y };
    }
    this.redrawAll();
  }

  refresh(frame: BoardFrame): void {
    this.frame = frame;
    this.redrawAll();
  }

  pulse(index: number): void {
    const cell = this.cells[index];
    if (!cell || this.step <= 0) return;
    cell.graphics.setScale(1);
    this.scene.tweens.add({
      targets: cell.graphics,
      scaleX: 1.14,
      scaleY: 1.14,
      duration: 90,
      yoyo: true,
      repeat: 1,
    });
  }

  centerOf(index: number): { x: number; y: number } {
    const center = this.centers[index];
    if (!center) throw new Error(`Board has no cell ${String(index)}`);
    return center;
  }

  private redrawAll(): void {
    const frame = this.frame;
    if (!frame || this.step <= 0) {
      this.droplets.setVisible(false);
      return;
    }
    for (const cell of this.cells) {
      const tile = frame.tiles[cell.index];
      cell.box.setFillStyle(tile?.kind === "empty" ? EMPTY_FILL : CELL_FILL);
      this.drawCell(cell, frame);
    }
    this.drawDroplets(frame);
  }

  private drawCell(cell: CellView, frame: BoardFrame): void {
    const tile = frame.tiles[cell.index];
    const graphics = cell.graphics;
    graphics.clear();
    if (!tile || tile.kind === "empty") return;
    const half = this.step / 2;
    const wet = frame.reachable.has(cell.index);
    if (tile.kind === "source") {
      this.drawPipeRun(graphics, [DIR_RIGHT], SOURCE_BLUE, half);
      graphics.fillStyle(SOURCE_BLUE, 1);
      graphics.fillCircle(0, 0, this.step * 0.24);
      graphics.lineStyle(Math.max(2, this.step * 0.06), 0xf4f6ff, 1);
      graphics.strokeCircle(0, 0, this.step * 0.24);
      graphics.fillStyle(KNOB_YELLOW, 1);
      graphics.fillRect(-this.step * 0.16, -this.step * 0.4, this.step * 0.32, this.step * 0.1);
      graphics.lineStyle(Math.max(2, this.step * 0.05), SOURCE_BLUE, 1);
      graphics.lineBetween(0, -this.step * 0.24, 0, -this.step * 0.34);
      return;
    }
    if (tile.kind === "goal") {
      this.drawPipeRun(graphics, [DIR_LEFT], wet ? WATER_PIPE : DRY_PIPE, half);
      graphics.fillStyle(wet ? WATER_PIPE : DRY_PIPE, 1);
      graphics.fillCircle(0, 0, this.step * 0.14);
      return;
    }
    const openings = frame.openings[cell.index] ?? [];
    this.drawPipeRun(graphics, openings, wet ? WATER_PIPE : DRY_PIPE, half);
    graphics.fillStyle(wet ? WATER_PIPE : DRY_PIPE, 1);
    graphics.fillCircle(0, 0, this.step * 0.15);
  }

  private drawPipeRun(
    graphics: Phaser.GameObjects.Graphics,
    openings: readonly number[],
    color: number,
    half: number,
  ): void {
    graphics.lineStyle(Math.max(4, this.step * 0.3), color, 1);
    graphics.beginPath();
    for (const dir of openings) {
      graphics.moveTo(0, 0);
      graphics.lineTo((DIR_X[dir] ?? 0) * half, (DIR_Y[dir] ?? 0) * half);
    }
    graphics.strokePath();
  }

  private drawDroplets(frame: BoardFrame): void {
    const goalIndex = frame.tiles.findIndex((tile) => tile.kind === "goal");
    if (goalIndex < 0 || this.step <= 0) {
      this.droplets.setVisible(false);
      return;
    }
    const center = this.centers[goalIndex];
    if (!center) {
      this.droplets.setVisible(false);
      return;
    }
    this.droplets.setPosition(center.x, center.y);
    this.droplets.clear();
    if (!frame.won) {
      this.droplets.setVisible(false);
      return;
    }
    this.droplets.setVisible(true);
    const spots: readonly (readonly [number, number])[] = [
      [-0.38, 0.12],
      [0.38, 0.08],
      [0.26, -0.2],
    ];
    for (const [fx, fy] of spots) {
      const x = fx * this.step;
      const y = fy * this.step;
      this.droplets.fillStyle(WATER_PIPE, 1);
      this.droplets.fillCircle(x, y, this.step * 0.075);
      this.droplets.fillTriangle(
        x - this.step * 0.055,
        y - this.step * 0.03,
        x + this.step * 0.055,
        y - this.step * 0.03,
        x,
        y - this.step * 0.16,
      );
    }
  }
}

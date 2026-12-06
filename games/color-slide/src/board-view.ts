import type Phaser from "phaser";
import type { Cell, Level, Piece } from "./levels.ts";
import { GRID_SIZE } from "./levels.ts";
import { THEME } from "./theme.ts";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly size: number;
}

const PAD_RATIO = 0.05;

/**
 * Draws the 4x4 grid, the goal cell and every piece, and converts between CSS-pixel pointer
 * positions and cells. All geometry is derived from layout() so every aspect ratio works.
 */
export class BoardView {
  private readonly scene: Phaser.Scene;
  private readonly grid: Phaser.GameObjects.Graphics;
  private readonly labels = new Map<string, Phaser.GameObjects.Text>();
  private rect: Rect = { x: 0, y: 0, size: 1 };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.grid = scene.add.graphics().setDepth(1);
  }

  layout(width: number, height: number): void {
    const side = Math.min(width * 0.9, height * 0.66);
    this.rect = { x: (width - side) / 2, y: height * 0.5 - side / 2, size: side };
    for (const label of this.labels.values()) {
      label.setFontSize(Math.round(this.cellSize() * 0.44));
    }
  }

  get bounds(): Rect {
    return this.rect;
  }

  cellSize(): number {
    return this.rect.size / GRID_SIZE;
  }

  /** CSS-pixel centre of a cell, for tests and for drawing. */
  cellCenter(cell: Cell): { x: number; y: number } {
    const cellSize = this.cellSize();
    return {
      x: this.rect.x + (cell.x + 0.5) * cellSize,
      y: this.rect.y + (cell.y + 0.5) * cellSize,
    };
  }

  /** The cell under a CSS-pixel point, or null when the point is outside the board. */
  cellAt(x: number, y: number): Cell | null {
    const cellSize = this.cellSize();
    const column = Math.floor((x - this.rect.x) / cellSize);
    const row = Math.floor((y - this.rect.y) / cellSize);
    if (column < 0 || column >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return null;
    return { x: column, y: row };
  }

  render(level: Level, pieces: readonly Piece[]): void {
    const cellSize = this.cellSize();
    const radius = cellSize * 0.16;
    const inset = cellSize * PAD_RATIO;
    const g = this.grid.clear();

    g.fillStyle(THEME.cell, 1);
    g.fillRoundedRect(this.rect.x, this.rect.y, this.rect.size, this.rect.size, radius * 1.6);
    g.lineStyle(Math.max(2, cellSize * 0.02), THEME.cellLine, 1);
    for (let i = 1; i < GRID_SIZE; i += 1) {
      const offset = i * cellSize;
      g.lineBetween(
        this.rect.x + offset,
        this.rect.y,
        this.rect.x + offset,
        this.rect.y + this.rect.size,
      );
      g.lineBetween(
        this.rect.x,
        this.rect.y + offset,
        this.rect.x + this.rect.size,
        this.rect.y + offset,
      );
    }

    const goal = this.cellCenter(level.goal);
    g.fillStyle(THEME.goal, 0.22);
    g.fillRoundedRect(
      goal.x - cellSize / 2 + inset,
      goal.y - cellSize / 2 + inset,
      cellSize - inset * 2,
      cellSize - inset * 2,
      radius,
    );
    g.lineStyle(Math.max(3, cellSize * 0.05), THEME.goal, 1);
    g.strokeRoundedRect(
      goal.x - cellSize / 2 + inset,
      goal.y - cellSize / 2 + inset,
      cellSize - inset * 2,
      cellSize - inset * 2,
      radius,
    );

    const seen = new Set<string>();
    for (const piece of pieces) {
      seen.add(piece.id);
      const center = this.cellCenter(piece);
      g.fillStyle(piece.color, piece.main ? 1 : 0.92);
      g.fillRoundedRect(
        center.x - cellSize / 2 + inset,
        center.y - cellSize / 2 + inset,
        cellSize - inset * 2,
        cellSize - inset * 2,
        radius,
      );
      const label = this.labelFor(piece);
      label.setPosition(center.x, center.y).setVisible(true);
    }
    for (const [id, label] of this.labels) {
      if (!seen.has(id)) label.setVisible(false);
    }
  }

  private labelFor(piece: Piece): Phaser.GameObjects.Text {
    const existing = this.labels.get(piece.id);
    if (existing) return existing;
    const label = this.scene.add
      .text(0, 0, piece.glyph, {
        fontFamily: THEME.fontFamily,
        fontStyle: "800",
        color: THEME.boardText,
        fontSize: `${Math.round(this.cellSize() * 0.44)}px`,
      })
      .setOrigin(0.5)
      .setDepth(2);
    this.labels.set(piece.id, label);
    return label;
  }

  /** Hides the whole board. The next render() brings back the pieces it draws. */
  setVisible(visible: boolean): void {
    this.grid.setVisible(visible);
    if (!visible) for (const label of this.labels.values()) label.setVisible(false);
  }
}

import Phaser from "phaser";

export const GAME_FONT_FAMILY =
  'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';

const CELL_FILL = 0x232a52;
const CELL_GLOW = 0xffc83d;
const CELL_WON = 0x2e7d5b;
const CELL_STROKE = 0x8f9bbf;

interface CellView {
  readonly index: number;
  readonly zone: Phaser.GameObjects.Zone;
  readonly box: Phaser.GameObjects.Rectangle;
  readonly label: Phaser.GameObjects.Text;
}

/**
 * The placeholder tappable grid: one zone, box and number label per cell. Layout only -
 * the scene owns the rules (which cell glows, when the level is won).
 */
export class GridView {
  private cells: CellView[] = [];
  private centers: { x: number; y: number }[] = [];

  private readonly scene: Phaser.Scene;
  private readonly onTap: (index: number) => void;

  constructor(scene: Phaser.Scene, onTap: (index: number) => void) {
    this.scene = scene;
    this.onTap = onTap;
  }

  get size(): number {
    return this.cells.length;
  }

  rebuild(count: number): void {
    for (const cell of this.cells) {
      cell.zone.destroy();
      cell.box.destroy();
      cell.label.destroy();
    }
    this.cells = [];
    for (let index = 0; index < count; index += 1) {
      const zone = this.scene.add.zone(0, 0, 10, 10).setOrigin(0.5);
      zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
        this.onTap(index);
      });
      const box = this.scene.add
        .rectangle(0, 0, 10, 10, CELL_FILL)
        .setOrigin(0.5)
        .setStrokeStyle(3, CELL_STROKE);
      const label = this.scene.add
        .text(0, 0, String(index + 1), {
          fontFamily: GAME_FONT_FAMILY,
          fontStyle: "700",
          color: "#f4f6ff",
          align: "center",
        })
        .setOrigin(0.5);
      this.cells.push({ index, zone, box, label });
    }
    this.centers = this.cells.map(() => ({ x: 0, y: 0 }));
  }

  layout(width: number, height: number, cols: number, rows: number): void {
    const step = Math.max(16, Math.floor(Math.min((width * 0.86) / cols, (height * 0.42) / rows)));
    const boxSize = step * 0.88;
    const originX = width / 2 - ((cols - 1) * step) / 2;
    const originY = height * 0.5 - ((rows - 1) * step) / 2;
    for (const cell of this.cells) {
      const x = originX + (cell.index % cols) * step;
      const y = originY + Math.floor(cell.index / cols) * step;
      cell.zone.setPosition(x, y).setSize(step, step);
      cell.box.setPosition(x, y).setSize(boxSize, boxSize);
      cell.label.setPosition(x, y).setFontSize(`${String(Math.round(boxSize * 0.34))}px`);
      this.centers[cell.index] = { x, y };
    }
  }

  highlight(glowingIndex: number | undefined): void {
    for (const cell of this.cells) {
      const glowing = cell.index === glowingIndex;
      cell.box.setFillStyle(glowing ? CELL_GLOW : CELL_FILL);
      cell.label.setColor(glowing ? "#141830" : "#f4f6ff");
    }
  }

  markWon(): void {
    for (const cell of this.cells) {
      cell.box.setFillStyle(CELL_WON);
      cell.label.setColor("#f4f6ff");
      cell.zone.disableInteractive();
    }
  }

  setInteractive(enabled: boolean): void {
    for (const cell of this.cells) {
      if (enabled) cell.zone.setInteractive({ useHandCursor: true });
      else cell.zone.disableInteractive();
    }
  }

  /** Physical-pixel center of a cell in the current layout. */
  centerOf(index: number): { x: number; y: number } {
    const center = this.centers[index];
    if (!center) throw new Error(`Grid has no cell ${String(index)}`);
    return center;
  }
}

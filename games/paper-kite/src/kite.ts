import Phaser from "phaser";
import { THEME } from "./theme.ts";

/** A paper kite drawn with Phaser Graphics and moved only along one axis. */
export class Kite {
  private readonly shape: Phaser.GameObjects.Graphics;
  private width = 0;
  private height = 0;
  /** Drawn distance from the centre up to the top tip, in pixels. */
  topExtent = 0;
  /** Drawn distance from the centre down to the end of the tail, in pixels. */
  bottomExtent = 0;
  /** Drawn half width (the diamond's widest point), in pixels. */
  halfWidth = 0;

  constructor(scene: Phaser.Scene) {
    this.shape = scene.add.graphics().setDepth(5);
  }

  get x(): number {
    return this.shape.x;
  }

  get y(): number {
    return this.shape.y;
  }

  setX(x: number): void {
    this.shape.x = x;
  }

  setY(y: number): void {
    this.shape.y = y;
  }

  setSize(width: number, height: number): void {
    this.width = width;
    this.height = height;
    // The diamond spans ±height/2; the tail hangs a little past the bottom tip.
    this.topExtent = height / 2;
    this.bottomExtent = height * 0.98;
    this.halfWidth = width / 2;
    this.draw();
  }

  private draw(): void {
    const g = this.shape.clear();
    const w = this.width;
    const h = this.height;
    const point = (x: number, y: number) => new Phaser.Math.Vector2(x, y);
    const points = [point(0, -h / 2), point(w / 2, 0), point(0, h / 2), point(-w / 2, 0)];
    g.fillStyle(THEME.accent, 1);
    g.fillPoints(points, true);
    g.lineStyle(Math.max(2, h * 0.04), THEME.accentDeep, 1);
    g.strokePoints(points, true);
    g.lineStyle(Math.max(1.5, h * 0.03), THEME.accentDeep, 0.9);
    g.lineBetween(0, -h / 2, 0, h / 2);
    g.lineBetween(-w / 2, 0, 0, 0);
    g.lineBetween(0, 0, w * 0.35, 0);
    // A short bow tail streaming from the bottom tip.
    g.lineStyle(Math.max(2, h * 0.035), THEME.accentDeep, 0.85);
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(-w * 0.12, h * 0.78);
    g.lineTo(w * 0.1, h * 0.98);
    g.strokePath();
  }
}

import type Phaser from "phaser";
import { THEME } from "./theme.ts";

const SKY_TEXTURE = "paper-kite-sky";

const css = (color: number, alpha: number) =>
  `rgba(${(color >> 16) & 0xff}, ${(color >> 8) & 0xff}, ${color & 0xff}, ${alpha})`;

const CLOUDS = [
  { x: 0.18, y: 0.16, scale: 1 },
  { x: 0.72, y: 0.3, scale: 0.8 },
  { x: 0.48, y: 0.68, scale: 1.15 },
  { x: 0.86, y: 0.82, scale: 0.7 },
] as const;

/** A clear daytime sky with a few soft clouds. Redrawn on resize so it always fills the screen. */
export class Background {
  private readonly sky: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly clouds: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    if (scene.textures.exists(SKY_TEXTURE)) scene.textures.remove(SKY_TEXTURE);
    const sky = scene.textures.createCanvas(SKY_TEXTURE, 1, 1);
    if (!sky) throw new Error("Could not create the sky texture");
    this.sky = sky;
    this.image = scene.add.image(0, 0, SKY_TEXTURE).setOrigin(0).setDepth(-20);
    this.clouds = scene.add.graphics().setDepth(-10);
  }

  layout(width: number, height: number): void {
    this.drawSky(width, height);
    this.drawClouds(width, height);
  }

  private drawSky(width: number, height: number): void {
    this.sky.setSize(width, height);
    const context = this.sky.getContext();
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, css(THEME.skyTop, 1));
    gradient.addColorStop(1, css(THEME.skyBottom, 1));
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
    this.sky.refresh();
    this.image.setTexture(SKY_TEXTURE).setDisplaySize(width, height);
  }

  private drawClouds(width: number, height: number): void {
    const g = this.clouds.clear();
    const unit = Math.min(width, height);
    g.fillStyle(THEME.cloud, 0.14);
    for (const cloud of CLOUDS) {
      const cx = cloud.x * width;
      const cy = cloud.y * height;
      const r = unit * 0.06 * cloud.scale;
      g.fillCircle(cx - r, cy, r * 0.8);
      g.fillCircle(cx + r, cy, r * 0.8);
      g.fillCircle(cx, cy - r * 0.35, r);
    }
  }
}

import Phaser from "phaser";
import { THEME } from "./theme.ts";

const SKY_TEXTURE = "background-sky";

const css = (color: number, alpha: number) =>
  `rgba(${(color >> 16) & 0xff}, ${(color >> 8) & 0xff}, ${color & 0xff}, ${alpha})`;

/** A calm night sky with a soft glow. Redrawn on resize so it always fills the screen. */
export class Background {
  private readonly sky: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private readonly stars: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    if (scene.textures.exists(SKY_TEXTURE)) scene.textures.remove(SKY_TEXTURE);
    const sky = scene.textures.createCanvas(SKY_TEXTURE, 1, 1);
    if (!sky) throw new Error("Could not create the sky texture");
    this.sky = sky;
    this.image = scene.add.image(0, 0, SKY_TEXTURE).setOrigin(0).setDepth(-20);
    this.stars = scene.add.graphics().setDepth(-10);
  }

  layout(width: number, height: number): void {
    this.drawSky(width, height);
    this.drawStars(width, height);
  }

  private drawSky(width: number, height: number): void {
    this.sky.setSize(width, height);
    const context = this.sky.getContext();
    const radius = Math.hypot(width, height) * 0.75;
    const glow = context.createRadialGradient(
      width / 2,
      height * 1.1,
      0,
      width / 2,
      height * 1.1,
      radius,
    );
    glow.addColorStop(0, css(THEME.backgroundGlow, 1));
    glow.addColorStop(1, css(THEME.background, 1));
    context.fillStyle = glow;
    context.fillRect(0, 0, width, height);
    this.sky.refresh();
    this.image.setTexture(SKY_TEXTURE).setDisplaySize(width, height);
  }

  private drawStars(width: number, height: number): void {
    const g = this.stars.clear();
    const unit = Math.min(width, height);
    // Same seed on every resize, so the sky does not flicker.
    const random = new Phaser.Math.RandomDataGenerator(["fanplay-sky"]);
    const count = Math.round(((width * height) / (unit * unit)) * 60);
    for (let i = 0; i < count; i++) {
      g.fillStyle(0xffffff, random.realInRange(0.15, 0.6));
      g.fillCircle(
        random.between(0, width),
        random.between(0, height),
        unit * random.realInRange(0.0015, 0.004),
      );
    }
  }
}

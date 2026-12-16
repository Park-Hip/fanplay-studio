import type Phaser from "phaser";
import {
  visualRefsFromRegistry,
  type PlacedVisualImage,
  type VisualAssetRef,
} from "./visual-assets.ts";

export const PLANT_POT_ID = "plant-pot";

export class PlantView {
  readonly refs: VisualAssetRef[];
  private readonly image: Phaser.GameObjects.Image | undefined;
  private readonly scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const refs = visualRefsFromRegistry(scene.registry.get("visualAssets") as unknown).filter(
      (ref) => ref.id === PLANT_POT_ID,
    );
    if (scene.textures.exists(PLANT_POT_ID)) {
      const image = scene.add.image(0, 0, PLANT_POT_ID).setOrigin(0.5).setDepth(5);
      this.image = image;
      this.refs =
        refs.length > 0
          ? refs
          : [
              {
                id: PLANT_POT_ID,
                path: `public/generated/${PLANT_POT_ID}.png`,
                width: image.width,
                height: image.height,
              },
            ];
    } else {
      this.image = undefined;
      this.refs = refs;
    }
  }

  get images(): PlacedVisualImage[] {
    return this.image ? [{ id: PLANT_POT_ID, image: this.image }] : [];
  }

  layout(center: { x: number; y: number }, step: number): void {
    if (!this.image || step <= 0) return;
    const imageWidth = this.image.width > 0 ? this.image.width : 1;
    const imageHeight = this.image.height > 0 ? this.image.height : 1;
    const fit = step * 0.92;
    const scale = Math.min(fit / imageWidth, fit / imageHeight);
    this.image.setDisplaySize(imageWidth * scale, imageHeight * scale);
    this.image.setPosition(center.x, center.y);
  }

  bounce(): void {
    if (!this.image) return;
    const baseX = this.image.scaleX;
    const baseY = this.image.scaleY;
    this.image.setScale(baseX, baseY);
    this.scene.tweens.add({
      targets: this.image,
      scaleX: baseX * 1.12,
      scaleY: baseY * 1.12,
      duration: 160,
      yoyo: true,
      repeat: 3,
    });
  }

  reset(): void {
    if (!this.image) return;
    this.scene.tweens.killTweensOf(this.image);
  }
}

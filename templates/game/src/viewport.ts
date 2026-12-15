import type Phaser from "phaser";

/**
 * Renders at the device's physical resolution so text and shapes stay sharp on phones.
 *
 * Phaser draws at CSS-pixel size by default, which looks blurry on high-density screens. The
 * game instead runs at `CSS size × devicePixelRatio` and is zoomed back down by the same factor,
 * so all game coordinates are physical pixels.
 */
const MAX_PIXEL_RATIO = 3;

export function pixelRatio(): number {
  return Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
}

export function physicalViewport(): { width: number; height: number } {
  const ratio = pixelRatio();
  return {
    width: Math.round(window.innerWidth * ratio),
    height: Math.round(window.innerHeight * ratio),
  };
}

/** Keeps the canvas equal to the viewport at every aspect ratio, as Playables requires. */
export function fitToViewport(game: Phaser.Game): void {
  const apply = () => {
    const { width, height } = physicalViewport();
    game.scale.setZoom(1 / pixelRatio());
    game.scale.resize(width, height);
  };
  window.addEventListener("resize", apply);
  apply();
}

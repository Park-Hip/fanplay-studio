import type Phaser from "phaser";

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

export function fitToViewport(game: Phaser.Game): void {
  const apply = () => {
    const { width, height } = physicalViewport();
    game.scale.setZoom(1 / pixelRatio());
    game.scale.resize(width, height);
  };
  window.addEventListener("resize", apply);
  apply();
}

import type Phaser from "phaser";
import { THEME, layoutMode, type LayoutMode } from "./theme.ts";

/** Share of the frame kept for the HUD strip above and the buttons below. */
const TOP = 0.16;
const BOTTOM = 0.14;

export function gardenSide(width: number, height: number, mode: LayoutMode): number {
  if (mode === "landscape") return Math.min(width * 0.72 * 0.94, height * 0.82);
  if (mode === "square") return Math.min(Math.min(width, height) * 0.7, height * 0.7);
  return Math.min(width * 0.92, height * 0.7);
}

export function gardenCenter(
  width: number,
  height: number,
  mode: LayoutMode,
): { x: number; y: number } {
  if (mode === "landscape") return { x: width * 0.28 + (width * 0.72) / 2, y: height / 2 };
  return { x: width / 2, y: (height * TOP + height * (1 - BOTTOM)) / 2 };
}

/** Converts a game (physical) pixel point to CSS pixels relative to the viewport. */
export function toCssPoint(
  point: { x: number; y: number },
  ratio: number,
): { x: number; y: number } {
  return { x: point.x / ratio, y: point.y / ratio };
}

/** Sky background with the wooden garden frame the plots sit on. */
export function paintGarden(
  background: Phaser.GameObjects.Graphics,
  width: number,
  height: number,
): void {
  const mode = layoutMode(width, height);
  const side = gardenSide(width, height, mode);
  const center = gardenCenter(width, height, mode);
  const pad = side * 0.03;
  background.clear();
  background.fillStyle(THEME.sky, 1);
  background.fillRect(0, 0, width, height);
  background.fillStyle(THEME.wood, 1);
  background.fillRoundedRect(
    center.x - side / 2 - pad,
    center.y - side / 2 - pad,
    side + pad * 2,
    side + pad * 2,
    side * 0.05,
  );
}

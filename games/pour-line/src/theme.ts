import { pixelRatio } from "./viewport.ts";

/** Visual constants from the brief. Everything is drawn in code, no images or audio. */
export const THEME = {
  background: 0x1b2540,
  glassInner: 0x2c3a5c,
  glassLine: 0xe8eef7,
  water: 0x3fa7f5,
  waterShine: 0x9ad4ff,
  target: 0xffd34d,
  selected: 0xffd34d,
  clear: 0x5ad17a,
  button: 0xff8a3d,
  scrim: 0x0b1020,
  text: "#ffffff",
  textMuted: "#c9d4ea",
  onButton: "#ffffff",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
} as const;

/** Font size in physical pixels, scaled from the short CSS side so every aspect ratio reads. */
export function fontPx(width: number, height: number, fraction: number, maxCss = 48): string {
  const ratio = pixelRatio();
  const shortCss = Math.min(width, height) / ratio;
  const css = Math.min(shortCss * fraction, maxCss);
  return `${String(Math.max(10, Math.round(css * ratio)))}px`;
}

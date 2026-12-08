/** Visual constants for Diều Giấy (Paper Kite). */
export const THEME = {
  skyTop: 0x14225a,
  skyBottom: 0x8fb4e8,
  cloud: 0xffffff,
  accent: 0xff7a4d,
  accentDeep: 0xc8422a,
  text: "#f7f9ff",
  textMuted: "#c7d2f0",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
} as const;

/** Vertical-flight tuning, all relative to the screen height so every aspect plays the same. */
export const RULES = {
  gravity: 1.6,
  flap: 1,
  maxFall: 1.6,
  maxRise: 1.3,
  startY: 0.45,
  x: 0.3,
  kiteWidth: 0.07,
  kiteHeight: 0.1,
} as const;

/** Font size scaled to the screen, so every aspect ratio stays legible. */
export function fontSize(width: number, height: number, ratio: number): string {
  return `${Math.round(Math.min(width, height) * ratio)}px`;
}

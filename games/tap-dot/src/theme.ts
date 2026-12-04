/** Visual constants. Restyle a game from its Channel DNA by editing this file first. */
export const THEME = {
  background: 0x0f1226,
  backgroundGlow: 0x1d2357,
  accent: 0xffc83d,
  accentDeep: 0xf08a24,
  text: "#f4f6ff",
  textMuted: "#a9b0d6",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
} as const;

/** Round tuning. */
export const RULES = {
  roundSeconds: 30,
  targetLifetimeMs: 1200,
  fastestTargetLifetimeMs: 500,
  /** Target radius as a share of the shorter screen side. */
  targetRadiusRatio: 0.07,
} as const;

/** Font size scaled to the screen, so every aspect ratio stays legible. */
export function fontSize(width: number, height: number, ratio: number): string {
  return `${Math.round(Math.min(width, height) * ratio)}px`;
}

/** Visual constants. Restyle a game from its Channel DNA by editing this file first. */
export const THEME = {
  background: 0x0f1226,
  backgroundGlow: 0x1d2357,
  cell: 0x1b2045,
  cellLine: 0x2b3168,
  goal: 0x2ee6a8,
  mainBlock: 0xff5d6c,
  blockA: 0x4ea8de,
  blockB: 0xf2c14e,
  blockC: 0xb58cf0,
  blockD: 0x5ecf8b,
  accent: 0xffc83d,
  accentDeep: 0xf08a24,
  text: "#f4f6ff",
  textMuted: "#a9b0d6",
  boardText: "#101430",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
} as const;

/** Board tuning. */
export const RULES = {
  gridSize: 4,
  /** Share of one cell a pointer must travel before a drag counts as a slide. */
  dragMinCellRatio: 0.28,
} as const;

/** Font size scaled to the screen, so every aspect ratio stays legible. */
export function fontSize(width: number, height: number, ratio: number): string {
  return `${Math.round(Math.min(width, height) * ratio)}px`;
}

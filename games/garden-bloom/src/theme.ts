/** Visual constants and layout helpers. The whole game draws from these values. */
export const THEME = {
  sky: 0xe8f6ff,
  wood: 0xa9744f,
  wiltFill: 0x8d6e63,
  sprout: 0x9e9e9e,
  bloomFill: 0x7ccb5e,
  petals: [0xff6f91, 0xff9671, 0xc17cff, 0x4fc3f7],
  pollen: 0xffd54f,
  hint: 0xffd54f,
  button: 0x4caf50,
  star: 0xffc107,
  starOff: 0xcfd8dc,
  panel: 0xffffff,
  textDark: "#2d3a2f",
  textMuted: "#5f6f63",
  textLight: "#ffffff",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
} as const;

export const RULES = {
  /** Minimum tap target, in CSS pixels, for every plot and button. */
  minTapCss: 44,
  tapGrowMs: 75,
  starStaggerMs: 170,
  hintPulseMs: 650,
} as const;

export type LayoutMode = "portrait" | "landscape" | "square";

export function layoutMode(width: number, height: number): LayoutMode {
  const ratio = width / height;
  if (ratio < 0.86) return "portrait";
  if (ratio > 1.16) return "landscape";
  return "square";
}

export function fontPx(unit: number, ratio: number): string {
  return `${String(Math.max(10, Math.round(unit * ratio)))}px`;
}

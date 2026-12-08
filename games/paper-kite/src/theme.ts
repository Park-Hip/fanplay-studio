/** Visual constants for Diều Giấy (Paper Kite). */
export const THEME = {
  skyTop: 0x14225a,
  skyBottom: 0x8fb4e8,
  cloud: 0xffffff,
  accent: 0xff7a4d,
  accentDeep: 0xc8422a,
  string: 0x7a5230,
  chime: 0xffd86b,
  text: "#f7f9ff",
  textMuted: "#c7d2f0",
  fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif',
} as const;

/** Vertical-flight and scroll tuning, all in fractions of the screen so every aspect plays the same. */
export const RULES = {
  gravity: 1.3,
  // A gentle impulse: one hop rises `flap^2 / (2*gravity)` ≈ 0.10 of the screen, comfortably
  // less than a gap, so the kite can be steered through a gap at every aspect ratio.
  flap: 0.5,
  maxFall: 1.6,
  maxRise: 1.3,
  startY: 0.45,
  x: 0.3,
  kiteWidth: 0.07,
  kiteHeight: 0.1,
  /**
   * Default gap height as a fraction of the screen height: the kite's own drawn height (tail
   * included) plus `gapMargin`, with a floor so it stays playable at every aspect ratio. Tests
   * override it in CSS pixels with `e2eNumber("gapSize", …)`, as the BRIEF specifies.
   */
  gapMinFraction: 0.34,
  gapMargin: 0.12,
  /** Where the gap centre may appear, as fractions of the screen height. */
  gapMin: 0.3,
  gapMax: 0.7,
  /** Cord drift speed at score 0, in CSS pixels per second; tests override via `e2eNumber("startSpeed", …)`. */
  startSpeedCss: 160,
  /** Fraction added to the drift speed per point, so a round tightens up and usually ends under 30 s. */
  speedPerPoint: 0.18,
  /** Upper bound on the multiplier, reached around 11 points, keeping the ramp bounded. */
  speedCap: 3.2,
  /** Horizontal distance between consecutive gaps, in screen widths. */
  pairSpacing: 0.8,
  /** Where the first pair starts, just off the right edge. */
  firstPairX: 1.15,
  /** Cord thickness as a fraction of the screen width. */
  cordThickness: 0.03,
} as const;

/** Font size scaled to the screen, so every aspect ratio stays legible. */
export function fontSize(width: number, height: number, ratio: number): string {
  return `${Math.round(Math.min(width, height) * ratio)}px`;
}

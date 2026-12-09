import type Phaser from "phaser";
import { BEAD_RADIUS, cordGeometry } from "./collide.ts";
import { RULES, THEME } from "./theme.ts";

export interface GapPair {
  /** Gap centre as a fraction of the screen width; drifts toward 0. */
  x: number;
  /** Gap centre as a fraction of the screen height. */
  gapY: number;
  /** Monotonic index, used to derive a deterministic gap height. */
  serial: number;
  /** True once the kite's column has passed this gap. */
  scored: boolean;
}

/** Deterministic gap-centre height for a given seed and pair index, in `[gapMin, gapMax]`. */
export function gapYFor(seed: number, serial: number, gapMin: number, gapMax: number): number {
  let t = (seed ^ Math.imul(serial + 1, 0x9e37_79b9)) >>> 0;
  t = Math.imul(t ^ (t >>> 15), 0x2c1b_3c6d) >>> 0;
  t = Math.imul(t ^ (t >>> 12), 0x297a_2d39) >>> 0;
  const r = ((t ^ (t >>> 15)) >>> 0) / 4_294_967_296;
  return gapMin + r * (gapMax - gapMin);
}

/**
 * Wind-chime cord pairs: one cord hangs from the top, one grows from the bottom, with a gap
 * between them. Pairs drift right-to-left; the game counts each gap the kite passes through.
 */
export class Chimes {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly seed: number;
  readonly pairs: GapPair[] = [];
  private nextSerial = 0;

  constructor(scene: Phaser.Scene, seed: number) {
    this.graphics = scene.add.graphics().setDepth(1);
    this.seed = seed;
  }

  /** Restarts the stream from just off the right edge. */
  reset(): void {
    this.pairs.length = 0;
    this.nextSerial = 0;
    this.spawn(RULES.firstPairX);
  }

  update(dtSeconds: number, scrollSpeed: number): void {
    for (const pair of this.pairs) pair.x -= scrollSpeed * dtSeconds;
    // Drop pairs that have fully left the left edge.
    while (this.pairs.length > 0 && (this.pairs[0]?.x ?? 0) < -0.2) this.pairs.shift();
    if (this.pairs.length === 0) this.spawn(RULES.firstPairX);
    const rightmost = this.pairs[this.pairs.length - 1]?.x ?? RULES.firstPairX;
    if (rightmost < RULES.firstPairX) this.spawn(rightmost + RULES.pairSpacing);
  }

  private spawn(x: number): void {
    const serial = this.nextSerial;
    this.nextSerial += 1;
    this.pairs.push({
      x,
      gapY: gapYFor(this.seed, serial, RULES.gapMin, RULES.gapMax),
      serial,
      scored: false,
    });
  }

  /** The nearest unscored pair, or `undefined` when none are left. */
  nextPair(): GapPair | undefined {
    let best: GapPair | undefined;
    for (const pair of this.pairs) {
      if (pair.scored) continue;
      if (best === undefined || pair.x < best.x) best = pair;
    }
    return best;
  }

  /** Wipes the cording, e.g. when a round ends and the over-panel must read cleanly. */
  clear(): void {
    this.graphics.clear();
  }

  draw(width: number, height: number, gapFraction: number, cordWidth: number): void {
    const g = this.graphics.clear();
    for (const pair of this.pairs) {
      const { cordX, rectTop, rectBottom } = cordGeometry(
        pair.x,
        pair.gapY,
        width,
        height,
        gapFraction,
        cordWidth,
      );
      g.fillStyle(THEME.string, 1);
      g.fillRect(cordX - cordWidth / 2, 0, cordWidth, rectTop);
      g.fillRect(cordX - cordWidth / 2, rectBottom, cordWidth, height - rectBottom);
      // A little chime bead at each cord tip facing the gap.
      g.fillStyle(THEME.chime, 1);
      g.fillCircle(cordX, rectTop, cordWidth * BEAD_RADIUS);
      g.fillCircle(cordX, rectBottom, cordWidth * BEAD_RADIUS);
    }
  }
}

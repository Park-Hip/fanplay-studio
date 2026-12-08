/** One wind-chime cord pair in the pixels it is drawn with, plus the band that is safe to fly. */
export interface CordGeometry {
  /** Cord centre line, in pixels from the left edge. */
  cordX: number;
  /** Drawn cord width, in pixels. */
  cordWidth: number;
  /** Bottom of the upper cord, in pixels from the top edge. */
  rectTop: number;
  /** Top of the lower cord, in pixels from the top edge. */
  rectBottom: number;
  /** Half the cording's horizontal reach, including the chime bead at each tip. */
  cordHalf: number;
  /** Top of the free band: the upper cord's end plus its bead. */
  freeTop: number;
  /** Bottom of the free band: the lower cord's end minus its bead. */
  freeBottom: number;
}

/** The bead at each cord tip, as a multiple of the cord width. Also its radius in pixels. */
export const BEAD_RADIUS = 0.9;

/**
 * Geometry for the pair at `pairX` (a screen-width fraction) with its gap centred on `gapY` (a
 * screen-height fraction). Drawing and collision both read this, so what the player sees is what
 * the game tests: the beads intrude into the gap, so the free band is narrower than the gap.
 */
export function cordGeometry(
  pairX: number,
  gapY: number,
  width: number,
  height: number,
  gapFraction: number,
  cordWidth: number,
): CordGeometry {
  const gapHalf = (gapFraction * height) / 2;
  const gapCenter = gapY * height;
  const rectTop = Math.min(height, Math.max(0, gapCenter - gapHalf));
  const rectBottom = Math.min(height, Math.max(0, gapCenter + gapHalf));
  const bead = cordWidth * BEAD_RADIUS;
  return {
    cordX: pairX * width,
    cordWidth,
    rectTop,
    rectBottom,
    cordHalf: Math.max(cordWidth / 2, bead),
    freeTop: rectTop + bead,
    freeBottom: rectBottom - bead,
  };
}

/** The kite's drawn outline as distances from its centre, in pixels. */
export interface KiteProfile {
  cx: number;
  cy: number;
  halfWidth: number;
  halfHeight: number;
  bottomExtent: number;
}

type Point = readonly [number, number];

/** A straight segment of the kite's outline: its start and end points. */
type Segment = readonly [Point, Point];

interface Slab {
  lo: number;
  hi: number;
}

function clip(p: number, q: number, slab: Slab): boolean {
  if (p === 0) return q >= 0;
  const r = q / p;
  if (p < 0) {
    if (r > slab.hi) return false;
    if (r > slab.lo) slab.lo = r;
  } else {
    if (r < slab.lo) return false;
    if (r < slab.hi) slab.hi = r;
  }
  return true;
}

/** True when the segment `a`–`b` crosses the axis-aligned rectangle (Liang–Barsky clip). */
function segmentHitsRect(
  a: Point,
  b: Point,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
): boolean {
  const slab: Slab = { lo: 0, hi: 1 };
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  return (
    clip(-dx, a[0] - x0, slab) &&
    clip(dx, x1 - a[0], slab) &&
    clip(-dy, a[1] - y0, slab) &&
    clip(dy, y1 - a[1], slab)
  );
}

/** The kite's outline: the diamond's four edges plus the two segments of its bow tail. */
function kiteSegments({
  cx,
  cy,
  halfWidth: hw,
  halfHeight: hh,
  bottomExtent,
}: KiteProfile): Segment[] {
  const top: Point = [cx, cy - hh];
  const right: Point = [cx + hw, cy];
  const bottom: Point = [cx, cy + hh];
  const left: Point = [cx - hw, cy];
  const height = hh * 2;
  const tailBend: Point = [cx - hw * 0.24, cy + height * 0.78];
  const tailEnd: Point = [cx + hw * 0.2, cy + bottomExtent];
  return [
    [top, right],
    [right, bottom],
    [bottom, left],
    [left, top],
    [bottom, tailBend],
    [tailBend, tailEnd],
  ];
}

/** True when the segment `a`–`b` comes within `radius` of `centre` (the drawn bead). */
function segmentHitsCircle(a: Point, b: Point, centre: Point, radius: number): boolean {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const lengthSq = dx * dx + dy * dy;
  // Closest point on the segment to the circle centre, clamped to the segment's ends.
  const t =
    lengthSq === 0
      ? 0
      : Math.max(0, Math.min(1, ((centre[0] - a[0]) * dx + (centre[1] - a[1]) * dy) / lengthSq));
  const nearestX = a[0] + t * dx;
  const nearestY = a[1] + t * dy;
  return Math.hypot(centre[0] - nearestX, centre[1] - nearestY) <= radius;
}

/**
 * True when any drawn part of the kite touches the cording exactly as it is drawn: two rectangles
 * of the true cord width reaching the free band from the top and bottom edges, plus the round
 * chime bead at each cord tip. A bounding box would report hits in the corners beside a bead.
 */
export function kiteHitsCord(kite: KiteProfile, cord: CordGeometry): boolean {
  const half = cord.cordWidth / 2;
  const x0 = cord.cordX - half;
  const x1 = cord.cordX + half;
  const beadRadius = cord.cordWidth * BEAD_RADIUS;
  const beads: Point[] = [
    [cord.cordX, cord.rectTop],
    [cord.cordX, cord.rectBottom],
  ];
  const hits = ([a, b]: Segment) =>
    segmentHitsRect(a, b, x0, -1e9, x1, cord.rectTop) ||
    segmentHitsRect(a, b, x0, cord.rectBottom, x1, 1e9) ||
    beads.some((bead) => segmentHitsCircle(a, b, bead, beadRadius));
  return kiteSegments(kite).some(hits);
}

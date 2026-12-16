export type TileKind = "empty" | "source" | "goal" | "straight" | "elbow";

export interface TileInfo {
  readonly kind: TileKind;
  readonly baseRotation: number;
}

export const DIR_UP = 0;
export const DIR_RIGHT = 1;
export const DIR_DOWN = 2;
export const DIR_LEFT = 3;

const STEP_X = [0, 1, 0, -1];
const STEP_Y = [-1, 0, 1, 0];

export function parseTile(raw: string): TileInfo {
  if (raw === ".") return { kind: "empty", baseRotation: 0 };
  if (raw === "S") return { kind: "source", baseRotation: 0 };
  if (raw === "G") return { kind: "goal", baseRotation: 0 };
  const rotation = Number.parseInt(raw.slice(1), 10);
  if (raw.startsWith("I") && Number.isInteger(rotation)) {
    return { kind: "straight", baseRotation: ((rotation % 4) + 4) % 4 };
  }
  if (raw.startsWith("L") && Number.isInteger(rotation)) {
    return { kind: "elbow", baseRotation: ((rotation % 4) + 4) % 4 };
  }
  return { kind: "empty", baseRotation: 0 };
}

export function parseTiles(rawTiles: readonly string[]): TileInfo[] {
  return rawTiles.map((raw) => parseTile(raw));
}

export function isPipe(tile: TileInfo): boolean {
  return tile.kind === "straight" || tile.kind === "elbow";
}

export function initialRotations(tiles: readonly TileInfo[]): number[] {
  return tiles.map((tile) => (isPipe(tile) ? tile.baseRotation : 0));
}

export function openingsFor(tile: TileInfo, rotation: number): readonly number[] {
  const rot = ((rotation % 4) + 4) % 4;
  switch (tile.kind) {
    case "source":
      return [DIR_RIGHT];
    case "goal":
      return [DIR_LEFT];
    case "straight":
      return [rot, (rot + 2) % 4];
    case "elbow":
      return [rot, (rot + 1) % 4];
    default:
      return [];
  }
}

export function rotatedRotations(
  tiles: readonly TileInfo[],
  rotations: readonly number[],
  index: number,
): number[] {
  const next = [...rotations];
  const tile = tiles[index];
  if (!tile || !isPipe(tile)) return next;
  next[index] = ((((next[index] ?? tile.baseRotation) + 1) % 4) + 4) % 4;
  return next;
}

export function indexOfKind(tiles: readonly TileInfo[], kind: TileKind): number {
  const index = tiles.findIndex((tile) => tile.kind === kind);
  if (index < 0) throw new Error(`Level has no ${kind} tile`);
  return index;
}

export function computeReachable(
  tiles: readonly TileInfo[],
  rotations: readonly number[],
  cols: number,
  rows: number,
): Set<number> {
  const source = indexOfKind(tiles, "source");
  const reachable = new Set<number>([source]);
  const queue = [source];
  while (queue.length > 0) {
    const current = queue.shift() ?? source;
    const tile = tiles[current];
    if (!tile) continue;
    const col = current % cols;
    const row = Math.floor(current / cols);
    const openings = openingsFor(tile, rotations[current] ?? tile.baseRotation);
    for (const dir of openings) {
      const nextCol = col + (STEP_X[dir] ?? 0);
      const nextRow = row + (STEP_Y[dir] ?? 0);
      if (nextCol < 0 || nextCol >= cols || nextRow < 0 || nextRow >= rows) continue;
      const nextIndex = nextRow * cols + nextCol;
      if (reachable.has(nextIndex)) continue;
      const neighbour = tiles[nextIndex];
      if (!neighbour) continue;
      const opposite = (dir + 2) % 4;
      const neighbourOpenings = openingsFor(
        neighbour,
        rotations[nextIndex] ?? neighbour.baseRotation,
      );
      if (!neighbourOpenings.includes(opposite)) continue;
      reachable.add(nextIndex);
      queue.push(nextIndex);
    }
  }
  return reachable;
}

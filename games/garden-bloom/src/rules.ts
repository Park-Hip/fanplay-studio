import { LEVELS, LEVEL_COUNT } from "./data/levels.ts";

/** Everything the game persists: the highest unlocked level and the fewest taps per level. */
export interface SaveData {
  /** Highest unlocked level, 1 to `LEVEL_COUNT`. */
  unlocked: number;
  /** Fewest taps each level was cleared in, one entry per level; `null` means not cleared. */
  best: (number | null)[];
}

export function emptySave(): SaveData {
  return { unlocked: 1, best: Array<number | null>(LEVEL_COUNT).fill(null) };
}

/** Clamps anything read from storage back into the shape and ranges the game expects. */
export function normalizeSave(raw: unknown): SaveData {
  const fallback = emptySave();
  if (typeof raw !== "object" || raw === null) return fallback;
  const data = raw as { unlocked?: unknown; best?: unknown };
  const bestRaw = Array.isArray(data.best) ? (data.best as readonly unknown[]) : [];
  const best = fallback.best.map((_, index) => {
    const value = bestRaw[index];
    return typeof value === "number" && Number.isSafeInteger(value) && value >= 1 ? value : null;
  });
  const unlockedRaw =
    typeof data.unlocked === "number" && Number.isFinite(data.unlocked)
      ? Math.trunc(data.unlocked)
      : 1;
  return {
    unlocked: Math.min(LEVEL_COUNT, Math.max(1, unlockedRaw)),
    best,
  };
}

/** Applies one tap: the plot blooms, its edge neighbours flip, diagonals stay put. */
export function tapCell(
  cells: readonly number[],
  rows: number,
  cols: number,
  row: number,
  col: number,
): number[] {
  const next = [...cells];
  next[row * cols + col] = 1;
  const neighbours: readonly Step[] = [
    [row - 1, col],
    [row + 1, col],
    [row, col - 1],
    [row, col + 1],
  ];
  for (const neighbour of neighbours) {
    const [nr, nc] = neighbour;
    if (nr < 0 || nr >= rows || nc < 0 || nc >= cols) continue;
    const index = nr * cols + nc;
    next[index] = next[index] === 1 ? 0 : 1;
  }
  return next;
}

type Step = readonly [number, number];

export function allBloomed(cells: readonly number[]): boolean {
  return cells.every((value) => value === 1);
}

/** Monkey-test invariants for the garden: non-empty messages name what broke. */
export function gardenViolations(
  cells: readonly number[],
  rows: number,
  cols: number,
  taps: number,
  won: boolean,
): string[] {
  const issues: string[] = [];
  if (taps < 0) issues.push("tap count is negative");
  if (cells.length !== rows * cols) issues.push("plot count mismatch");
  if (cells.some((value) => value !== 0 && value !== 1)) {
    issues.push("a plot is neither wilted (0) nor blooming (1)");
  }
  if (won && !allBloomed(cells)) issues.push("level won while a plot is still wilted");
  return issues;
}

/** 3 stars at or under par, 2 stars up to par + 2, otherwise 1. */
export function starsFor(taps: number, par: number): number {
  if (taps <= par) return 3;
  if (taps <= par + 2) return 2;
  return 1;
}

export function starsForBest(best: number, par: number): number {
  return starsFor(best, par);
}

/** Total stars across the saved records, 0 to 12. */
export function totalStars(best: readonly (number | null)[]): number {
  return LEVELS.reduce((sum, level, index) => {
    const record = best[index];
    return record === null || record === undefined ? sum : sum + starsForBest(record, level.par);
  }, 0);
}

/** The smallest unplayed level, or level 1 when every level has a record. */
export function firstUnplayed(best: readonly (number | null)[]): number {
  const index = LEVELS.findIndex((_, at) => best[at] === null || best[at] === undefined);
  return index === -1 ? 1 : index + 1;
}

export interface ClearResult {
  readonly save: SaveData;
  /** True when this clear set a first or better record, or unlocked a new level. */
  readonly improved: boolean;
}

/** Records a clear; a level's best only moves when the run used fewer taps. */
export function recordClear(save: SaveData, levelIndex: number, taps: number): ClearResult {
  const level = LEVELS[levelIndex];
  if (!level) return { save, improved: false };
  const previous = save.best[levelIndex] ?? null;
  const bestTaps = previous === null || taps < previous ? taps : previous;
  const unlocked = Math.max(save.unlocked, Math.min(LEVEL_COUNT, levelIndex + 2));
  if (bestTaps === previous && unlocked === save.unlocked) {
    return { save, improved: false };
  }
  const best = save.best.map((value, at) => (at === levelIndex ? bestTaps : value));
  return { save: { unlocked, best }, improved: true };
}

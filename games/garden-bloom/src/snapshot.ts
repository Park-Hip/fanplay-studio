import { LEVEL_COUNT, type Level } from "./data/levels.ts";
import { toCssPoint } from "./garden-layout.ts";
import type { GridView } from "./grid-view.ts";
import type { Hud } from "./hud.ts";
import type { SaveData } from "./kit.ts";
import { totalStars } from "./rules.ts";
import type { WinPanel } from "./win-panel.ts";

export interface SnapshotSource {
  readonly level: Level;
  readonly levelIndex: number;
  readonly save: SaveData;
  readonly cells: readonly number[];
  readonly taps: number;
  readonly won: boolean;
  readonly stars: number;
  readonly hintIndex: number | null;
  readonly grid: GridView;
  readonly hud: Hud;
  readonly winPanel: WinPanel;
  readonly ratio: number;
}

/** The serializable game record published for gameplay tests, in CSS pixels. */
export function buildSnapshot(source: SnapshotSource): Readonly<Record<string, unknown>> {
  const { level, save, grid, hud, winPanel, ratio } = source;
  const bounds = grid.gridBounds;
  const hintVisible = source.hintIndex !== null;
  return {
    level: level.id,
    levelCount: LEVEL_COUNT,
    levelIndex: source.levelIndex,
    rows: level.rows,
    cols: level.cols,
    par: level.par,
    cells: [...source.cells],
    taps: source.taps,
    won: source.won,
    stars: source.stars,
    best: [...save.best],
    unlocked: save.unlocked,
    totalStars: totalStars(save.best),
    hintCell: source.hintIndex ?? -1,
    hintVisible,
    cellSize: grid.cellSize() / ratio,
    gridOrigin: toCssPoint({ x: bounds.x, y: bounds.y }, ratio),
    texts: [...hud.visibleTexts(), ...winPanel.visibleTexts()],
    restartButton: toCssPoint(hud.centerOf("restart"), ratio),
    prevButton: toCssPoint(hud.centerOf("prev"), ratio),
    nextButton: toCssPoint(hud.centerOf("next"), ratio),
    prevEnabled: source.levelIndex > 0,
    nextEnabled: source.levelIndex + 2 <= save.unlocked,
    buttonHeight: hud.sizeOf("restart").height / ratio,
    winButton: source.won ? toCssPoint(winPanel.buttonPoint(), ratio) : null,
  };
}

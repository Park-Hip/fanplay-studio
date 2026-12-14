import Phaser from "phaser";
import { e2eNumber } from "@fanplay/playables-kit/test-hooks";
import { LEVELS, LEVEL_COUNT, levelByNumber, type Level, type Step } from "../data/levels.ts";
import { publishGameHooks } from "../debug-hooks.ts";
import { gardenCenter, gardenSide, paintGarden, toCssPoint } from "../garden-layout.ts";
import { GridView } from "../grid-view.ts";
import { Hud } from "../hud.ts";
import { stringsFor, type Strings } from "../i18n.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import {
  allBloomed,
  firstUnplayed,
  gardenViolations,
  normalizeSave,
  recordClear,
  starsFor,
  tapCell,
  totalStars,
} from "../rules.ts";
import { layoutMode } from "../theme.ts";
import { buildSnapshot } from "../snapshot.ts";
import { WinPanel } from "../win-panel.ts";
import { pixelRatio } from "../viewport.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

/**
 * One move per tap: the tapped plot always blooms, its edge neighbours flip, and every plot
 * blooming wins the level. The garden keeps the player's fewest-taps record and star total.
 */
export class PlayScene extends Phaser.Scene {
  private save: SaveData = normalizeSave(undefined);
  private language: Language = "en";
  private strings: Strings = stringsFor("en");
  private levelIndex = 0;
  private cells: number[] = [];
  private taps = 0;
  private won = false;
  private stars = 0;
  private pressedCell: number | null = null;
  private background!: Phaser.GameObjects.Graphics;
  private grid!: GridView;
  private hud!: Hud;
  private winPanel!: WinPanel;

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    this.save = normalizeSave(data.save);
    this.language = data.language;
    this.strings = stringsFor(data.language);
    this.levelIndex = 0;
    this.cells = [];
    this.taps = 0;
    this.won = false;
    this.stars = 0;
    this.pressedCell = null;
  }

  create(): void {
    this.background = this.add.graphics().setDepth(0);
    this.grid = new GridView(this);
    this.hud = new Hud(this, this.strings);
    this.winPanel = new WinPanel(this, this.strings);

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.onPointerUp);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });

    // 0 means "smallest unplayed level"; a test passes `startLevel` to open a level directly.
    const startLevel = e2eNumber("startLevel", 0);
    this.startLevel(startLevel > 0 ? startLevel - 1 : firstUnplayed(this.save.best) - 1);

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishHooks();
  }

  private currentLevel(): Level {
    return LEVELS[this.levelIndex] ?? levelByNumber(1);
  }

  private startLevel(index: number): void {
    const clamped = Math.min(LEVEL_COUNT - 1, Math.max(0, index));
    const level = LEVELS[clamped];
    if (!level) return;
    this.levelIndex = clamped;
    this.cells = [...level.cells];
    this.taps = 0;
    this.won = false;
    this.stars = 0;
    this.pressedCell = null;
    this.winPanel.hide();
    this.grid.build(level.rows, level.cols);
    this.layout();
    this.grid.render(this.cells, this.hintIndex());
    this.hud.setValues(this.hudValues());
    this.hud.setButtons(this.levelIndex > 0, this.levelIndex + 2 <= this.save.unlocked);
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    const mode = layoutMode(width, height);
    paintGarden(this.background, width, height);
    const center = gardenCenter(width, height, mode);
    this.grid.layout(center.x, center.y, gardenSide(width, height, mode));
    this.hud.layout(width, height, mode);
    if (this.winPanel.visible) this.winPanel.resize(mode, width, height);
  };

  private hintIndex(): number | null {
    const level = this.currentLevel();
    if (this.taps > 0 || level.hint === undefined) return null;
    const [row, col] = level.hint;
    return row * level.cols + col;
  }

  private hudValues() {
    const level = this.currentLevel();
    return {
      level: level.id,
      total: LEVEL_COUNT,
      taps: this.taps,
      par: level.par,
      stars: totalStars(this.save.best),
      hint: this.hintIndex() === null ? null : this.strings.hint,
    };
  }

  private readonly onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    this.pressedCell = this.won ? null : this.grid.cellAt(pointer.x, pointer.y);
  };

  private readonly onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    const pressed = this.pressedCell;
    this.pressedCell = null;
    if (this.won) {
      if (this.winPanel.hit(pointer.x, pointer.y)) this.finishWon();
      return;
    }
    const button = this.hud.hit(pointer.x, pointer.y);
    if (button === "restart") {
      this.startLevel(this.levelIndex);
      return;
    }
    if (button === "prev") {
      this.startLevel(this.levelIndex - 1);
      return;
    }
    if (button === "next") {
      this.startLevel(this.levelIndex + 1);
      return;
    }
    const cell = this.grid.cellAt(pointer.x, pointer.y);
    if (cell === null || cell !== pressed) return;
    this.applyTap(cell);
  };

  private applyTap(cell: number): void {
    const level = this.currentLevel();
    this.cells = tapCell(
      this.cells,
      level.rows,
      level.cols,
      Math.floor(cell / level.cols),
      cell % level.cols,
    );
    this.taps += 1;
    this.grid.pop(cell);
    this.grid.render(this.cells, this.hintIndex());
    this.hud.setValues(this.hudValues());
    if (allBloomed(this.cells)) this.winLevel();
  }

  private winLevel(): void {
    const level = this.currentLevel();
    this.won = true;
    this.stars = starsFor(this.taps, level.par);
    const result = recordClear(this.save, this.levelIndex, this.taps);
    if (result.improved) {
      this.save = result.save;
      void kit.save.save(this.save).catch((error: unknown) => {
        kit.health.logError();
        console.error(error);
      });
    }
    this.hud.setValues(this.hudValues());
    this.hud.setButtons(this.levelIndex > 0, this.levelIndex + 2 <= this.save.unlocked);
    const { width, height } = this.scale;
    this.winPanel.show(
      {
        stars: this.stars,
        taps: this.taps,
        best: this.save.best[this.levelIndex] ?? null,
        lastLevel: this.levelIndex >= LEVEL_COUNT - 1,
      },
      layoutMode(width, height),
      width,
      height,
    );
  }

  private finishWon(): void {
    this.startLevel(this.levelIndex >= LEVEL_COUNT - 1 ? 0 : this.levelIndex + 1);
  }

  private publishHooks(): void {
    const ratio = pixelRatio();
    const saveSnapshot = (): SaveData => ({
      unlocked: this.save.unlocked,
      best: [...this.save.best],
    });
    publishGameHooks(this, {
      gameState: () =>
        buildSnapshot({
          level: this.currentLevel(),
          levelIndex: this.levelIndex,
          save: this.save,
          cells: this.cells,
          taps: this.taps,
          won: this.won,
          stars: this.stars,
          hintIndex: this.hintIndex(),
          grid: this.grid,
          hud: this.hud,
          winPanel: this.winPanel,
          ratio,
        }),
      invariants: () =>
        gardenViolations(
          this.cells,
          this.currentLevel().rows,
          this.currentLevel().cols,
          this.taps,
          this.won,
        ),
      readSave: saveSnapshot,
      writeSample: async () => {
        const next = normalizeSave({ unlocked: 2, best: [1, null, null, null] });
        this.save = next;
        await kit.save.save(next);
        return saveSnapshot();
      },
      currentLevel: () => this.currentLevel().id,
      status: () => (this.won ? "won" : "playing"),
      solutionPoint: (levelNumber, step: Step) => {
        const level = levelByNumber(levelNumber);
        const [row, col] = step;
        return toCssPoint(this.grid.centerOf(row * level.cols + col), ratio);
      },
      nextLevelPoint: () => (this.won ? toCssPoint(this.winPanel.buttonPoint(), ratio) : null),
      language: this.language,
    });
  }
}

import Phaser from "phaser";
import { Background } from "../background.ts";
import { BoardView } from "../board-view.ts";
import { boardString, directionFromDrag, pieceAt, slidePieces } from "../board.ts";
import { Hud } from "../hud.ts";
import { stringsFor } from "../i18n.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import { levelByNumber, LEVELS, TOTAL_LEVELS, type Level, type Piece } from "../levels.ts";
import { bestMovesFor, levelsClearedIn, recordClear } from "../progress.ts";
import { e2eNumber, publishDebugState } from "@fanplay/playables-kit/test-hooks";
import { RULES } from "../theme.ts";
import { pixelRatio } from "../viewport.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

export type Phase = "menu" | "playing" | "cleared";

/**
 * Core loop: drag one piece; it slides until a wall or another piece stops it, and every slide
 * counts as one move. A slide the piece cannot make does not count. Landing the main piece on
 * the goal clears the level; the next tap moves on, or shows the overall win after the last one.
 */
export class PlayScene extends Phaser.Scene {
  private phase: Phase = "menu";
  private save!: SaveData;
  private language!: Language;
  private level!: Level;
  private pieces: readonly Piece[] = [];
  private moves = 0;
  /** Level ids cleared this session; `levelsCleared` is at least the saved count. */
  private readonly clearedLevels = new Set<number>();
  private hud!: Hud;
  private board!: BoardView;
  private background!: Background;
  private pressed: { pieceId: string; x: number; y: number } | null = null;

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    this.save = { ...data.save };
    this.language = data.language;
    this.phase = "menu";
    this.level = levelByNumber(1);
    this.pieces = this.level.pieces;
    this.moves = 0;
  }

  create(): void {
    this.background = new Background(this);
    this.board = new BoardView(this);
    this.hud = new Hud(this, stringsFor(this.language));

    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
    this.input.on(Phaser.Input.Events.POINTER_UP, this.onPointerUp);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });
    this.layout();

    // 0 keeps the menu; a test passes `startLevel` to open straight into a level.
    const startLevel = e2eNumber("startLevel", 0);
    if (startLevel > 0) this.startLevel(levelByNumber(startLevel));
    else this.showMenu();

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishDebugState();
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    this.background.layout(width, height);
    this.hud.layout(width, height);
    this.board.layout(width, height);
    if (this.phase !== "cleared") this.board.render(this.level, this.pieces);
  };

  private get levelsCleared(): number {
    return Math.max(levelsClearedIn(this.save), this.clearedLevels.size);
  }

  private showMenu(): void {
    this.phase = "menu";
    this.board.setVisible(false);
    this.hud.show("menu", {
      cleared: this.levelsCleared,
      total: TOTAL_LEVELS,
      level: this.level.id,
      moves: 0,
      par: this.level.par,
      won: false,
    });
  }

  private startLevel(level: Level): void {
    this.phase = "playing";
    this.level = level;
    this.pieces = level.pieces;
    this.moves = 0;
    this.pressed = null;
    this.board.setVisible(true);
    this.board.render(level, this.pieces);
    this.hud.show("playing", {
      cleared: this.levelsCleared,
      total: TOTAL_LEVELS,
      level: level.id,
      moves: 0,
      par: level.par,
      won: false,
    });
  }

  private readonly onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (this.phase !== "playing") return;
    const cell = this.board.cellAt(pointer.x, pointer.y);
    const piece = cell ? pieceAt(this.pieces, cell) : undefined;
    this.pressed = piece ? { pieceId: piece.id, x: pointer.x, y: pointer.y } : null;
  };

  private readonly onPointerUp = (pointer: Phaser.Input.Pointer): void => {
    if (this.phase === "menu") {
      this.startLevel(levelByNumber(1));
      return;
    }
    if (this.phase === "cleared") {
      this.advance();
      return;
    }

    const pressed = this.pressed;
    this.pressed = null;
    if (this.hud.restartHit(pointer.x, pointer.y)) {
      // Restart the same level: board back to its start, moves to 0, records untouched.
      this.startLevel(this.level);
      return;
    }
    if (!pressed) return;

    const minDistance = this.board.cellSize() * RULES.dragMinCellRatio;
    const direction = directionFromDrag(pointer.x - pressed.x, pointer.y - pressed.y, minDistance);
    if (!direction) return;

    const result = slidePieces(this.pieces, pressed.pieceId, direction);
    if (!result.moved) return;
    this.pieces = result.pieces;
    this.moves += 1;
    this.sound.play("slide");
    this.board.render(this.level, this.pieces);
    this.hud.setMoves(this.moves);

    const mainPiece = this.pieces.find((piece) => piece.main);
    if (mainPiece?.x === this.level.goal.x && mainPiece.y === this.level.goal.y) {
      this.clearLevel();
    }
  };

  /** Freezes the game on the win and shows the result: moves, par, and the overall win at the end. */
  private clearLevel(): void {
    this.phase = "cleared";
    this.clearedLevels.add(this.level.id);
    this.persistClear(this.level.id, this.moves);
    const won = this.levelsCleared >= TOTAL_LEVELS;
    this.board.setVisible(false);
    this.hud.show("cleared", {
      cleared: this.levelsCleared,
      total: TOTAL_LEVELS,
      level: this.level.id,
      moves: this.moves,
      par: this.level.par,
      won,
    });
  }

  /**
   * Records the clear and saves only when it beat the level's record. A failed write keeps the
   * run playable; the next clear tries again.
   */
  private persistClear(levelId: number, moves: number): void {
    const result = recordClear(this.save, levelId, moves);
    if (!result.improved) return;
    this.save = result.save;
    kit.save.save(this.save).catch((error: unknown) => {
      kit.health.logError();
      console.error(error);
    });
  }

  /** After a clear: next level, or back to level 1 after the whole campaign is done. */
  private advance(): void {
    const next = this.level.id + 1;
    this.startLevel(levelByNumber(next <= LEVELS.length ? next : 1));
  }

  private publishDebugState(): void {
    const ratio = pixelRatio();
    const phaser = this.game;
    const sound = this.sound;
    const gameState = () => {
      const cssPoint = (point: { x: number; y: number }) => ({
        x: point.x / ratio,
        y: point.y / ratio,
      });
      return {
        phase: this.phase,
        level: this.level.id,
        moves: this.moves,
        par: this.level.par,
        board: boardString(this.level, this.pieces),
        // What the cleared panel actually shows, so a test catches a missing moves/par line.
        resultText: this.hud.resultText,
        // Every string on screen, so the language test reads the real UI.
        texts: this.hud.visibleTexts(),
        // Centre of the restart button in CSS pixels, so tests can tap it.
        restartButton: cssPoint(this.hud.restartButtonPoint()),
        levelsCleared: this.levelsCleared,
        // The contract reads bestScore; here it is the number of levels cleared.
        bestScore: this.save.bestScore,
        // Per-level records as separate keys, so a test reads them without indexing.
        bestMoves1: bestMovesFor(this.save, 1),
        bestMoves2: bestMovesFor(this.save, 2),
        bestMoves3: bestMovesFor(this.save, 3),
        // CSS-pixel geometry, so tests can drag with real pointer events at any aspect ratio.
        pieces: this.pieces.map((piece) => ({
          ...cssPoint(this.board.cellCenter(piece)),
          id: piece.id,
        })),
        goal: cssPoint(this.board.cellCenter(this.level.goal)),
        cellSize: this.board.cellSize() / ratio,
        boardOrigin: cssPoint({ x: this.board.bounds.x, y: this.board.bounds.y }),
      };
    };
    publishDebugState<SaveData>(
      {
        get frame() {
          return phaser.loop.frame;
        },
        get paused() {
          return phaser.isPaused;
        },
        get muted() {
          return sound.mute;
        },
        language: this.language,
        get game() {
          return gameState();
        },
      },
      {
        game: this.game,
        save: {
          read: () => ({ ...this.save, bestMoves: [...this.save.bestMoves] }),
          writeSample: async () => {
            const next = recordClear(this.save, 1, this.level.par).save;
            this.save = next;
            await kit.save.save(next);
            return { ...next, bestMoves: [...next.bestMoves] };
          },
        },
      },
    );
  }
}

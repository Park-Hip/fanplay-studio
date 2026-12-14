import Phaser from "phaser";
import { e2eNumber } from "@fanplay/playables-kit/test-hooks";
import { LEVELS, levelByNumber, tapsFor } from "../data/levels.ts";
import { publishGameHooks } from "../debug-hooks.ts";
import { GlassView } from "../glass-view.ts";
import { HudView } from "../hud.ts";
import { stringsFor, type Strings } from "../i18n.ts";
import { emptySave, kit, type Language, type SaveData } from "../kit.ts";
import { geometryFor } from "../layout.ts";
import { PanelView } from "../panel.ts";
import {
  bestPoursFor,
  firstUnclearedIndex,
  holdsTarget,
  levelsClearedIn,
  pourInto,
  recordClear,
  startAmounts,
} from "../rules.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

type Phase = "menu" | "playing" | "cleared" | "won";

function copySave(save: SaveData): SaveData {
  return { ...save, bestPours: [...save.bestPours] };
}

/**
 * Pour puzzle: tap a glass to pick it up, then tap another to pour until the source runs dry or
 * the destination fills. Any glass holding exactly the target clears the level; there is no loss.
 */
export class PlayScene extends Phaser.Scene {
  private save: SaveData = emptySave();
  private language: Language = "en";
  private strings!: Strings;
  private phase: Phase = "menu";
  private levelIndex = 0;
  private amounts: number[] = [];
  private pours = 0;
  private selected = -1;
  private glassView!: GlassView;
  private hud!: HudView;
  private panel!: PanelView;

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    this.save = copySave(data.save);
    this.language = data.language;
    this.strings = stringsFor(data.language);
    this.levelIndex = this.startIndex();
    this.amounts = startAmounts(this.level);
    this.pours = 0;
    this.selected = -1;
    this.phase = "menu";
  }

  create(): void {
    this.glassView = new GlassView(this, (amount, cap) => this.strings.amount(amount, cap));
    this.hud = new HudView(this, this.strings);
    this.panel = new PanelView(this, this.strings);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.relayout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.onPointerDown);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.relayout);
    });

    const start = e2eNumber("startLevel", 0);
    if (start >= 1 && start <= LEVELS.length) this.startLevel(start - 1);
    else this.showMenu();

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishHooks();
  }

  private get level() {
    return levelByNumber(this.levelIndex + 1);
  }

  private startIndex(): number {
    const start = e2eNumber("startLevel", 0);
    if (start >= 1 && start <= LEVELS.length) return start - 1;
    return firstUnclearedIndex(this.save);
  }

  private readonly relayout = (): void => {
    const { width, height } = this.scale;
    const geometry = geometryFor(width, height, this.phase === "playing" && this.levelIndex === 0);
    this.glassView.layout(this.level, geometry);
    this.hud.layout(geometry);
    this.panel.layout(geometry);
    this.sync();
  };

  private sync(): void {
    const playing = this.phase === "playing";
    this.glassView.render(this.amounts, this.selected);
    this.glassView.setVisible(playing || this.phase === "cleared");
    this.hud.setVisible(playing);
    if (playing) {
      this.hud.update(
        this.level,
        this.pours,
        bestPoursFor(this.save, this.level.id),
        this.levelIndex === 0,
      );
    }
  }

  private resetRound(): void {
    this.amounts = startAmounts(this.level);
    this.pours = 0;
    this.selected = -1;
  }

  private showMenu(): void {
    this.phase = "menu";
    this.levelIndex = firstUnclearedIndex(this.save);
    this.resetRound();
    this.panel.showMenu(levelsClearedIn(this.save));
    this.relayout();
  }

  private startLevel(index: number): void {
    this.levelIndex = Math.min(Math.max(index, 0), LEVELS.length - 1);
    this.resetRound();
    this.phase = "playing";
    this.panel.hide();
    this.relayout();
  }

  private restart(): void {
    if (this.phase !== "playing") return;
    this.resetRound();
    this.sync();
  }

  private readonly onPointerDown = (pointer: Phaser.Input.Pointer): void => {
    if (kit.pause.paused) return;
    if (this.panel.visible) {
      if (this.panel.hitButton(pointer.x, pointer.y)) {
        this.onPanelButton();
        return;
      }
      if (this.phase === "menu") {
        const index = this.glassView.indexAt(pointer.x, pointer.y);
        if (index >= 0) {
          this.startLevel(this.levelIndex);
          this.handleGlass(index);
        }
      }
      return;
    }
    if (this.phase !== "playing") return;
    if (this.hud.restartHit(pointer.x, pointer.y)) {
      this.restart();
      return;
    }
    const index = this.glassView.indexAt(pointer.x, pointer.y);
    if (index >= 0) this.handleGlass(index);
  };

  private handleGlass(index: number): void {
    if (this.phase !== "playing") return;

    if (this.selected === -1) {
      if ((this.amounts[index] ?? 0) > 0) {
        this.selected = index;
        this.sync();
      }
      return;
    }
    if (this.selected === index) {
      this.selected = -1;
      this.sync();
      return;
    }

    const source = this.selected;
    this.selected = -1;
    const result = pourInto(this.amounts, this.level.caps, source, index);
    if (!result.moved) {
      this.glassView.shake(index);
      this.sync();
      return;
    }
    this.amounts = result.amounts;
    this.pours += 1;
    this.sync();
    if (holdsTarget(this.amounts, this.level.target)) this.clearLevel();
  }

  private clearLevel(): void {
    this.phase = "cleared";
    const reached = this.amounts.findIndex((amount) => amount === this.level.target);
    const result = recordClear(this.save, this.levelIndex, this.pours);
    if (result.improved) {
      this.save = result.save;
      kit.save.save(this.save).catch((error: unknown) => {
        kit.health.logError();
        console.error(error);
      });
    }
    const best = bestPoursFor(this.save, this.level.id);
    this.panel.showCleared(this.pours, best);
    this.relayout();
    if (reached >= 0) this.glassView.flash(reached);
  }

  private advance(): void {
    if (this.levelIndex + 1 < LEVELS.length) this.startLevel(this.levelIndex + 1);
    else this.win();
  }

  private win(): void {
    this.phase = "won";
    this.levelIndex = 0;
    this.resetRound();
    this.panel.showWon(levelsClearedIn(this.save));
    this.relayout();
  }

  private onPanelButton(): void {
    if (this.phase === "menu") this.startLevel(firstUnclearedIndex(this.save));
    else if (this.phase === "cleared") this.advance();
    else if (this.phase === "won") this.startLevel(0);
  }

  private publishHooks(): void {
    publishGameHooks({
      game: this.game,
      sound: this.sound,
      language: this.language,
      phase: () => this.phase,
      level: () => this.level.id,
      pours: () => this.pours,
      target: () => this.level.target,
      amounts: () => this.amounts,
      caps: () => this.level.caps,
      selected: () => this.selected,
      levelsCleared: () => levelsClearedIn(this.save),
      bestPours: (levelId) => bestPoursFor(this.save, levelId),
      bestScore: () => this.save.bestScore,
      glasses: () => this.level.caps.map((_, index) => this.glassView.boxOf(index)),
      restartPoint: () => this.hud.restartPoint(),
      panelButton: () => (this.panel.visible ? this.panel.buttonPoint() : null),
      resultText: () => this.panel.detailText(),
      texts: () => [...this.hud.visibleTexts(), ...this.panel.visibleTexts()],
      levelCount: () => LEVELS.length,
      solution: (level) => tapsFor(levelByNumber(level)),
      glassCenter: (index) => this.glassView.centerOf(index),
      readSave: () => copySave(this.save),
      writeSample: async () => {
        const next: SaveData = { levelsCleared: 1, bestScore: 1, bestPours: [1, 0, 0] };
        this.save = next;
        await kit.save.save(next);
        return copySave(next);
      },
    });
  }
}

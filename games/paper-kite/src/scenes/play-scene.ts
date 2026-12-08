import Phaser from "phaser";
import { e2eNumber, publishDebugState } from "@fanplay/playables-kit/test-hooks";
import { Background } from "../background.ts";
import { Chimes } from "../chimes.ts";
import { Hud } from "../hud.ts";
import { stringsFor } from "../i18n.ts";
import { Kite } from "../kite.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import { RULES } from "../theme.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

type Phase = "menu" | "playing" | "over";

/** Core loop: tap to make the kite swoop up, steer it through the gaps in the wind-chime cords. */
export class PlayScene extends Phaser.Scene {
  private phase: Phase = "menu";
  private score = 0;
  private save!: SaveData;
  private language!: Language;
  private hud!: Hud;
  private background!: Background;
  private kite!: Kite;
  private chimes!: Chimes;
  /** Vertical position as a fraction of the screen height: 0 is the top edge, 1 the bottom. */
  private kiteY: number = RULES.startY;
  /** Vertical velocity in screen heights per second: negative rises, positive falls. */
  private kiteVy = 0;
  /** Ignores taps right after a round ends, so a late tap does not instantly replay. */
  private acceptStartAt = 0;

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    this.save = { ...data.save };
    this.language = data.language;
    this.phase = "menu";
  }

  create(): void {
    this.background = new Background(this);
    this.hud = new Hud(this, stringsFor(this.language));
    this.kite = new Kite(this);
    this.chimes = new Chimes(this, e2eNumber("seed", 1));

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.time.now < this.acceptStartAt) return;
      if (this.phase === "playing") this.flap();
      else this.startRound();
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });
    this.layout();
    this.hud.show("menu", { score: 0, best: this.save.bestScore });

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishDebugState();
  }

  override update(_time: number, delta: number): void {
    if (this.phase !== "playing") return;
    const dt = Math.min(delta, 100) / 1000;
    this.kiteVy = Phaser.Math.Clamp(
      this.kiteVy + RULES.gravity * dt,
      -RULES.maxRise,
      RULES.maxFall,
    );
    this.kiteY += this.kiteVy * dt;

    this.chimes.update(dt, RULES.scrollSpeed);
    this.countPassedGaps();
    this.drawChimes();

    if (this.hitsEdge()) {
      this.endRound();
      return;
    }
    this.placeKite();
  }

  /** CSS-pixel gap height, overridable per test via `e2eNumber("gapSize", …)`. */
  private gapSizeCss(): number {
    return Math.max(40, e2eNumber("gapSize", RULES.gapSizeCss));
  }

  /** Cord thickness in CSS pixels, so pair geometry is testable in the same units. */
  private cordSizeCss(): number {
    const cssPerPhysical = this.scale.width / window.innerWidth;
    return Math.max(3, this.scale.width * RULES.cordThickness) / cssPerPhysical;
  }

  /** Kite half width in screen-width fractions. */
  private kiteHalfWidthFraction(): number {
    const { width } = this.scale;
    return this.kite.halfWidth / width;
  }

  /** Cord center fraction at which a gap scores: its trailing edge clears the kite's left edge. */
  private scoreLineX(): number {
    const cordHalf = this.cordSizeCss() / 2 / window.innerWidth;
    return RULES.x - this.kiteHalfWidthFraction() - cordHalf;
  }

  /**
   * A gap scores only once the whole kite has passed the cord: the cord's trailing (left) edge
   * must clear the kite's leading (left) edge. Scoring earlier would credit a gap the kite is
   * still overlapping.
   */
  private countPassedGaps(): void {
    const line = this.scoreLineX();
    for (const pair of this.chimes.pairs) {
      if (!pair.scored && pair.x <= line) {
        pair.scored = true;
        this.score += 1;
        this.hud.setScore(this.score);
        this.sound.play("chime");
      }
    }
  }

  private drawChimes(): void {
    const { width, height } = this.scale;
    // Gap size is given in CSS pixels; convert to a fraction of the (physical) screen height.
    const gapFraction = this.gapSizeCss() / window.innerHeight;
    this.chimes.draw(width, height, gapFraction);
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    this.background.layout(width, height);
    this.hud.layout(width, height);
    this.kite.setSize(unit * RULES.kiteWidth, unit * RULES.kiteHeight);
    this.drawChimes();
    this.placeKite();
  };

  /**
   * True when any drawn part of the kite — diamond or tail — touches the top or bottom edge.
   * Collision uses the kite's own extents, not just its centre.
   */
  private hitsEdge(): boolean {
    const { height } = this.scale;
    const centerY = this.kiteY * height;
    return centerY - this.kite.topExtent <= 0 || centerY + this.kite.bottomExtent >= height;
  }

  private placeKite(): void {
    const { width, height } = this.scale;
    this.kite.setX(width * RULES.x);
    this.kite.setY(Phaser.Math.Clamp(this.kiteY, 0, 1) * height);
  }

  private startRound(): void {
    this.phase = "playing";
    this.score = 0;
    this.kiteY = RULES.startY;
    this.kiteVy = 0;
    this.acceptStartAt = 0;
    this.chimes.reset();
    this.hud.show("playing", { score: 0, best: this.save.bestScore });
    this.drawChimes();
    this.placeKite();
  }

  private flap(): void {
    this.kiteVy = -RULES.flap;
    this.sound.play("flap");
  }

  private endRound(): void {
    this.phase = "over";
    this.kiteY = Phaser.Math.Clamp(this.kiteY, 0, 1);
    this.kiteVy = 0;
    this.acceptStartAt = this.time.now + 400;
    this.placeKite();
    this.hud.show("over", { score: this.score, best: this.save.bestScore });
  }

  private publishDebugState(): void {
    const phaser = this.game;
    const sound = this.sound;
    const gameState = () => {
      const next = this.chimes.nextPair();
      const { height } = this.scale;
      return {
        phase: this.phase,
        score: this.score,
        bestScore: this.save.bestScore,
        kiteY: this.kiteY,
        kiteVy: this.kiteVy,
        nextGapX: next?.x ?? -1,
        nextGapY: next?.gapY ?? -1,
        gapSize: this.gapSizeCss(),
        /** Cord centre fraction at which a gap scores (trailing edge clears the kite's left edge). */
        scoreLineX: this.scoreLineX(),
        /** Cord width in CSS pixels. */
        cordSize: this.cordSizeCss(),
        /** Drawn kite extents as fractions of the screen height, measured from the centre. */
        kiteTopFraction: this.kite.topExtent / height,
        kiteBottomFraction: this.kite.bottomExtent / height,
        /** Gap height as a fraction of the screen height. */
        gapFraction: this.gapSizeCss() / window.innerHeight,
        /** Kite centre and half width as fractions of the screen width. */
        kiteXFraction: RULES.x,
        kiteHalfWidthFraction: this.kiteHalfWidthFraction(),
        /** Cord half width as a fraction of the screen width. */
        cordHalfFraction: this.cordSizeCss() / 2 / window.innerWidth,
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
          read: () => ({ ...this.save }),
          writeSample: async () => {
            const next: SaveData = { bestScore: this.save.bestScore + 1 };
            this.save = next;
            await kit.save.save(next);
            return { ...next };
          },
        },
      },
    );
  }
}

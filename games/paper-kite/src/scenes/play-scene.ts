import Phaser from "phaser";
import { e2eNumber, publishDebugState } from "@fanplay/playables-kit/test-hooks";
import { Background } from "../background.ts";
import { Chimes } from "../chimes.ts";
import { kiteHitsCord, cordGeometry, type CordGeometry } from "../collide.ts";
import { Hud } from "../hud.ts";
import { stringsFor } from "../i18n.ts";
import { Kite } from "../kite.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import { persistRound, recordRound } from "../progress.ts";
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
  /** Why the last round ended: a cord, the top edge or the bottom edge. */
  private endedBy: "cord" | "top" | "bottom" | null = null;
  /** Score of the round that just ended, or 0 before any round has finished. */
  private lastScore = 0;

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

    this.chimes.update(dt, this.scrollSpeed());
    this.countPassedGaps();
    this.drawChimes();

    if (this.hitsEdge() !== null || this.hitsCord()) {
      this.endRound();
      return;
    }
    this.placeKite();
  }

  /**
   * Screen widths per second the cords drift right-to-left. The base speed is given in CSS pixels
   * per second (tests override it) and the score ramp multiplies it, so every aspect plays alike.
   */
  private scrollSpeed(): number {
    const base = Math.max(10, e2eNumber("startSpeed", RULES.startSpeedCss)) / window.innerWidth;
    const growth = Math.min(1 + this.score * RULES.speedPerPoint, RULES.speedCap);
    return base * growth;
  }

  /** True when the kite's drawn outline touches either cord of any pair in its column. */
  private hitsCord(): boolean {
    const { width, height } = this.scale;
    const profile = {
      cx: width * RULES.x,
      cy: this.kiteY * height,
      halfWidth: this.kite.halfWidth,
      halfHeight: this.kite.topExtent,
      bottomExtent: this.kite.bottomExtent,
    };
    return this.chimes.pairs.some((pair) => kiteHitsCord(profile, this.cords(pair.x, pair.gapY)));
  }

  /**
   * Gap height in CSS pixels. The default is the kite's drawn height (whole shape, tail included)
   * plus a margin, so it is winnable at every aspect ratio; tests override it with the BRIEF's
   * `e2eNumber("gapSize", …)` hook, given in CSS pixels like the rest of the UI.
   */
  private gapSizeCss(): number {
    const { height } = this.scale;
    const shape = (this.kite.topExtent + this.kite.bottomExtent) / height;
    const defaultCss =
      (Math.max(RULES.gapMinFraction, shape) + RULES.gapMargin) * window.innerHeight;
    return Math.max(40, e2eNumber("gapSize", defaultCss));
  }

  /** Gap size as a fraction of the screen height, clamped so it always fits on screen. */
  private gapFraction(): number {
    return Math.min(0.9, this.gapSizeCss() / window.innerHeight);
  }

  /** Physical pixels per CSS pixel, since Phaser draws at the device's physical resolution. */
  private cssPerPhysical(): number {
    return this.scale.width / window.innerWidth;
  }

  /** Cord thickness in pixels, scaled to the smaller screen side like the kite. */
  private cordSize(): number {
    const { width, height } = this.scale;
    return Math.max(3, Math.min(width, height) * RULES.cordThickness);
  }

  /** The pair's cording as drawn, at `x` and `gapY`, in the pixels `draw` uses. */
  private cords(x: number, gapY = 0.5): CordGeometry {
    const { width, height } = this.scale;
    return cordGeometry(x, gapY, width, height, this.gapFraction(), this.cordSize());
  }

  /** Cord centre fraction at which a gap scores: its trailing edge clears the kite's left edge. */
  private scoreLineX(): number {
    const cordHalf = this.cords(0).cordHalf / this.scale.width;
    return RULES.x - this.kite.halfWidth / this.scale.width - cordHalf;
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
    if (this.phase === "over") {
      this.chimes.clear();
      return;
    }
    const { width, height } = this.scale;
    // Gap size is given in CSS pixels; convert to a fraction of the (physical) screen height.
    const gapFraction = this.gapSizeCss() / window.innerHeight;
    this.chimes.draw(width, height, gapFraction, this.cordSize());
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
   * Which screen edge the kite's drawn shape touches — diamond or tail — or `null` while clear.
   * Collision uses the kite's own extents, not just its centre.
   */
  private hitsEdge(): "top" | "bottom" | null {
    const { height } = this.scale;
    const centerY = this.kiteY * height;
    if (centerY - this.kite.topExtent <= 0) return "top";
    if (centerY + this.kite.bottomExtent >= height) return "bottom";
    return null;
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
    this.endedBy = null;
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
    const edge = this.hitsEdge();
    this.endedBy = edge ?? "cord";
    this.phase = "over";
    this.kiteY = Phaser.Math.Clamp(this.kiteY, 0, 1);
    this.kiteVy = 0;
    this.acceptStartAt = this.time.now + 400;
    this.placeKite();
    // Wipe the frozen cording so the game-over text reads without a cord cutting through it.
    this.chimes.clear();
    // A new record raises the saved best; anything else leaves it untouched. Both persist.
    this.lastScore = this.score;
    const { save, newBest } = recordRound(this.save.bestScore, this.score);
    this.save = save;
    this.hud.show("over", { score: this.score, best: save.bestScore, newBest });
    persistRound(save, this.score);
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
        lastScore: this.lastScore,
        kiteY: this.kiteY,
        kiteVy: this.kiteVy,
        nextGapX: next?.x ?? -1,
        nextGapY: next?.gapY ?? -1,
        gapSize: this.gapSizeCss(),
        scoreLineX: this.scoreLineX(),
        cordSize: this.cordSize() / this.cssPerPhysical(),
        kiteTopFraction: this.kite.topExtent / height,
        kiteBottomFraction: this.kite.bottomExtent / height,
        gapFraction: this.gapSizeCss() / window.innerHeight,
        kiteXFraction: RULES.x,
        kiteHalfWidthFraction: this.kite.halfWidth / this.scale.width,
        cordHalfFraction: this.cords(0).cordHalf / this.scale.width,
        scrollSpeedCss: this.scrollSpeed() * window.innerWidth,
        gapFreeFraction: (this.cords(0).freeBottom - this.cords(0).freeTop) / height,
        endedBy: this.endedBy,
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

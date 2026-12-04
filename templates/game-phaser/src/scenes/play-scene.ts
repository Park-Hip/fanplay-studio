import Phaser from "phaser";
import { Background } from "../background.ts";
import { Hud } from "../hud.ts";
import { stringsFor } from "../i18n.ts";
import { kit, type Language, type SaveData } from "../kit.ts";
import { e2eConfig, publishDebugState } from "../test-hooks.ts";
import { RULES, THEME } from "../theme.ts";
import { pixelRatio } from "../viewport.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

type Phase = "menu" | "playing" | "over";

/** Core loop: tap the stars before they fade. One round, one score, best score saved. */
export class PlayScene extends Phaser.Scene {
  private phase: Phase = "menu";
  private score = 0;
  private timeLeftMs = 0;
  private save!: SaveData;
  private language!: Language;
  private hud!: Hud;
  private background!: Background;
  private targets!: Phaser.GameObjects.Group;
  private spawner?: Phaser.Time.TimerEvent;
  /** Ignores taps right after a round ends, so a late tap does not skip the results. */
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
    this.targets = this.add.group();

    this.input.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.phase !== "playing" && this.time.now >= this.acceptStartAt) this.startRound();
    });
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });
    this.layout();
    this.hud.show("menu", { score: 0, best: this.save.bestScore, newBest: false });

    // The menu is interactive from its first frame.
    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishDebugState();
  }

  override update(_time: number, delta: number): void {
    if (this.phase !== "playing") return;
    this.timeLeftMs = Math.max(0, this.timeLeftMs - delta);
    this.hud.setTimeLeft(Math.ceil(this.timeLeftMs / 1000));
    if (this.timeLeftMs === 0) this.endRound();
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    this.background.layout(width, height);
    this.hud.layout(width, height);
  };

  private startRound(): void {
    this.phase = "playing";
    this.score = 0;
    this.timeLeftMs = (e2eConfig?.roundSeconds ?? RULES.roundSeconds) * 1000;
    this.hud.show("playing", { score: 0, best: this.save.bestScore, newBest: false });
    this.hud.setTimeLeft(Math.ceil(this.timeLeftMs / 1000));
    this.spawnTarget();
    this.spawner = this.time.addEvent({
      delay: RULES.spawnEveryMs,
      loop: true,
      callback: () => {
        this.spawnTarget();
      },
    });
  }

  private spawnTarget(): void {
    const { width, height } = this.scale;
    const radius = Math.min(width, height) * RULES.targetRadiusRatio;
    const top = Math.min(width, height) * 0.18; // keep clear of the score and timer
    const x = Phaser.Math.Between(radius * 1.5, width - radius * 1.5);
    const y = Phaser.Math.Between(top + radius, height - radius * 1.5);
    const star = this.add.star(x, y, 5, radius * 0.45, radius, THEME.accent);
    star
      .setStrokeStyle(radius * 0.08, THEME.accentDeep)
      .setScale(0)
      .setAngle(Phaser.Math.Between(-20, 20));
    // A hit circle a little larger than the star, so fast taps near a point still count.
    star.setInteractive(
      new Phaser.Geom.Circle(radius, radius, radius * 1.2),
      (area: Phaser.Geom.Circle, px: number, py: number) => area.contains(px, py),
    );
    this.targets.add(star);

    this.tweens.add({ targets: star, scale: 1, duration: 160, ease: "Back.easeOut" });
    star.once(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.hit(star);
    });
    this.time.delayedCall(RULES.targetLifetimeMs, () => {
      this.dismiss(star, 0);
    });
  }

  private hit(star: Phaser.GameObjects.Star): void {
    if (this.phase !== "playing" || !star.input?.enabled) return;
    this.score += 1;
    this.hud.setScore(this.score);
    this.sound.play("pop");
    this.dismiss(star, 1.6);
  }

  private dismiss(star: Phaser.GameObjects.Star, scale: number): void {
    if (!star.active || !star.input?.enabled) return;
    star.disableInteractive();
    this.tweens.add({
      targets: star,
      scale,
      alpha: 0,
      duration: 180,
      onComplete: () => {
        star.destroy();
      },
    });
  }

  private endRound(): void {
    this.phase = "over";
    this.acceptStartAt = this.time.now + 700;
    this.spawner?.remove();
    this.targets.clear(true, true);
    const newBest = this.score > this.save.bestScore;
    this.save = {
      bestScore: Math.max(this.save.bestScore, this.score),
      roundsPlayed: this.save.roundsPlayed + 1,
    };
    this.hud.show("over", { score: this.score, best: this.save.bestScore, newBest });
    kit.save.save(this.save).catch(reportError);
    kit.sendScore(this.score).catch(reportError);
  }

  private publishDebugState(): void {
    const contract = {
      frame: () => this.game.loop.frame,
      paused: () => this.game.isPaused,
      muted: () => this.sound.mute,
    };
    const gameState = () => {
      const ratio = pixelRatio();
      return {
        phase: this.phase,
        score: this.score,
        bestScore: this.save.bestScore,
        timeLeftMs: this.timeLeftMs,
        // Live targets in CSS pixels, so tests can tap them.
        targets: this.targets
          .getChildren()
          .filter((child) => child instanceof Phaser.GameObjects.Star)
          .filter((star) => star.input?.enabled)
          .map((star) => ({ x: star.x / ratio, y: star.y / ratio })),
      };
    };
    publishDebugState(
      {
        get frame() {
          return contract.frame();
        },
        get paused() {
          return contract.paused();
        },
        get muted() {
          return contract.muted();
        },
        language: this.language,
        get game() {
          return gameState();
        },
      },
      this.game,
    );
  }
}

function reportError(error: unknown): void {
  kit.health.logError();
  console.error(error);
}

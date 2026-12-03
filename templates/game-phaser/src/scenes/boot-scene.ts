import Phaser from "phaser";
import { popSoundDataUri } from "../audio.ts";
import { kit } from "../kit.ts";
import { THEME } from "../theme.ts";
import type { PlayData } from "./play-scene.ts";

/**
 * Shows a language-neutral loading screen, then loads assets, the save and the language.
 * `firstFrameReady()` fires once that screen is on screen, as the Playables rules require.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super("boot");
  }

  preload(): void {
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    const barWidth = unit * 0.5;
    const barHeight = Math.max(4, unit * 0.012);
    const top = height * 0.5 + unit * 0.12;

    this.add.star(width / 2, height / 2 - unit * 0.04, 5, unit * 0.045, unit * 0.11, THEME.accent);
    this.add.rectangle(width / 2, top, barWidth, barHeight, THEME.backgroundGlow).setOrigin(0.5);
    const fill = this.add
      .rectangle((width - barWidth) / 2, top, 0, barHeight, THEME.accent)
      .setOrigin(0, 0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      fill.width = barWidth * progress;
    });

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.firstFrameReady();
    });

    this.load.audio("pop", popSoundDataUri());
  }

  create(): void {
    Promise.all([kit.save.load(), kit.language()]).then(
      ([save, language]) => {
        this.scene.start("play", { save, language } satisfies PlayData);
      },
      (error: unknown) => {
        // Keep the game playable; saving stays disabled until a later load succeeds.
        kit.health.logError();
        console.error(error);
        this.scene.start("play", {
          save: { bestScore: 0, roundsPlayed: 0 },
          language: "en",
        } satisfies PlayData);
      },
    );
  }
}

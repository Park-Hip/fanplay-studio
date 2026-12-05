import Phaser from "phaser";
import { slideSoundDataUri } from "../audio.ts";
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

    const tileSize = unit * 0.07;
    for (let i = 0; i < 4; i += 1) {
      const color = [THEME.mainBlock, THEME.blockA, THEME.blockB, THEME.goal][i] ?? THEME.accent;
      this.add.rectangle(
        width / 2 + (i % 2 ? 1 : -1) * tileSize * 0.62,
        height / 2 - unit * 0.04 + (i < 2 ? -1 : 1) * tileSize * 0.62,
        tileSize,
        tileSize,
        color,
      );
    }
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

    this.load.audio("slide", slideSoundDataUri());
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

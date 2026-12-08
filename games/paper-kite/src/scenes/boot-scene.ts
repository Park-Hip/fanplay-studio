import Phaser from "phaser";
import { chimeSoundDataUri, flapSoundDataUri } from "../audio.ts";
import { emptySave, kit } from "../kit.ts";
import { THEME } from "../theme.ts";
import type { PlayData } from "./play-scene.ts";

/**
 * Shows a language-neutral loading screen, reports `firstFrameReady()` once that frame is on
 * screen, loads saved data and language from the Playables SDK, then hands off to `PlayScene`.
 */
export class BootScene extends Phaser.Scene {
  private firstFrameRendered!: Promise<void>;

  constructor() {
    super("boot");
  }

  preload(): void {
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    const barWidth = unit * 0.45;
    const barHeight = Math.max(4, unit * 0.012);

    this.add.rectangle(width / 2, height / 2, barWidth, barHeight, THEME.skyTop).setOrigin(0.5);
    const fill = this.add
      .rectangle((width - barWidth) / 2, height / 2, barWidth * 0.35, barHeight, THEME.accent)
      .setOrigin(0, 0.5);
    this.load.on(Phaser.Loader.Events.PROGRESS, (progress: number) => {
      fill.width = barWidth * Math.max(0.35, progress);
    });

    this.firstFrameRendered = new Promise<void>((resolve) => {
      this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
        kit.lifecycle.firstFrameReady();
        resolve();
      });
    });

    this.load.audio("flap", flapSoundDataUri());
    this.load.audio("chime", chimeSoundDataUri());
  }

  create(): void {
    Promise.all([kit.save.load(), kit.language(), this.firstFrameRendered]).then(
      ([save, language]) => {
        this.scene.start("play", { save, language } satisfies PlayData);
      },
      (error: unknown) => {
        kit.health.logError();
        console.error(error);
        void this.firstFrameRendered.then(() => {
          this.scene.start("play", { save: emptySave(), language: "en" } satisfies PlayData);
        });
      },
    );
  }
}

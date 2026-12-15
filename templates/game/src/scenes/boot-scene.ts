import Phaser from "phaser";
import { emptySave, kit } from "../kit.ts";
import { queueManifestVisualAssets, type VisualAssetRef } from "../visual-assets.ts";
import type { PlayData } from "./play-scene.ts";

const SHELL_BG_GLOW = 0x1d2357;
const SHELL_ACCENT = 0xffc83d;

/**
 * Shows a language-neutral loading screen, reports `firstFrameReady()` once that frame is on
 * screen, loads saved data and language from the Playables SDK, then hands off to `PlayScene`.
 */
export class BootScene extends Phaser.Scene {
  private firstFrameRendered!: Promise<void>;
  private visualRefs: VisualAssetRef[] = [];

  constructor() {
    super("boot");
  }

  preload(): void {
    this.visualRefs = queueManifestVisualAssets(this.load);
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    const barWidth = unit * 0.45;
    const barHeight = Math.max(4, unit * 0.012);

    this.add.rectangle(width / 2, height / 2, barWidth, barHeight, SHELL_BG_GLOW).setOrigin(0.5);
    const fill = this.add
      .rectangle((width - barWidth) / 2, height / 2, barWidth * 0.35, barHeight, SHELL_ACCENT)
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
  }

  create(): void {
    this.registry.set("visualAssets", this.visualRefs);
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

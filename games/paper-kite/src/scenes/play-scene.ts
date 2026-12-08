import Phaser from "phaser";
import { publishDebugState } from "@fanplay/playables-kit/test-hooks";
import { stringsFor } from "../i18n.ts";
import { kit, type Language, type SaveData } from "../kit.ts";

export interface PlayData {
  save: SaveData;
  language: Language;
}

const FONT_FAMILY = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif';

/**
 * Minimal placeholder scene with no sample gameplay. Satisfies the Playables lifecycle, viewport,
 * audio, localization, and generic save round-trip contracts out of the box; replace with the
 * game's loop from `BRIEF.md`.
 */
export class PlayScene extends Phaser.Scene {
  private save!: SaveData;
  private language!: Language;
  private titleText!: Phaser.GameObjects.Text;
  private statusText!: Phaser.GameObjects.Text;

  constructor() {
    super("play");
  }

  init(data: PlayData): void {
    this.save = { ...data.save };
    this.language = data.language;
  }

  create(): void {
    const strings = stringsFor(this.language);
    this.titleText = this.add
      .text(0, 0, strings.title, {
        fontFamily: FONT_FAMILY,
        fontStyle: "700",
        color: "#f4f6ff",
        align: "center",
      })
      .setOrigin(0.5);
    this.statusText = this.add
      .text(0, 0, strings.ready, {
        fontFamily: FONT_FAMILY,
        color: "#a9b0d6",
        align: "center",
      })
      .setOrigin(0.5);

    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout);
    });
    this.layout();

    this.game.events.once(Phaser.Core.Events.POST_RENDER, () => {
      kit.lifecycle.gameReady();
    });
    this.publishHooks();
  }

  private readonly layout = (): void => {
    const { width, height } = this.scale;
    const unit = Math.min(width, height);
    const wrapWidth = width * 0.84;
    this.titleText
      .setPosition(width / 2, height * 0.45)
      .setFontSize(`${Math.round(unit * 0.08)}px`)
      .setWordWrapWidth(wrapWidth);
    this.statusText
      .setPosition(width / 2, height * 0.56)
      .setFontSize(`${Math.round(unit * 0.04)}px`)
      .setWordWrapWidth(wrapWidth);
  };

  private publishHooks(): void {
    const phaser = this.game;
    const sound = this.sound;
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
          return { phase: "ready" };
        },
      },
      {
        game: this.game,
        save: {
          read: () => ({ ...this.save }),
          writeSample: async () => {
            const next: SaveData = { sessions: this.save.sessions + 1 };
            this.save = next;
            await kit.save.save(next);
            return { ...next };
          },
        },
      },
    );
  }
}

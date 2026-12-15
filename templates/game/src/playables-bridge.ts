import Phaser from "phaser";
import type { kit as gameKit } from "./kit.ts";

export function bridgePlayables(game: Phaser.Game, kit: typeof gameKit): void {
  game.events.once(Phaser.Core.Events.PRE_STEP, () => {
    game.events.removeAllListeners(Phaser.Core.Events.HIDDEN);
    game.events.removeAllListeners(Phaser.Core.Events.VISIBLE);
  });
  game.sound.pauseOnBlur = false;

  kit.pause.onPause(() => {
    game.sound.pauseAll();
    game.pause();

    game.loop.sleep();
  });

  kit.pause.onResume(() => {
    game.loop.wake(true);
    game.resume();
    game.sound.resumeAll();
  });

  kit.audio.subscribe((enabled) => {
    game.sound.mute = !enabled;
  });
}

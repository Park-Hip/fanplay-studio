import Phaser from "phaser";
import type { kit as gameKit } from "./kit.ts";

/**
 * Hands control of pausing and audio to YouTube, as the Playables rules require.
 * Call once, on the game's READY event. Games must not change this file.
 */
export function bridgePlayables(game: Phaser.Game, kit: typeof gameKit): void {
  // Phaser pauses itself on the Page Visibility API, which Playables forbids: only
  // ytgame.system.onPause / onResume may pause the game. Phaser attaches those handlers right
  // after READY, so detach them before the first frame runs.
  game.events.once(Phaser.Core.Events.PRE_STEP, () => {
    game.events.removeAllListeners(Phaser.Core.Events.HIDDEN);
    game.events.removeAllListeners(Phaser.Core.Events.VISIBLE);
  });
  game.sound.pauseOnBlur = false;

  kit.pause.onPause(() => {
    game.sound.pauseAll();
    game.pause();
    // Stop requesting animation frames entirely: "MUST pause all execution".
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

import Phaser from "phaser";
import { kit } from "./kit.ts";
import { bridgePlayables } from "./playables-bridge.ts";
import { BootScene } from "./scenes/boot-scene.ts";
import { PlayScene } from "./scenes/play-scene.ts";
import { fitToViewport, physicalViewport, pixelRatio } from "./viewport.ts";

const SHELL_BACKGROUND = 0x0f1226;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: SHELL_BACKGROUND,
  scale: { mode: Phaser.Scale.NONE, ...physicalViewport(), zoom: 1 / pixelRatio() },
  render: { antialias: true },
  scene: [BootScene, PlayScene],
});

game.events.once(Phaser.Core.Events.READY, () => {
  bridgePlayables(game, kit);
  fitToViewport(game);
});

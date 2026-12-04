import Phaser from "phaser";
import { kit } from "./kit.ts";
import { bridgePlayables } from "./playables-bridge.ts";
import { BootScene } from "./scenes/boot-scene.ts";
import { PlayScene } from "./scenes/play-scene.ts";
import { THEME } from "./theme.ts";
import { fitToViewport, physicalViewport, pixelRatio } from "./viewport.ts";

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: "game",
  backgroundColor: THEME.background,
  scale: { mode: Phaser.Scale.NONE, ...physicalViewport(), zoom: 1 / pixelRatio() },
  render: { antialias: true },
  scene: [BootScene, PlayScene],
});

game.events.once(Phaser.Core.Events.READY, () => {
  bridgePlayables(game, kit);
  fitToViewport(game);
});

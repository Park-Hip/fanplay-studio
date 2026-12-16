import Phaser from "phaser";
import { GAME_FONT_FAMILY } from "./grid-view.ts";

export class ButtonView {
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.Text;
  private readonly zone: Phaser.GameObjects.Zone;
  private center = { x: 0, y: 0 };
  private interactive = false;

  constructor(
    scene: Phaser.Scene,
    label: string,
    background: number,
    foreground: string,
    onTap: () => void,
  ) {
    this.box = scene.add.rectangle(0, 0, 10, 10, background).setOrigin(0.5).setDepth(20);
    this.text = scene.add
      .text(0, 0, label, {
        fontFamily: GAME_FONT_FAMILY,
        fontStyle: "700",
        color: foreground,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(21);
    this.zone = scene.add.zone(0, 0, 10, 10).setOrigin(0.5).setDepth(22);
    this.zone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, onTap);
  }

  layout(cx: number, cy: number, width: number, height: number, fontSize: number): void {
    this.center = { x: cx, y: cy };
    this.box.setPosition(cx, cy).setSize(width, height);
    this.box.setStrokeStyle(Math.max(1, height * 0.03), 0xf4f6ff, 0.35);
    this.text
      .setPosition(cx, cy)
      .setFontSize(`${String(Math.round(fontSize))}px`)
      .setWordWrapWidth(width * 0.92);
    this.zone.setPosition(cx, cy).setSize(width, height);
  }

  setVisible(visible: boolean): void {
    this.box.setVisible(visible);
    this.text.setVisible(visible);
    if (visible) {
      if (!this.interactive) {
        this.zone.setInteractive({ useHandCursor: true });
        this.interactive = true;
      }
    } else if (this.interactive) {
      this.zone.disableInteractive();
      this.interactive = false;
    }
  }

  get centerPoint(): { x: number; y: number } {
    return { ...this.center };
  }
}

export interface BottomButtonLabels {
  readonly next: string;
  readonly replay: string;
}

export class BottomButtons {
  readonly next: ButtonView;
  readonly replay: ButtonView;

  constructor(
    scene: Phaser.Scene,
    labels: BottomButtonLabels,
    onNext: () => void,
    onReplay: () => void,
  ) {
    this.next = new ButtonView(scene, labels.next, 0xffc83d, "#17352a", onNext);
    this.replay = new ButtonView(scene, labels.replay, 0x27513f, "#f4f6ff", onReplay);
  }

  layout(width: number, height: number, unit: number, showNext: boolean): void {
    const buttonHeight = Math.max(unit * 0.1, height * 0.065);
    const buttonY = height * 0.9;
    const nextWidth = Math.min(width * 0.5, unit * 0.66);
    const replayWidth = nextWidth * 0.58;
    const fontSize = buttonHeight * 0.38;
    this.next.setVisible(showNext);
    this.replay.setVisible(true);
    if (showNext) {
      const gap = unit * 0.03;
      const total = replayWidth + gap + nextWidth;
      const left = width / 2 - total / 2;
      this.replay.layout(left + replayWidth / 2, buttonY, replayWidth, buttonHeight, fontSize);
      this.next.layout(
        left + replayWidth + gap + nextWidth / 2,
        buttonY,
        nextWidth,
        buttonHeight,
        fontSize,
      );
    } else {
      this.replay.layout(width / 2, buttonY, replayWidth, buttonHeight, fontSize);
      this.next.layout(width / 2, buttonY, nextWidth, buttonHeight, fontSize);
    }
  }
}

import type Phaser from "phaser";
import type { Strings } from "./i18n.ts";
import type { Geometry } from "./layout.ts";
import { fontPx, THEME } from "./theme.ts";

type PanelMode = "menu" | "cleared" | "won";

/** The menu, level-clear panel and overall-win panel, all drawn over a dimming scrim. */
export class PanelView {
  private readonly strings: Strings;
  private readonly scrim: Phaser.GameObjects.Rectangle;
  private readonly plate: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.Text;
  private readonly detail: Phaser.GameObjects.Text;
  private readonly buttonPlate: Phaser.GameObjects.Rectangle;
  private readonly buttonLabel: Phaser.GameObjects.Text;
  private geometry: Geometry | null = null;
  private mode: PanelMode | null = null;

  constructor(scene: Phaser.Scene, strings: Strings) {
    this.strings = strings;
    this.scrim = scene.add.rectangle(0, 0, 10, 10, THEME.scrim, 0.6).setOrigin(0.5).setDepth(18);
    this.plate = scene.add
      .rectangle(0, 0, 10, 10, 0x223055)
      .setOrigin(0.5)
      .setDepth(20)
      .setStrokeStyle(2, THEME.glassLine);
    this.title = scene.add
      .text(0, 0, "", {
        fontFamily: THEME.fontFamily,
        fontStyle: "800",
        color: THEME.text,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(21);
    this.detail = scene.add
      .text(0, 0, "", {
        fontFamily: THEME.fontFamily,
        fontStyle: "700",
        color: THEME.textMuted,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(21);
    this.buttonPlate = scene.add.rectangle(0, 0, 10, 10, THEME.button).setOrigin(0.5).setDepth(22);
    this.buttonLabel = scene.add
      .text(0, 0, "", {
        fontFamily: THEME.fontFamily,
        fontStyle: "800",
        color: THEME.onButton,
        align: "center",
      })
      .setOrigin(0.5)
      .setDepth(23);
    this.hide();
  }

  showMenu(cleared: number): void {
    this.show("menu", this.strings.title, this.strings.progress(cleared), this.strings.play);
  }

  showCleared(pours: number, best: number): void {
    const record = best > 0 ? this.strings.best(best) : this.strings.bestNone;
    this.show(
      "cleared",
      this.strings.cleared,
      `${this.strings.clearedPours(pours)}\n${record}`,
      this.strings.next,
    );
  }

  showWon(cleared: number): void {
    this.show("won", this.strings.won, this.strings.progress(cleared), this.strings.playAgain);
  }

  private show(mode: PanelMode, title: string, detail: string, button: string): void {
    this.mode = mode;
    this.title.setText(title);
    this.detail.setText(detail);
    this.buttonLabel.setText(button);
    this.scrim.setVisible(true);
    this.plate.setVisible(true);
    this.title.setVisible(true);
    this.detail.setVisible(detail !== "");
    this.buttonPlate.setVisible(true);
    this.buttonLabel.setVisible(true);
    if (this.geometry) this.layout(this.geometry);
  }

  hide(): void {
    this.mode = null;
    this.scrim.setVisible(false);
    this.plate.setVisible(false);
    this.title.setVisible(false);
    this.detail.setVisible(false);
    this.buttonPlate.setVisible(false);
    this.buttonLabel.setVisible(false);
  }

  get visible(): boolean {
    return this.mode !== null;
  }

  layout(geometry: Geometry): void {
    this.geometry = geometry;
    const { width, height, panelWidth } = geometry;
    const panelW = panelWidth;
    const pad = Math.min(panelW, height) * 0.06;
    this.title.setFontSize(fontPx(width, height, 0.07, 34)).setWordWrapWidth(panelW * 0.88);
    this.detail.setFontSize(fontPx(width, height, 0.042, 24)).setWordWrapWidth(panelW * 0.86);
    this.buttonLabel.setFontSize(fontPx(width, height, 0.044, 24));
    this.scrim.setPosition(width / 2, height / 2).setSize(width, height);

    const buttonH = Math.max(geometry.minTouch, height * 0.075);
    const gap = Math.min(panelW, height) * 0.025;
    const titleH = this.title.height;
    const detailH = this.detail.visible ? this.detail.height : 0;
    const panelH = Math.min(pad * 2 + titleH + gap + detailH + gap + buttonH, height * 0.8);
    const top = height / 2 - panelH / 2;
    const centerX = width / 2;

    this.plate.setPosition(centerX, height / 2).setSize(panelW, panelH);
    this.title.setPosition(centerX, top + pad + titleH / 2);
    this.detail.setPosition(centerX, top + pad + titleH + gap + detailH / 2);
    this.buttonPlate
      .setPosition(centerX, top + panelH - pad - buttonH / 2)
      .setSize(panelW * 0.7, buttonH);
    this.buttonLabel.setPosition(this.buttonPlate.x, this.buttonPlate.y);
  }

  hitButton(x: number, y: number): boolean {
    if (this.mode === null) return false;
    return (
      Math.abs(x - this.buttonPlate.x) <= this.buttonPlate.width / 2 &&
      Math.abs(y - this.buttonPlate.y) <= this.buttonPlate.height / 2
    );
  }

  buttonPoint(): { x: number; y: number } {
    return { x: this.buttonPlate.x, y: this.buttonPlate.y };
  }

  detailText(): string {
    return this.detail.visible ? this.detail.text : "";
  }

  visibleTexts(): string[] {
    if (this.mode === null) return [];
    return [this.title.text, this.detail.text, this.buttonLabel.text].filter((text) => text !== "");
  }
}

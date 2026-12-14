import { pixelRatio } from "./viewport.ts";

export type Form = "portrait" | "landscape" | "square";

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Everything a view needs, derived from the current CSS viewport and orientation. */
export interface Geometry {
  readonly form: Form;
  readonly width: number;
  readonly height: number;
  readonly hudHeight: number;
  readonly hintHeight: number;
  readonly area: Rect;
  readonly glassWidth: number;
  readonly glassBottom: number;
  readonly maxGlassHeight: number;
  readonly labelSize: number;
  readonly pointerTop: number;
  readonly pointerBottom: number;
  readonly restart: Rect;
  readonly panelWidth: number;
  readonly minTouch: number;
}

export function formOf(width: number, height: number): Form {
  if (Math.abs(width - height) <= Math.max(width, height) * 0.08) return "square";
  return width > height ? "landscape" : "portrait";
}

export function geometryFor(width: number, height: number, hasHint: boolean): Geometry {
  const ratio = pixelRatio();
  const unitCss = Math.min(width, height) / ratio;
  const form = formOf(width, height);
  const hudRatio = form === "portrait" ? 0.18 : form === "landscape" ? 0.14 : 0.16;
  const hudHeight = height * hudRatio;
  const hintHeight = unitCss * ratio * (hasHint ? 0.06 : 0.02);

  const areaWidth = width * (form === "portrait" ? 0.9 : form === "landscape" ? 0.6 : 0.8);
  const areaHeight = height * (form === "portrait" ? 0.5 : form === "landscape" ? 0.6 : 0.55);
  const area: Rect = {
    x: (width - areaWidth) / 2,
    y: hudHeight + hintHeight,
    width: areaWidth,
    height: areaHeight,
  };

  const labelSize = Math.min(Math.max(unitCss * 0.04, 13), 26) * ratio;
  const glassBottom = area.y + area.height - labelSize * 2;
  const maxGlassHeight = Math.max(glassBottom - area.y - unitCss * ratio * 0.02, 1);
  const glassWidth = width * (form === "portrait" ? 0.24 : form === "landscape" ? 0.12 : 0.2);

  const minTouch = 48 * ratio;
  const buttonHeight = Math.max(minTouch, height * (form === "landscape" ? 0.085 : 0.078));
  const buttonWidth =
    form === "landscape"
      ? Math.max(minTouch * 3, width * 0.24)
      : Math.min(width * 0.6, width - minTouch * 2);
  const restart: Rect = {
    x: form === "landscape" ? width - width * 0.04 - buttonWidth / 2 : width / 2,
    y: height - height * 0.05 - buttonHeight / 2,
    width: buttonWidth,
    height: buttonHeight,
  };

  const pointerTop = area.y;
  const pointerBottom =
    form === "landscape"
      ? height - height * 0.04
      : restart.y - restart.height / 2 - unitCss * ratio * 0.015;

  return {
    form,
    width,
    height,
    hudHeight,
    hintHeight,
    area,
    glassWidth,
    glassBottom,
    maxGlassHeight,
    labelSize,
    pointerTop,
    pointerBottom: Math.max(pointerBottom, pointerTop + minTouch),
    restart,
    panelWidth: width * (form === "portrait" ? 0.85 : form === "landscape" ? 0.45 : 0.7),
    minTouch,
  };
}

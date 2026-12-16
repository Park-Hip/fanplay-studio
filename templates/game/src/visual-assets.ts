import type Phaser from "phaser";

export interface VisualAssetRef {
  readonly id: string;
  readonly path: string;
  readonly width: number;
  readonly height: number;
}

const manifestModules = import.meta.glob<unknown>("../public/generated/manifest.json", {
  eager: true,
  import: "default",
});

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;
}

function positiveInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value > 0;
}

export function manifestVisualAssets(): VisualAssetRef[] {
  const modules: unknown[] = Object.values(manifestModules);
  const first = modules.find((candidate) => candidate !== undefined);
  const manifest = asRecord(first) ?? asRecord(asRecord(first)?.default);
  if (!manifest) return [];
  const assets = Array.isArray(manifest.assets) ? manifest.assets : [];
  const seen = new Set<string>();
  const refs: VisualAssetRef[] = [];
  for (const entry of assets) {
    const asset = asRecord(entry);
    const id = asset?.id;
    const assetPath = asset?.path;
    const width = asset?.width;
    const height = asset?.height;
    if (typeof id !== "string" || id.length === 0 || seen.has(id)) continue;
    if (typeof assetPath !== "string" || assetPath !== `public/generated/${id}.png`) continue;
    if (!positiveInteger(width) || !positiveInteger(height)) continue;
    seen.add(id);
    refs.push({ id, path: assetPath, width, height });
  }
  return refs;
}

export function queueManifestVisualAssets(load: Phaser.Loader.LoaderPlugin): VisualAssetRef[] {
  const refs = manifestVisualAssets();
  for (const ref of refs) {
    load.image(ref.id, ref.path.slice("public/".length));
  }
  return refs;
}

export function visualRefsFromRegistry(raw: unknown): VisualAssetRef[] {
  if (!Array.isArray(raw)) return [];
  const refs: VisualAssetRef[] = [];
  for (const entry of raw) {
    const candidate = asRecord(entry);
    const { id, path: assetPath, width, height } = candidate ?? {};
    if (typeof id !== "string" || typeof assetPath !== "string") continue;
    if (!positiveInteger(width) || !positiveInteger(height)) continue;
    refs.push({ id, path: assetPath, width, height });
  }
  return refs;
}

export interface PlacedVisualImage {
  readonly id: string;
  readonly image: Phaser.GameObjects.Image;
}

export interface VisualAssetState {
  readonly id: string;
  readonly loaded: boolean;
  readonly visible: boolean;
  readonly width: number;
  readonly height: number;
}

export function layoutVisualImages(
  images: readonly PlacedVisualImage[],
  width: number,
  unit: number,
): void {
  const count = images.length;
  if (count === 0) return;
  const margin = unit * 0.03;
  const gap = unit * 0.012;
  const slot = Math.min(unit * 0.2, (width * 0.34 - gap * (count - 1)) / count);
  const rightEdge = width - margin;
  images.forEach(({ image }, index) => {
    const imageWidth = image.width > 0 ? image.width : 1;
    const imageHeight = image.height > 0 ? image.height : 1;
    const scale = Math.min(slot / imageWidth, slot / imageHeight);
    const slotCenterX = rightEdge - slot / 2 - index * (slot + gap);
    image.setDisplaySize(imageWidth * scale, imageHeight * scale);
    image.setPosition(slotCenterX, margin + slot / 2);
  });
}

export function visualAssetStates(
  refs: readonly VisualAssetRef[],
  images: readonly PlacedVisualImage[],
  textureExists: (id: string) => boolean,
): VisualAssetState[] {
  return refs.map((ref) => {
    const image = images.find((entry) => entry.id === ref.id)?.image;
    const visible =
      image !== undefined &&
      image.visible &&
      image.alpha > 0 &&
      image.displayWidth > 0 &&
      image.displayHeight > 0;
    return {
      id: ref.id,
      loaded: textureExists(ref.id),
      visible,
      width: image?.displayWidth ?? 0,
      height: image?.displayHeight ?? 0,
    };
  });
}

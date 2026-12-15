import type Phaser from "phaser";

/**
 * Runtime view of the pipeline-owned visual manifest at `public/generated/manifest.json`.
 * The eager glob is optional at build time: a legacy game without a visual plan has no
 * manifest file, the glob is empty, and nothing is queued. When the manifest exists, each
 * asset id is the Phaser texture key and the runtime URL is the manifest path without the
 * leading `public/` segment, so it stays relative under any Pages subpath (`base: "./"`).
 * The sample image under `art/` is a design reference only and is never queued here.
 */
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

/** Manifest entries that resolve to a packaged PNG, in manifest order and deduplicated by id. */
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

/**
 * Queues every manifest PNG with the Phaser loader, using the manifest id as the texture
 * key. Returns the queued refs so scenes can lay the images out without re-reading the
 * manifest; a game with no manifest simply gets an empty list. Loading is still checked
 * before build by the pipeline asset-integration gate.
 */
export function queueManifestVisualAssets(load: Phaser.Loader.LoaderPlugin): VisualAssetRef[] {
  const refs = manifestVisualAssets();
  for (const ref of refs) {
    load.image(ref.id, ref.path.slice("public/".length));
  }
  return refs;
}

/** Validates the refs BootScene parked in the registry; malformed entries are dropped. */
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

/**
 * Places loaded manifest images in a top-right slot row, right-aligned with a margin.
 * Each image keeps its own aspect ratio (`contain` fit inside a square slot whose size
 * follows the smaller screen dimension), so no viewport stretches or crops the art.
 */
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

/** Live loaded+visible state of every queued ref, for the published debug hook. */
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

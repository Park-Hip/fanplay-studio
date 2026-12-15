import type { Page } from "@playwright/test";
import { expect, test } from "@fanplay/playables-e2e";

interface VisualAssetState {
  id: string;
  loaded: boolean;
  visible: boolean;
  width: number;
  height: number;
}

interface PlayState {
  level: number;
  step: number;
  status: string;
  visualAssets?: VisualAssetState[];
}

/** CSS-pixel center of a grid cell, from the game's layout lookup (never a rule check). */
async function cellPoint(page: Page, cell: number) {
  const point = await page.evaluate(
    (index) => window.__fanplayPlaythrough?.pointFor({ cell: index }),
    cell,
  );
  if (!point) throw new Error("The playthrough hook is not registered");
  return point;
}

// Every objective with "verify": "test" in design/spec.json needs at least one test whose title
// starts with its id in brackets. The pipeline counts an objective as verified only when those
// tests pass in all three viewports.
test("[AC1] tapping the glowing cell advances; tapping another cell does nothing", async ({
  game,
}) => {
  await game.open();
  const wrong = await cellPoint(game.page, 0);
  await game.tap(wrong.x, wrong.y);
  await game.advance(50);
  expect(await game.gameState<PlayState>()).toMatchObject({ level: 1, step: 0, status: "playing" });

  const right = await cellPoint(game.page, 1);
  await game.tap(right.x, right.y);
  await expect.poll(async () => (await game.gameState<PlayState>()).status).toBe("won");
  await game.evidence("ac1-level-won");
});

// A legacy game without a visual manifest publishes no assets and this loop is empty; a game
// with a manifest must show every queued PNG both in its published state and in an independent
// walk of the running Phaser scene (loaded texture keys plus visible image objects).
// The shared contract suite owns the manifest-driven expectation, so this loop alone never
// proves an asset exists: it only checks what the game chose to publish stays consistent.
test("manifest PNG assets are loaded and visible in the play scene", async ({ game }) => {
  await game.open();
  await game.advance(50);
  const state = await game.gameState<PlayState>();
  const probe = await game.sceneTextures();
  for (const asset of state.visualAssets ?? []) {
    expect(asset.loaded, `${asset.id} texture is loaded`).toBe(true);
    expect(asset.visible, `${asset.id} image is visible`).toBe(true);
    expect(asset.width).toBeGreaterThan(0);
    expect(asset.height).toBeGreaterThan(0);
    expect(probe.loadedTextureKeys, `${asset.id} is in the texture manager`).toContain(asset.id);
    expect(
      probe.visibleImages.some((image) => image.key === asset.id && image.width > 0),
      `${asset.id} is a visible scene image`,
    ).toBe(true);
  }
  await game.evidence("visual-assets");
});

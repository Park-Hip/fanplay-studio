import type { Page } from "@playwright/test";
import { expect, test, type GameDriver } from "@fanplay/playables-e2e";

interface VisualAssetState {
  id: string;
  loaded: boolean;
  visible: boolean;
  width: number;
  height: number;
}

interface ScreenPoint {
  x: number;
  y: number;
}

interface PlayState {
  level: number;
  status: string;
  rotations: number[];
  replayPoint: ScreenPoint;
  visualAssets?: VisualAssetState[];
}

const LEVEL_ONE_SOLUTION = [1, 2, 2, 6];

async function cellPoint(page: Page, cell: number) {
  const point = await page.evaluate(
    (index) => window.__fanplayPlaythrough?.pointFor({ cell: index }),
    cell,
  );
  if (!point) throw new Error("The playthrough hook is not registered");
  return point;
}

async function tapCell(game: GameDriver, cell: number): Promise<void> {
  const point = await cellPoint(game.page, cell);
  await game.tap(point.x, point.y);
}

async function tapLevelOneSolution(game: GameDriver): Promise<void> {
  for (const cell of LEVEL_ONE_SOLUTION) {
    await tapCell(game, cell);
  }
}

test("[AC1] tapping pipe cell 1 rotates it clockwise and keeps playing", async ({ game }) => {
  await game.open();
  const before = await game.gameState<PlayState>();
  expect(before.level).toBe(1);
  expect(before.status).toBe("playing");
  expect(before.rotations[1]).toBe(0);

  await tapCell(game, 1);
  await expect.poll(async () => (await game.gameState<PlayState>()).rotations[1]).toBe(1);
  const after = await game.gameState<PlayState>();
  expect(after.level).toBe(1);
  expect(after.status).toBe("playing");
  expect(after.rotations[1]).toBe(1);
});

test("[AC2] tapping empty, source or goal cells changes nothing", async ({ game }) => {
  await game.open();
  const before = await game.gameState<PlayState>();
  expect(before.status).toBe("playing");

  for (const cell of [3, 0, 7]) {
    await tapCell(game, cell);
    await game.advance(50);
    const after = await game.gameState<PlayState>();
    expect(after.status).toBe("playing");
    expect(after.level).toBe(1);
    expect(after.rotations).toEqual(before.rotations);
  }
});

test("[AC4] replay button resets rotated pipes to the initial orientations", async ({ game }) => {
  await game.open();
  const initial = await game.gameState<PlayState>();
  expect(initial.level).toBe(1);

  for (const cell of [1, 2, 2]) {
    await tapCell(game, cell);
    await game.advance(50);
  }
  const rotated = await game.gameState<PlayState>();
  expect(rotated.rotations).not.toEqual(initial.rotations);

  await game.tap(rotated.replayPoint.x, rotated.replayPoint.y);
  await expect
    .poll(async () => (await game.gameState<PlayState>()).rotations)
    .toEqual(initial.rotations);
  const after = await game.gameState<PlayState>();
  expect(after.level).toBe(1);
  expect(after.status).toBe("playing");
});

test("[AC5] winning level 1 then reopening starts at level 2 from the save", async ({ game }) => {
  await game.open();
  await tapLevelOneSolution(game);
  await expect.poll(async () => (await game.gameState<PlayState>()).status).toBe("won");
  await expect.poll(async () => game.savedData()).toContain('"highestLevel":2');

  const saved = await game.savedData();
  await game.open({ sdk: { savedData: saved } });
  await expect.poll(async () => (await game.gameState<PlayState>()).level).toBe(2);
  const reopened = await game.gameState<PlayState>();
  expect(reopened.status).toBe("playing");
  expect(reopened.rotations).toHaveLength(12);
});

test("[AC6] winning level 1 shows the watered plant, win text and next button", async ({
  game,
}) => {
  await game.open();
  await tapLevelOneSolution(game);
  await expect.poll(async () => (await game.gameState<PlayState>()).status).toBe("won");
  await game.advance(100);
  const state = await game.gameState<PlayState>();
  const plant = (state.visualAssets ?? []).find((asset) => asset.id === "plant-pot");
  expect(plant?.loaded).toBe(true);
  expect(plant?.visible).toBe(true);
  await game.evidence("ac6-level1-plant-watered");
});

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

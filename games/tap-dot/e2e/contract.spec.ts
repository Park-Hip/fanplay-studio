/**
 * CONTRACT FILE: the YouTube Playables integration every factory game must pass, whatever its
 * gameplay. Do not edit or weaken in a game; `pnpm factory verify` fails if it differs from the
 * template. Game-specific checks belong in gameplay.spec.ts.
 */
import { expect, test } from "./fixtures.ts";

const callTypes = async (calls: Promise<{ type: string }[]>) => (await calls).map((c) => c.type);

test("boots with the Playables lifecycle in order and fills the screen", async ({ game, page }) => {
  await game.open();
  const types = await callTypes(game.calls());
  expect(types.indexOf("firstFrameReady")).toBeGreaterThanOrEqual(0);
  expect(types.indexOf("firstFrameReady")).toBeLessThan(types.indexOf("gameReady"));
  expect(types.indexOf("loadData")).toBeLessThan(types.indexOf("gameReady"));
  expect(types.filter((t) => t === "gameReady")).toHaveLength(1);
  expect(types).not.toContain("logError");

  const viewport = page.viewportSize();
  const canvas = await page.locator("canvas").boundingBox();
  expect(canvas).toEqual({ x: 0, y: 0, width: viewport?.width, height: viewport?.height });
  await game.evidence("first-screen");
});

test("does not save before the player makes progress", async ({ game }) => {
  await game.open();
  expect(await callTypes(game.calls())).not.toContain("saveData");
});

test("stops all execution while YouTube pauses the game", async ({ game, page }) => {
  await game.open();
  await game.sdk("pause");
  const frozen = (await game.state()).frame;
  await page.waitForTimeout(500);
  expect((await game.state()).paused).toBe(true);
  expect((await game.state()).frame).toBe(frozen);

  await game.sdk("resume");
  await expect.poll(async () => (await game.state()).frame).toBeGreaterThan(frozen);
  expect((await game.state()).paused).toBe(false);
});

test("ignores the Page Visibility API", async ({ game, page }) => {
  await game.open();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const before = (await game.state()).frame;
  await expect.poll(async () => (await game.state()).frame).toBeGreaterThan(before);
  expect((await game.state()).paused).toBe(false);
});

test("follows YouTube's mute state", async ({ game }) => {
  await game.open({ sdk: { audioEnabled: false } });
  // Browsers only run audio after a user gesture; mute is read from the live audio graph.
  await game.tapCenter();
  await expect.poll(async () => (await game.state()).muted).toBe(true);
  await game.setAudioEnabled(true);
  await expect.poll(async () => (await game.state()).muted).toBe(false);
  await game.setAudioEnabled(false);
  await expect.poll(async () => (await game.state()).muted).toBe(true);
});

test("uses the player's YouTube language", async ({ game }) => {
  await game.open({ sdk: { language: "vi-VN" } });
  expect((await game.state()).language).toBe("vi");
  await game.evidence("first-screen-vi");
});

test("falls back to English for unsupported languages", async ({ game }) => {
  await game.open({ sdk: { language: "ja-JP" } });
  expect((await game.state()).language).toBe("en");
});

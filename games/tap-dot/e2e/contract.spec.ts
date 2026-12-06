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

test("restores bestScore from saved data", async ({ game }) => {
  const savedData = JSON.stringify({ v: 1, d: { bestScore: 42, roundsPlayed: 3 } });
  await game.open({ sdk: { savedData } });
  expect((await game.state()).game.bestScore).toBe(42);
});

test("stops all execution while YouTube pauses the game", async ({ game }) => {
  await game.open();
  await game.sdk("pause");
  const frozen = (await game.state()).frame;
  await game.advance(500);
  expect((await game.state()).paused).toBe(true);
  expect((await game.state()).frame).toBe(frozen);

  await game.sdk("resume");
  await game.advance(100);
  expect((await game.state()).frame).toBeGreaterThan(frozen);
  expect((await game.state()).paused).toBe(false);
});

test("freezes the gameplay timer while YouTube pauses the game", async ({ game }) => {
  await game.open({ hooks: { roundSeconds: 30 } });
  await game.tapCenter();
  await game.sdk("pause");
  const frozen = (await game.state()).game.timeLeftMs;
  if (typeof frozen !== "number") return;

  await game.advance(500);
  expect((await game.state()).game.timeLeftMs).toBe(frozen);

  await game.sdk("resume");
  await game.advance(100);
  expect((await game.state()).game.timeLeftMs).toBeLessThan(frozen);
});

test("ignores the Page Visibility API", async ({ game, page }) => {
  await game.open();
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const before = (await game.state()).frame;
  await game.advance(100);
  expect((await game.state()).frame).toBeGreaterThan(before);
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

test("falls back to English for unsupported languages", async ({ game, page }) => {
  await game.open({ sdk: { language: "ja-JP" } });
  expect((await game.state()).language).toBe("en");

  await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (!canvas) throw new Error("Missing canvas");
    const events: string[] = [];
    const record = (kind: string, x: number, y: number) => {
      events.push(`${kind}:${Math.round(x)},${Math.round(y)}`);
      canvas.dataset.dragEvents = events.join("|");
    };
    canvas.addEventListener("mousedown", (e) => {
      record("down", e.clientX, e.clientY);
    });
    canvas.addEventListener("mousemove", (e) => {
      if (e.buttons > 0) record("move", e.clientX, e.clientY);
    });
    canvas.addEventListener("mouseup", (e) => {
      record("up", e.clientX, e.clientY);
    });
    canvas.addEventListener("touchstart", (e) => {
      const t = e.changedTouches[0];
      if (t) record("down", t.clientX, t.clientY);
    });
    canvas.addEventListener("touchmove", (e) => {
      const t = e.changedTouches[0];
      if (t) record("move", t.clientX, t.clientY);
    });
    canvas.addEventListener("touchend", (e) => {
      const t = e.changedTouches[0];
      if (t) record("up", t.clientX, t.clientY);
    });
  });
  await game.drag({ rx: 0.25, ry: 0.5 }, { rx: 0.75, ry: 0.5 }, { steps: 4 });
  const dragEvents = await page.evaluate(
    () => document.querySelector("canvas")?.dataset.dragEvents ?? "",
  );
  expect(dragEvents).toMatch(/^down:\d+,\d+(?:\|move:\d+,\d+){4}\|up:\d+,\d+$/);
});

import type { Page } from "@playwright/test";
import { expect, test } from "@fanplay/playables-e2e";

interface PlayState {
  level: number;
  step: number;
  status: string;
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

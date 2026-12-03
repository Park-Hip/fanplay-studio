import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createGame } from "./new-game.ts";
import { previewSiteFromEnv, publishPreview, type PreviewSite } from "./preview.ts";
import { createTemplate, markVerified, put } from "./test-fixtures.ts";
import { UsageError } from "./workspace.ts";

let work: string;
let game: string;
let site: PreviewSite;

beforeEach(async () => {
  work = await mkdtemp(path.join(tmpdir(), "factory-preview-"));
  const template = await createTemplate(path.join(work, "template"));
  game = path.join(work, "games", "cho-dem");
  await createGame({ slug: "cho-dem", title: "Chợ Đêm", templateDir: template, targetDir: game });
  site = { dir: path.join(work, "previews"), baseUrl: "https://play.example.test" };
});

afterEach(async () => {
  await rm(work, { recursive: true, force: true });
});

describe("publishPreview", () => {
  it("publishes the verified build under the game's slug", async () => {
    await markVerified(game);
    const preview = await publishPreview(game, "cho-dem", site);
    expect(preview).toEqual({
      dir: path.join(site.dir, "cho-dem"),
      url: "https://play.example.test/cho-dem/",
      version: "abcdef1",
    });
    expect(await readFile(path.join(preview.dir, "assets", "index.js"), "utf8")).toBe("run()");
  });

  it("replaces the previous build completely and leaves no staging folder", async () => {
    await put(site.dir, { "cho-dem/old-chunk.js": "old", "other-game/index.html": "keep" });
    await markVerified(game);
    await publishPreview(game, "cho-dem", site);
    expect(existsSync(path.join(site.dir, "cho-dem", "old-chunk.js"))).toBe(false);
    expect((await readdir(site.dir)).sort()).toEqual(["cho-dem", "other-game"]);
  });

  it("prints no address when the site has none", async () => {
    await markVerified(game);
    expect((await publishPreview(game, "cho-dem", { ...site, baseUrl: null })).url).toBeNull();
  });

  it("refuses a build that is not the verified one", async () => {
    await markVerified(game);
    await put(game, { "src/main.ts": "export const changed = true;\n" });
    await expect(publishPreview(game, "cho-dem", site)).rejects.toThrow(/changed after/);
    expect(existsSync(site.dir)).toBe(false);
  });
});

describe("previewSiteFromEnv", () => {
  it("reads the folder and drops trailing slashes from the address", () => {
    expect(
      previewSiteFromEnv({
        FACTORY_PREVIEW_DIR: "/srv/previews",
        FACTORY_PREVIEW_URL: "https://play.example.test//",
      }),
    ).toEqual({ dir: "/srv/previews", baseUrl: "https://play.example.test" });
  });

  it("explains what to set when the folder is missing", () => {
    expect(() => previewSiteFromEnv({})).toThrow(UsageError);
    expect(() => previewSiteFromEnv({ FACTORY_PREVIEW_DIR: " " })).toThrow(/FACTORY_PREVIEW_DIR/);
  });
});

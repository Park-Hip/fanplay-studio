import { existsSync } from "node:fs";
import { cp, mkdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { assertVerifiedBuild, buildVersion } from "./verified-build.ts";
import { UsageError } from "./workspace.ts";

/** Where previews are published, read from the environment of the machine that serves them. */
export interface PreviewSite {
  /** Folder the preview web server serves; each game gets `<dir>/<slug>/`. */
  dir: string;
  /** Public address of `dir`, if the server has one. */
  baseUrl: string | null;
}

export function previewSiteFromEnv(env: NodeJS.ProcessEnv = process.env): PreviewSite {
  const dir = env.FACTORY_PREVIEW_DIR?.trim();
  if (!dir) {
    throw new UsageError(
      "FACTORY_PREVIEW_DIR is not set: point it at the folder the preview web server serves, e.g. /srv/fanplay/previews.",
    );
  }
  const baseUrl = env.FACTORY_PREVIEW_URL?.trim();
  return { dir, baseUrl: baseUrl ? baseUrl.replace(/\/+$/, "") : null };
}

export interface PublishedPreview {
  dir: string;
  url: string | null;
  version: string;
}

/**
 * Publishes the exact build that `factory verify` passed, so people play what was verified.
 * The new build replaces the old one in a single rename: nobody loads a half-copied game.
 */
export async function publishPreview(
  gameDir: string,
  slug: string,
  site: PreviewSite,
): Promise<PublishedPreview> {
  const report = await assertVerifiedBuild(gameDir, slug);
  await mkdir(site.dir, { recursive: true });
  const target = path.join(site.dir, slug);
  const staging = path.join(site.dir, `.${slug}-${process.pid}-${Date.now()}`);
  await cp(path.join(gameDir, "dist"), staging, { recursive: true });
  if (existsSync(target)) await rm(target, { recursive: true, force: true });
  await rename(staging, target);
  return {
    dir: target,
    url: site.baseUrl ? `${site.baseUrl}/${slug}/` : null,
    version: buildVersion(report),
  };
}

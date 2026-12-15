import { defineConfig, devices, type PlaywrightTestConfig } from "@playwright/test";

interface PlayablesConfigOptions {
  testDir?: string | undefined;
  port?: number | undefined;
  timeout?: number | undefined;
  expectTimeout?: number | undefined;
  webServerCommand?: string | undefined;
  webServerTimeout?: number | undefined;
}

export const PLAYABLES_VIEWPORT_PROJECTS = [
  { name: "phone-portrait", use: { ...devices["Pixel 7"] } },
  { name: "desktop-landscape", use: { viewport: { width: 1280, height: 720 } } },
  { name: "square", use: { viewport: { width: 800, height: 800 }, deviceScaleFactor: 2 } },
] as const;

/**
 * Shared Playwright configuration for every Fanplay game.
 *
 * `webServer` serves the prebuilt `dist/` directory via `vite preview` without rebuilding a
 * second time. The pipeline's verify step passes a free `FANPLAY_E2E_PORT` so parallel runs stay
 * isolated, and `FANPLAY_E2E_JSON` to receive a machine-readable report of every test.
 */
export function createPlayablesConfig(options: PlayablesConfigOptions = {}): PlaywrightTestConfig {
  const port = options.port ?? Number(process.env.FANPLAY_E2E_PORT ?? 4173);
  const baseURL = `http://127.0.0.1:${port}`;
  const jsonReport = process.env.FANPLAY_E2E_JSON;
  return defineConfig({
    testDir: options.testDir ?? "e2e",
    fullyParallel: true,
    forbidOnly: !!process.env.CI,
    retries: 0,
    timeout: options.timeout ?? 60_000,
    expect: { timeout: options.expectTimeout ?? 15_000 },
    reporter: [
      ["list"],
      ["html", { open: "never" }],
      ...(jsonReport ? [["json", { outputFile: jsonReport }] as const] : []),
    ],
    use: {
      baseURL,
      trace: "retain-on-failure",
      screenshot: "on",
    },
    projects: [...PLAYABLES_VIEWPORT_PROJECTS],
    webServer: {
      command:
        options.webServerCommand ??
        `pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
      url: baseURL,
      reuseExistingServer: false,
      timeout: options.webServerTimeout ?? 120_000,
    },
  });
}

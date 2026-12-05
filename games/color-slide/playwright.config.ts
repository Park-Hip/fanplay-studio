import { defineConfig, devices } from "@playwright/test";

/**
 * `pnpm factory verify` passes a free port, so several games can be verified at once without one
 * run testing another game's server. Never reuse a running server: evidence must come from the
 * build under test.
 */
const PORT = Number(process.env.FANPLAY_E2E_PORT ?? 4173);

/**
 * Verifies the production build (not the dev server) the way YouTube would run it, at the
 * aspect ratios Playables must support. Evidence (screenshots) lands in test-results/.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  // Generous limits: a busy machine (several bots verifying at once, or a CI runner) renders
  // WebGL in software and boots slowly. Tests must wait for state, never for a fixed time.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
    // Every test leaves a final screenshot: `pnpm factory verify` lists them as evidence.
    screenshot: "on",
  },
  projects: [
    { name: "phone-portrait", use: { ...devices["Pixel 7"] } },
    { name: "desktop-landscape", use: { viewport: { width: 1280, height: 720 } } },
    { name: "square", use: { viewport: { width: 800, height: 800 }, deviceScaleFactor: 2 } },
  ],
  webServer: {
    command: `pnpm build && pnpm exec vite preview --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

import { defineConfig } from "vite";

// Playables rules: relative file references only, everything bundled, small files.
export default defineConfig({
  base: "./",
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    sourcemap: false,
    // The engine chunk is ~1.4 MB by design; the Playables limits are enforced by `pnpm readiness`.
    chunkSizeWarningLimit: 1600,
    rolldownOptions: {
      output: {
        // Keep the engine in its own long-lived chunk so game code stays small and reviewable.
        codeSplitting: {
          groups: [{ name: "phaser", test: /[\\/]node_modules[\\/].*phaser[\\/]/ }],
        },
      },
    },
  },
});

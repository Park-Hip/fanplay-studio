import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "factory",
    environment: "node",
    // Git-integration tests spawn many git processes and exceed the 5s default under parallel load.
    testTimeout: 30_000,
  },
});

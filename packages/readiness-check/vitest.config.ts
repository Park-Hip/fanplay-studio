import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "readiness-check",
    environment: "node",
  },
});

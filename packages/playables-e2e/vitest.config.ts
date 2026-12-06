import { defineProject } from "vitest/config";

export default defineProject({
  test: {
    name: "playables-e2e",
    environment: "node",
  },
});

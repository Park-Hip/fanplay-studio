import path from "node:path";
import { pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import { resolveRepoRoot } from "./workspace.ts";

const moduleFile = path.resolve("repo", "tools", "factory", "src", "workspace.ts");
const moduleUrl = pathToFileURL(moduleFile).href;

describe("resolveRepoRoot", () => {
  it("resolves the repo root four levels up from the module url without the env var", () => {
    expect(resolveRepoRoot({}, moduleUrl)).toBe(path.resolve(moduleFile, "../../../.."));
    expect(resolveRepoRoot({}, moduleUrl)).toBe(path.resolve("repo"));
  });

  it("lets FANPLAY_REPO_ROOT win over the module url", () => {
    const override = path.resolve("temp-like-checkout");
    expect(resolveRepoRoot({ FANPLAY_REPO_ROOT: override }, moduleUrl)).toBe(override);
  });

  it("ignores a blank FANPLAY_REPO_ROOT value", () => {
    expect(resolveRepoRoot({ FANPLAY_REPO_ROOT: "  " }, moduleUrl)).toBe(path.resolve("repo"));
  });
});

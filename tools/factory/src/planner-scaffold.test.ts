import { mkdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  PushRejectedError,
  createRealScaffoldBranch,
  type ScaffoldCollectFn,
} from "./planner-scaffold.ts";
import { tempDir } from "./planner.fakes.ts";

const TOKEN = "ghs_scaffold_secret_token";

function fakeCollect(options: { pushFails?: boolean } = {}): {
  collect: ScaffoldCollectFn;
  calls: string[][];
} {
  const calls: string[][] = [];
  const collect: ScaffoldCollectFn = (argv) => {
    calls.push([...argv]);
    if (argv[1] === "worktree" && argv[2] === "add") {
      const target = argv[4] ?? "";
      mkdirSync(path.join(target, "games", "demo-game"), { recursive: true });
    }
    if (argv[1] === "push" && options.pushFails === true) {
      return Promise.resolve({
        code: 1,
        stdout: "",
        stderr: `error: rejected https://x-access-token:${TOKEN}@github.com/Park-Hip/fanplay-studio.git`,
      });
    }
    return Promise.resolve({ code: 0, stdout: "", stderr: "" });
  };
  return { collect, calls };
}

describe("createRealScaffoldBranch", () => {
  it("scaffolds in a worktree, installs, commits as the App bot and pushes a new branch", async () => {
    const { collect, calls } = fakeCollect();
    const scaffold = createRealScaffoldBranch({
      root: tempDir(),
      ownerRepo: "Park-Hip/fanplay-studio",
      appToken: TOKEN,
      appSlug: "planner-app",
      collect,
    });
    await scaffold({
      slug: "demo-game",
      titleEn: "Demo Game",
      brief: "# BRIEF: Demo\n",
      idea: 7,
    });
    const flat = calls.map((argv) => argv.join(" "));
    expect(flat.some((line) => line.includes("worktree add") && line.includes("origin/main"))).toBe(
      true,
    );
    expect(flat.some((line) => line.includes("factory new") && line.includes("demo-game"))).toBe(
      true,
    );
    expect(flat.some((line) => line.endsWith("install"))).toBe(true);
    expect(flat.some((line) => line.includes("user.name planner-app[bot]"))).toBe(true);
    expect(flat.some((line) => line.includes("games/demo-game"))).toBe(true);
    const push = calls.find((argv) => argv[1] === "push") ?? [];
    expect(push).toContain(
      `https://x-access-token:${TOKEN}@github.com/Park-Hip/fanplay-studio.git`,
    );
    expect(push).toContain("HEAD:refs/heads/game/demo-game");
    expect(flat.some((line) => line.includes("worktree remove"))).toBe(true);
    expect(push).not.toContain("--force");
  });

  it("turns a rejected push into PushRejectedError without the token", async () => {
    const { collect } = fakeCollect({ pushFails: true });
    const scaffold = createRealScaffoldBranch({
      root: tempDir(),
      ownerRepo: "Park-Hip/fanplay-studio",
      appToken: TOKEN,
      appSlug: "planner-app",
      collect,
    });
    const error: unknown = await scaffold({
      slug: "demo-game",
      titleEn: "Demo Game",
      brief: "# BRIEF: Demo\n",
      idea: 7,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(PushRejectedError);
    expect((error as Error).message).toContain("rejected");
    expect((error as Error).message).not.toContain(TOKEN);
  });
});

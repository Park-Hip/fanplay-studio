import { describe, expect, it } from "vitest";
import { exec, quoteArg } from "./exec.ts";

describe("quoteArg", () => {
  it("leaves plain words alone, quotes spaces and refuses shell metacharacters", () => {
    expect(quoteArg("games/lamp-turn")).toBe("games/lamp-turn");
    expect(quoteArg("@fanplay/game-x")).toBe("@fanplay/game-x");
    expect(quoteArg("C:\\a b\\c")).toBe('"C:\\a b\\c"');
    expect(() => quoteArg("a & b")).toThrow(/Refusing/);
    expect(() => quoteArg('say "hi"')).toThrow(/Refusing/);
  });
});

describe("exec", () => {
  it("collects output and exit codes, with and without a shell, and kills on timeout", async () => {
    const node = process.execPath;
    const ok = await exec(node, ["-e", "process.stdout.write('hi')"], {
      cwd: process.cwd(),
      shell: false,
    });
    expect(ok).toMatchObject({ code: 0, stdout: "hi", timedOut: false });
    const viaShell = await exec("node", ["-e", "process.exit(3)"], {
      cwd: process.cwd(),
      shell: true,
    });
    expect(viaShell.code).toBe(3);
    const echoed = await exec(node, ["-e", "process.stdin.pipe(process.stdout)"], {
      cwd: process.cwd(),
      shell: false,
      input: "piped",
    });
    expect(echoed.stdout).toBe("piped");
    const slow = await exec(node, ["-e", "setTimeout(() => {}, 60000)"], {
      cwd: process.cwd(),
      shell: false,
      timeoutMs: 300,
    });
    expect(slow.timedOut).toBe(true);
  });
});

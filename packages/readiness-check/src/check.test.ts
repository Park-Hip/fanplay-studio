import { mkdir, mkdtemp, rm, truncate, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkBuild, formatReport } from "./check.ts";
import { LIMITS } from "./rules.ts";

const GOOD_HTML = `<!doctype html>
<html>
  <head>
    <script src="https://www.youtube.com/game_api/v1"></script>
    <script type="module" src="./assets/index-abc123.js"></script>
    <link rel="stylesheet" href="./assets/index-abc123.css" />
  </head>
  <body></body>
</html>`;

const roots: string[] = [];

async function build(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(path.join(tmpdir(), "readiness-"));
  roots.push(root);
  for (const [relative, content] of Object.entries(files)) {
    const absolute = path.join(root, relative);
    await mkdir(path.dirname(absolute), { recursive: true });
    await writeFile(absolute, content);
  }
  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

const rulesOf = (report: Awaited<ReturnType<typeof checkBuild>>) =>
  report.findings.map((f) => `${f.severity}:${f.rule}`);

describe("checkBuild", () => {
  it("passes a clean build", async () => {
    const root = await build({
      "index.html": GOOD_HTML,
      "assets/index-abc123.js": "ytgame.game.gameReady();",
      "assets/index-abc123.css": "body { background: url(./bg.png); }",
    });
    const report = await checkBuild(root);
    expect(report.findings).toEqual([]);
    expect(report.passed).toBe(true);
    expect(report.fileCount).toBe(3);
  });

  it("fails without index.html", async () => {
    const report = await checkBuild(await build({ "main.js": "" }));
    expect(rulesOf(report)).toContain("error:entry");
    expect(report.passed).toBe(false);
  });

  it.each([
    ["missing", "<html><script src='./a.js'></script></html>"],
    [
      "not first",
      "<script src='./a.js'></script><script src='https://www.youtube.com/game_api/v1'></script>",
    ],
    ["deferred", "<script defer src='https://www.youtube.com/game_api/v1'></script>"],
  ])("fails when the SDK script is %s", async (_label, html) => {
    const report = await checkBuild(await build({ "index.html": html, "a.js": "" }));
    expect(rulesOf(report)).toContain("error:sdk-script");
  });

  it("fails on absolute paths and external resources", async () => {
    const report = await checkBuild(
      await build({
        "index.html": GOOD_HTML.replace("./assets/index-abc123.js", "/assets/index-abc123.js"),
        "assets/index-abc123.css": "@font-face { src: url('https://fonts.example.com/a.woff2'); }",
      }),
    );
    expect(rulesOf(report)).toEqual(
      expect.arrayContaining(["error:relative-paths", "error:no-external-resource"]),
    );
  });

  it("fails on file names with forbidden characters", async () => {
    const report = await checkBuild(
      await build({ "index.html": GOOD_HTML, "assets/my sprite.png": "x", "assets/ảnh.png": "x" }),
    );
    expect(report.findings.filter((f) => f.rule === "file-name").map((f) => f.file)).toEqual(
      expect.arrayContaining(["assets/my sprite.png", "assets/ảnh.png"]),
    );
  });

  it("separates hard and soft file size limits", async () => {
    const root = await build({ "index.html": GOOD_HTML, "big.bin": "", "medium.bin": "" });
    await truncate(path.join(root, "big.bin"), LIMITS.maxFileBytes);
    await truncate(path.join(root, "medium.bin"), LIMITS.softFileBytes);
    const report = await checkBuild(root);
    expect(report.findings.filter((f) => f.rule === "max-file-size")).toEqual([
      expect.objectContaining({ severity: "error", file: "big.bin" }),
      expect.objectContaining({ severity: "warning", file: "medium.bin" }),
    ]);
    expect(rulesOf(report)).toContain("warning:initial-bundle");
  });

  it("warns on risky APIs in shipped JavaScript, with counts", async () => {
    const report = await checkBuild(
      await build({
        "index.html": GOOD_HTML,
        "assets/index-abc123.js": [
          "eval('1'); new Function('return 1');",
          "new Worker('w.js');",
          "navigator.language; localStorage.setItem('a', '1');",
          "document.addEventListener('visibilitychange', f);",
          "fetch('https://api.example.com/score');",
          "const ns = 'http://www.w3.org/2000/svg';",
        ].join("\n"),
        "game.wasm": "",
      }),
    );
    expect(report.findings.filter((f) => f.severity === "warning").map((f) => f.rule)).toEqual(
      expect.arrayContaining([
        "no-eval",
        "no-web-worker",
        "no-navigator-language",
        "no-other-save-mechanism",
        "no-page-visibility",
        "no-external-network",
        "no-webassembly",
      ]),
    );
    const evalFinding = report.findings.find((f) => f.rule === "no-eval");
    expect(evalFinding?.message).toContain("(2x)");
    const network = report.findings.find((f) => f.rule === "no-external-network");
    expect(network?.message).toContain("api.example.com");
    expect(network?.message).not.toContain("www.w3.org");
    expect(report.passed).toBe(true);
  });

  it("fails on warnings in strict mode", async () => {
    const root = await build({ "index.html": GOOD_HTML, "a.js": "localStorage.clear();" });
    expect((await checkBuild(root)).passed).toBe(true);
    expect((await checkBuild(root, { strict: true })).passed).toBe(false);
  });
});

describe("formatReport", () => {
  it("lists errors before warnings and ends with the verdict", async () => {
    const report = await checkBuild(await build({ "a.js": "localStorage.clear();" }));
    const text = formatReport(report);
    expect(text.indexOf("Errors (1):")).toBeLessThan(text.indexOf("Warnings (1):"));
    expect(text.trimEnd().endsWith("FAILED")).toBe(true);
  });
});

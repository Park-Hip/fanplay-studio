import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { assertNoRedactionLeaks, findRedactionLeaks, redactLogText } from "./export-log-redact.ts";
import { exportMausbotLogs } from "./export-log.ts";
import { parseMausbotLog } from "./report-mausbot.ts";
import { ROOT, UsageError } from "./workspace.ts";

function synthToken(prefixParts: readonly string[], sep: string, bodyLen = 20): string {
  const body = "x9z8".repeat(Math.ceil(bodyLen / 4)).slice(0, bodyLen);
  return [...prefixParts, body].join(sep);
}

describe("export-log redaction & leak verification", () => {
  it("redacts IPv4, IPv6, sslip.io, tokens, auth headers, POSIX/Windows paths, and emails without corrupting timestamps or semver", () => {
    const ghPatClassic = synthToken(["ghp"], "_");
    const ghOauth = synthToken(["gho"], "_");
    const ghFineGrained = synthToken(["github", "pat"], "_");
    const apiSecret = synthToken(["sk", "proj"], "-");
    const bearerHeader = ["Bearer", "t0k3n".repeat(5)].join(" ");
    const gitAuthUrl = [
      "https://",
      "bot-user",
      ":",
      synthToken(["ghs"], "_"),
      "@github.com/Park-Hip/fanplay-studio.git",
    ].join("");
    const envSecret = [["OPENAI", "API", "KEY"].join("_"), "s3cr3t".repeat(4)].join("=");

    const raw = [
      "Time 12:22:06 · MausBot v0.1.195 · @Chief @Builder",
      "Preview: https://play.54.179.12.34.sslip.io/color-slide/ and http://play.18-141-9-88.nip.io",
      "VPS IPv4: 172.26.4.199 and 127.0.0.1:8800; IPv6: 2001:db8:85a3::8a2e:370:7334 and ::ffff:192.0.2.128",
      `Tokens: ${ghPatClassic} ${ghOauth} ${ghFineGrained}`,
      `Keys: ${apiSecret} Header: ${bearerHeader}`,
      `Clone: ${gitAuthUrl}`,
      `Env: ${envSecret}`,
      "Paths: /srv/fanplay/worktrees/chief/AGENTS.md /srv/fanplay/worktrees/reviewer/src /srv/fanplay /srv/other-app/run.sh",
      "More paths: /home/ubuntu/.openmausbot/messages.db /opt/mausbot/bin/cli C:\\Users\\Hiep\\orca\\repo C:/Users/Alice/dev",
      "Contact: dev.lead+bot@fanplay.studio",
    ].join("\n");

    const { text, replacements } = redactLogText(raw, { operatorNames: ["Hiep"] });
    expect(replacements).toBeGreaterThanOrEqual(16);

    // Preserved non-sensitive tokens
    expect(text).toContain("12:22:06");
    expect(text).toContain("v0.1.195");
    expect(text).toContain("@Chief @Builder");

    // Expected placeholders
    expect(text).toContain("https://play.<vps-ip>.sslip.io/color-slide/");
    expect(text).toContain("http://play.<vps-ip>.nip.io");
    expect(text).toContain("<worktree:chief>/AGENTS.md");
    expect(text).toContain("<worktree:review>/src");
    expect(text).toContain("<fanplay>");
    expect(text).toContain("<home>/.openmausbot/messages.db");
    expect(text).toContain("<opt>/bin/cli");
    expect(text).toContain("<email>");
    expect(text).toContain("Bearer <token>");

    // Zero leaks remaining!
    expect(findRedactionLeaks(text)).toEqual([]);
    expect(() => {
      assertNoRedactionLeaks(text, "sample");
    }).not.toThrow();
  });

  it("detects leaked IPs, tokens, raw local paths, and emails during verification pass", () => {
    const leakedGh = synthToken(["ghp"], "_");
    const leakedBearer = ["Bearer", "rawval".repeat(4)].join(" ");
    expect(findRedactionLeaks("Server 10.0.0.42 ready")[0]?.kind).toBe("ip");
    expect(findRedactionLeaks("Addr fe80::1ff:fe23:4567:890a")[0]?.kind).toBe("ip");
    expect(findRedactionLeaks(`Token ${leakedGh}`)[0]?.kind).toBe("token");
    expect(findRedactionLeaks(leakedBearer)[0]?.kind).toBe("token");
    expect(findRedactionLeaks("Dir /home/ubuntu/app")[0]?.kind).toBe("path");
    expect(findRedactionLeaks("Dir C:\\Users\\Admin\\app")[0]?.kind).toBe("path");
    expect(findRedactionLeaks("Mail user@domain.org")[0]?.kind).toBe("email");
    expect(() => {
      assertNoRedactionLeaks("Leak /srv/fanplay/secret", "test.md");
    }).toThrow(/Redaction verification failed/);
  });

  it("verifies existing v0.1 and v0.2 repository logs contain zero redaction leaks", async () => {
    for (const rel of [
      "factory/archive/versions/v0.1/logs/usage.jsonl",
      "factory/archive/versions/v0.1/logs/spans.jsonl",
      "factory/archive/versions/v0.2/logs/usage.jsonl",
      "factory/archive/versions/v0.2/logs/spans.jsonl",
    ]) {
      const content = await readFile(path.join(ROOT, rel), "utf8");
      expect(findRedactionLeaks(content), `Leaks in ${rel}`).toEqual([]);
    }
  });
});

describe("exportMausbotLogs — SQLite + JSONL filtering and end-to-end export", () => {
  it("filters usage.jsonl, spans.jsonl, and SQLite messages.db by discovered threadId and redacts all outputs", async () => {
    const dir = await mkdtemp(path.join(tmpdir(), "fanplay-export-"));
    const mausbotDir = path.join(dir, ".openmausbot");
    const outDir = path.join(dir, "exported");
    await mkdir(path.join(mausbotDir, "usage", "spans"), { recursive: true });

    const targetThread = "thread-color-slide-1";
    const otherThread = "thread-other-game-2";
    const spanEnvSecret = [["GH", "TOKEN"].join("_"), synthToken(["ghp"], "_")].join("=");
    const toolAuthArg = ["Bearer", synthToken(["sk"], "-")].join(" ");

    await writeFile(
      path.join(mausbotDir, "usage", "2026-12.jsonl"),
      [
        JSON.stringify({
          botName: "Chief",
          threadId: targetThread,
          turnId: "turn-1",
          model: "claude-sonnet-5-5",
          input: 50_000,
          cachedInput: 40_000,
          output: 1_000,
          costUsd: 0.05,
          costSource: "reported",
          section: "internal-section-to-drop",
          cwd: "/srv/fanplay/worktrees/chief",
          startedAt: "2026-12-05T05:22:06Z",
          endedAt: "2026-12-05T05:23:00Z",
        }),
        JSON.stringify({
          botName: "Tèo",
          threadId: targetThread,
          turnId: "turn-2",
          model: "agent-default",
          input: 1_000_000,
          cachedInput: 900_000,
          output: 10_000,
          costUsd: null,
          cwd: "C:\\Users\\Hiep\\worktrees\\builder",
          startedAt: "2026-12-05T05:23:10Z",
          endedAt: "2026-12-05T05:30:10Z",
        }),
        JSON.stringify({
          botName: "Chief",
          threadId: otherThread,
          turnId: "turn-other",
          model: "claude-sonnet-5-5",
          input: 999_999,
          output: 9_999,
          costUsd: 9.99,
        }),
      ].join("\n"),
      "utf8",
    );

    await writeFile(
      path.join(mausbotDir, "usage", "spans", "2026-12-05.jsonl"),
      [
        JSON.stringify({
          kind: "tool",
          threadId: targetThread,
          turnId: "turn-1",
          name: "Bash",
          detail: `cd /srv/fanplay/worktrees/chief && ${spanEnvSecret} pnpm factory preview color-slide # http://play.54.169.10.20.sslip.io`,
          startedAt: 1796448130000,
          endedAt: 1796448135000,
        }),
        JSON.stringify({
          kind: "tool",
          threadId: otherThread,
          turnId: "turn-other",
          name: "Bash",
          detail: "cd /home/ubuntu/other-game && ls",
        }),
      ].join("\n"),
      "utf8",
    );

    const sqlite = await import("node:sqlite");
    const dbPath = path.join(mausbotDir, "messages.db");
    const db = new sqlite.DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE messages (
        id INTEGER PRIMARY KEY,
        thread_id TEXT,
        kind TEXT,
        sender TEXT,
        content TEXT,
        command TEXT,
        error TEXT,
        created_at TEXT
      );
    `);
    const insert = db.prepare(
      "INSERT INTO messages (thread_id, kind, sender, content, command, error, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    );
    insert.run(
      targetThread,
      "message",
      "Người",
      "Deploy games/color-slide lên https://play.54.169.10.20.sslip.io và gửi ops@fanplay.studio",
      null,
      null,
      "2026-12-05T05:22:06Z",
    );
    insert.run(
      targetThread,
      "digest",
      "Chief",
      "Duplicate digest that should be skipped",
      null,
      null,
      "2026-12-05T05:23:00Z",
    );
    insert.run(
      targetThread,
      "tool",
      "Builder",
      null,
      `cd /home/ubuntu/repo && curl -H '${toolAuthArg}' http://192.168.1.50:8080`,
      "ECONNREFUSED 192.168.1.50:8080\nstack line 2",
      "2026-12-05T05:25:00Z",
    );
    insert.run(
      otherThread,
      "message",
      "Người",
      "Unrelated thread message",
      null,
      null,
      "2026-12-05T06:00:00Z",
    );
    db.close();

    const result = await exportMausbotLogs("color-slide", { mausbotDir, outDir });
    expect(result.threadId).toBe(targetThread);
    expect(result.usageTurns).toBe(2);
    expect(result.spanRecords).toBe(1);
    expect(result.chatEntries).toBe(2);
    expect(result.redactions).toBeGreaterThan(0);

    const usageOut = await readFile(path.join(outDir, "usage.jsonl"), "utf8");
    const spansOut = await readFile(path.join(outDir, "spans.jsonl"), "utf8");
    const chatOut = await readFile(path.join(outDir, "chat.md"), "utf8");

    expect(findRedactionLeaks(usageOut)).toEqual([]);
    expect(findRedactionLeaks(spansOut)).toEqual([]);
    expect(findRedactionLeaks(chatOut)).toEqual([]);

    expect(usageOut).not.toContain("internal-section-to-drop");
    expect(usageOut).not.toContain(otherThread);
    expect(spansOut).toContain("play.<vps-ip>.sslip.io");
    expect(chatOut).toContain("play.<vps-ip>.sslip.io");
    expect(chatOut).not.toContain("Duplicate digest");
    expect(chatOut).not.toContain("Unrelated thread");
    expect(chatOut).not.toContain("stack line 2");

    // Exported usage.jsonl feeds straight into parseMausbotLog cleanly
    const parsedCost = parseMausbotLog(usageOut, { slug: "color-slide" });
    expect(parsedCost.totalTurns).toBe(2);
    expect(parsedCost.byBot.map((b) => b.key).sort()).toEqual(["Builder", "Chief"]);

    await expect(exportMausbotLogs("BAD SLUG")).rejects.toThrow(UsageError);
  });
});

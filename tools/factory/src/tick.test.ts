import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { gh } from "./github.ts";
import {
  BASE_SHA,
  ciRun,
  diagnosisComment,
  HEAD_SHA,
  makePrBody,
  OLD_SHA,
  REPO,
  reviewItem,
  RUN_URL,
  setupGithubMock,
} from "./next-fixtures.ts";
import { acquireTickLock, BOT_SHELL_ENV_VARS } from "./tick-lock.ts";
import { readTickState } from "./tick-state.ts";
import { runTick, runTickAll } from "./tick.ts";
import { ROOT, UsageError } from "./workspace.ts";

vi.mock("./github.ts");

interface PostedMessage {
  channelId: string;
  threadId: string;
  mentions: string[];
  sendId: string;
  text: string;
}

interface MockMausbotServer {
  baseUrl: string;
  channelId: string;
  threadId: string;
  bots: { chief: string; builder: string; reviewer: string };
  tasks: { id: string; title: string; archivedAt?: string }[];
  jobState: {
    state: string;
    conversation: { busy: boolean; queued: number };
  };
  nextPostStatus: number | null;
  requiredToken: string | null;
  postRequests: PostedMessage[];
  turnsStarted: PostedMessage[];
  close: () => Promise<void>;
}

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => {
      chunks.push(chunk);
    });
    req.on("end", () => {
      resolve(Buffer.concat(chunks).toString("utf8"));
    });
    req.on("error", reject);
  });
}

function sendJson(res: ServerResponse, status: number, payload: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json" });
  res.end(JSON.stringify(payload));
}

async function startMockMausbotServer(): Promise<MockMausbotServer> {
  const channelId = "chan-factory-1";
  const threadId = "thread-tap-dot-1";
  const bots = {
    chief: "bot-chief-1",
    builder: "bot-builder-1",
    reviewer: "bot-reviewer-1",
  };
  const acceptedBySendId = new Map<string, { id: string; threadId: string }>();

  const state: Omit<MockMausbotServer, "baseUrl" | "close"> = {
    channelId,
    threadId,
    bots,
    tasks: [{ id: threadId, title: "[tap-dot] Tap Dot" }],
    jobState: {
      state: "idle",
      conversation: { busy: false, queued: 0 },
    },
    nextPostStatus: null,
    requiredToken: null,
    postRequests: [],
    turnsStarted: [],
  };

  const server = createServer((req, res) => {
    void (async () => {
      if (state.requiredToken !== null) {
        const auth = req.headers.authorization ?? "";
        if (auth !== `Bearer ${state.requiredToken}`) {
          sendJson(res, 401, { ok: false, error: "unauthorized" });
          return;
        }
      }

      const url = new URL(req.url ?? "/", "http://127.0.0.1");
      if (req.method === "GET" && url.pathname === "/api/bots") {
        sendJson(res, 200, {
          bots: [
            { id: bots.chief, name: "Chief" },
            { id: bots.builder, name: "Builder" },
            { id: bots.reviewer, name: "Reviewer" },
          ],
          groups: [
            {
              id: channelId,
              name: "Factory",
              memberIds: [bots.chief, bots.builder, bots.reviewer],
              tasks: state.tasks,
            },
          ],
        });
        return;
      }

      const jobMatch = /^\/api\/threads\/([^/]+)\/job$/.exec(url.pathname);
      if (req.method === "GET" && jobMatch) {
        sendJson(res, 200, state.jobState);
        return;
      }

      const postMatch = /^\/api\/groups\/([^/]+)\/messages$/.exec(url.pathname);
      if (req.method === "POST" && postMatch?.[1] !== undefined) {
        const body = JSON.parse(await readRequestBody(req)) as {
          threadId?: string;
          mentions?: string[];
          sendId?: string;
          text?: string;
        };
        if (state.nextPostStatus !== null) {
          const code = state.nextPostStatus;
          state.nextPostStatus = null;
          sendJson(res, code, { ok: false, error: `simulated_${code}` });
          return;
        }
        const sendId = body.sendId ?? "";
        if (!/^[A-Za-z0-9_-]{16,80}$/.test(sendId)) {
          sendJson(res, 400, { ok: false, error: "invalid_send_id" });
          return;
        }
        const posted: PostedMessage = {
          channelId: postMatch[1],
          threadId: body.threadId ?? "",
          mentions: body.mentions ?? [],
          sendId,
          text: body.text ?? "",
        };
        state.postRequests.push(posted);

        // Simulate OpenMausBot 0.1.195 acceptedSendMatch idempotency on sendId.
        const existing = acceptedBySendId.get(sendId);
        if (existing) {
          sendJson(res, 200, {
            ok: true,
            deduped: true,
            threadId: existing.threadId,
            message: { id: existing.id },
          });
          return;
        }

        const msgId = `msg-${state.turnsStarted.length + 1}`;
        acceptedBySendId.set(sendId, { id: msgId, threadId: posted.threadId });
        state.turnsStarted.push(posted);
        sendJson(res, 202, {
          ok: true,
          threadId: posted.threadId,
          message: { id: msgId },
        });
        return;
      }

      sendJson(res, 404, { ok: false, error: "not_found" });
    })();
  });

  await new Promise<void>((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve();
    });
  });
  const addr = server.address() as AddressInfo;

  return Object.assign(state, {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((err) => {
          if (err) reject(err);
          else resolve();
        });
      }),
  });
}

describe("factory tick deterministic coordinator (V03-9 / ADR-005)", () => {
  let stateDir: string;
  let mausbot: MockMausbotServer;

  beforeEach(async () => {
    vi.resetAllMocks();
    stateDir = await mkdtemp(path.join(tmpdir(), "fanplay-tick-test-"));
    mausbot = await startMockMausbotServer();
  });

  afterEach(async () => {
    await mausbot.close();
    await rm(stateDir, { recursive: true, force: true });
    vi.unstubAllEnvs();
  });

  const baseEnv = (): NodeJS.ProcessEnv => ({
    OPENMAUSBOT_URL: mausbot.baseUrl,
    FACTORY_CHANNEL: "Factory",
    FACTORY_REVIEWER_LOGIN: "reviewer",
    FACTORY_CHIEF_MENTION: "@Chief",
    FACTORY_BUILDER_MENTION: "@Builder",
    FACTORY_REVIEWER_MENTION: "@Reviewer",
  });

  it("ADR-005 #1 (duplicate event seen twice): dispatches once and returns noop_same_key on repeat", async () => {
    setupGithubMock({ reviews: [] });

    const first = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(first.status).toBe("dispatched");
    expect(first.action).toBe("REVIEW_PR");
    expect(first.targetBot).toBe("Reviewer");
    expect(first.dedupKey).toBe(`REVIEW_PR:11:${HEAD_SHA}:run-71`);
    expect(first.sendId).toMatch(/^tick-[a-f0-9]{32}$/);
    expect(mausbot.turnsStarted).toHaveLength(1);
    expect(mausbot.turnsStarted[0]?.mentions).toEqual([mausbot.bots.reviewer]);
    expect(mausbot.turnsStarted[0]?.text.startsWith("@Reviewer\n")).toBe(true);
    expect(mausbot.turnsStarted[0]?.text).not.toContain("@Chief");
    expect(mausbot.turnsStarted[0]?.text).not.toContain("Làm theo charter");
    expect(mausbot.turnsStarted[0]?.text).not.toContain("Đọc AGENTS.md");

    const second = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(second.status).toBe("noop_same_key");
    expect(second.dedupKey).toBe(first.dedupKey);
    expect(mausbot.turnsStarted).toHaveLength(1);
    expect(mausbot.postRequests).toHaveLength(1);
  });

  it("ADR-005 #2 (missed event): reconciles directly to the latest GitHub state when intermediate events were skipped", async () => {
    // Tick 1 sees fresh issue #5 with no open PR -> dispatches BUILD_ISSUE to Builder.
    setupGithubMock({
      openPrNumbers: [],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 5, title: "Menu gọn", state: "open", body: "Phụ thuộc: #4" },
      ],
    });
    const tick1 = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(tick1.status).toBe("dispatched");
    expect(tick1.action).toBe("BUILD_ISSUE");
    expect(tick1.targetBot).toBe("Builder");
    expect(mausbot.turnsStarted[0]?.mentions).toEqual([mausbot.bots.builder]);

    // Between ticks, Builder opened PR #11 AND CI finished AND Reviewer submitted CHANGES_REQUESTED
    // (the intermediate REVIEW_PR state was completely missed while timer was off).
    setupGithubMock({
      openPrNumbers: [11],
      reviews: [reviewItem("CHANGES_REQUESTED", HEAD_SHA, 1)],
    });
    const tick2 = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(tick2.status).toBe("dispatched");
    expect(tick2.action).toBe("FIX_REVIEW");
    expect(tick2.targetBot).toBe("Builder");
    expect(tick2.dedupKey).toBe(`FIX_REVIEW:11:${HEAD_SHA}:review-501`);
    expect(mausbot.turnsStarted).toHaveLength(2);
    expect(mausbot.turnsStarted[1]?.mentions).toEqual([mausbot.bots.builder]);
  });

  it("ADR-005 #3 (abrupt crash after HTTP 202 before state file persisted): reclaims stale lock, hits sendId idempotency without duplicate turn, and persists state", async () => {
    setupGithubMock({ reviews: [] });

    // Simulate SIGKILL / write crash right after OpenMausBot accepted HTTP 202.
    await expect(
      runTick("tap-dot", {
        stateDir,
        env: baseEnv(),
        persistState: () => {
          throw new Error("simulated SIGKILL before rename");
        },
      }),
    ).rejects.toThrow("simulated SIGKILL before rename");

    expect(mausbot.turnsStarted).toHaveLength(1);
    expect(readTickState("tap-dot", stateDir)).toBeNull();

    // Also leave a stale lock file from a crashed dead PID to verify stale lock reclamation.
    await writeFile(
      path.join(stateDir, "tap-dot.lock"),
      `${JSON.stringify({ id: "dead-run", pid: 999_999, slug: "tap-dot", startedAt: "2026-12-06T00:00:00Z" })}\n`,
      "utf8",
    );

    // While the launched turn is still running on MausBot, tick defers via noop_thread_busy.
    mausbot.jobState = { state: "running", conversation: { busy: true, queued: 0 } };
    const whileRunning = await runTick("tap-dot", {
      stateDir,
      env: baseEnv(),
      isProcessAlive: (pid) => pid === process.pid,
    });
    expect(whileRunning.status).toBe("noop_thread_busy");
    expect(mausbot.postRequests).toHaveLength(1);

    // Once the turn settles without new GitHub activity, next tick recomputes identical dedupKey + sendId,
    // hits acceptedSendMatch on MausBot (0 new turns started!), and persists <slug>.json cleanly.
    mausbot.jobState = { state: "idle", conversation: { busy: false, queued: 0 } };
    const recovered = await runTick("tap-dot", {
      stateDir,
      env: baseEnv(),
      isProcessAlive: (pid) => pid === process.pid,
    });
    expect(recovered.status).toBe("dispatched");
    expect(recovered.dedupedByServer).toBe(true);
    expect(mausbot.postRequests).toHaveLength(2);
    expect(mausbot.postRequests[1]?.sendId).toBe(mausbot.postRequests[0]?.sendId);
    expect(mausbot.turnsStarted).toHaveLength(1);

    const saved = readTickState("tap-dot", stateDir);
    expect(saved?.lastDispatchedKey).toBe(recovered.dedupKey);
    expect(saved?.lastSendId).toBe(recovered.sendId);

    // Next tick sees persisted state and short-circuits with noop_same_key.
    const steady = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(steady.status).toBe("noop_same_key");
    expect(mausbot.postRequests).toHaveLength(2);
  });

  it("ADR-005 #4 (FIX_CI fails 2 times consecutively -> DIAGNOSE): routes 1st red to Builder, 2nd red to Reviewer, and post-DIAGNOSIS back to Builder", async () => {
    // 1st CI failure on OLD_SHA -> FIX_CI to Builder
    setupGithubMock({
      prHeadSha: OLD_SHA,
      prBody: makePrBody(5, OLD_SHA),
      runs: () => [ciRun("completed", "failure", OLD_SHA, 1)],
      branchRuns: [ciRun("completed", "failure", OLD_SHA, 1)],
      failedLog: "check\tRun pnpm test:e2e\t2026-12-06T08:00:00.0000000Z Error: assertion failed",
    });
    const firstRed = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(firstRed.status).toBe("dispatched");
    expect(firstRed.action).toBe("FIX_CI");
    expect(firstRed.targetBot).toBe("Builder");
    expect(mausbot.turnsStarted[0]?.mentions).toEqual([mausbot.bots.builder]);
    expect(mausbot.turnsStarted[0]?.text.startsWith("@Builder\n")).toBe(true);

    // Builder pushes HEAD_SHA, 2nd consecutive CI failure -> DIAGNOSE to Reviewer (NOT Builder!)
    setupGithubMock({
      prHeadSha: HEAD_SHA,
      prBody: makePrBody(5, HEAD_SHA),
      runs: () => [ciRun("completed", "failure", HEAD_SHA, 2)],
      branchRuns: [
        ciRun("completed", "failure", OLD_SHA, 1),
        ciRun("completed", "failure", HEAD_SHA, 2),
      ],
      failedLog: "check\tRun pnpm test:e2e\t2026-12-06T08:05:00.0000000Z Error: still failing",
    });
    const secondRed = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(secondRed.status).toBe("dispatched");
    expect(secondRed.action).toBe("DIAGNOSE");
    expect(secondRed.targetBot).toBe("Reviewer");
    expect(secondRed.dedupKey).toBe(`DIAGNOSE:11:${HEAD_SHA}:run-72`);
    expect(mausbot.turnsStarted).toHaveLength(2);
    expect(mausbot.turnsStarted[1]?.mentions).toEqual([mausbot.bots.reviewer]);
    expect(mausbot.turnsStarted[1]?.text.startsWith("@Reviewer\n")).toBe(true);
    expect(mausbot.turnsStarted[1]?.text).not.toContain("@Builder");

    // Reviewer posts DIAGNOSIS comment on issue #5 -> FIX_CI with diagnosisUrl back to Builder
    setupGithubMock({
      prHeadSha: HEAD_SHA,
      prBody: makePrBody(5, HEAD_SHA),
      runs: () => [ciRun("completed", "failure", HEAD_SHA, 2)],
      branchRuns: [
        ciRun("completed", "failure", OLD_SHA, 1),
        ciRun("completed", "failure", HEAD_SHA, 2),
      ],
      issueComments: [diagnosisComment(3)],
    });
    const afterDiagnosis = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(afterDiagnosis.status).toBe("dispatched");
    expect(afterDiagnosis.action).toBe("FIX_CI");
    expect(afterDiagnosis.targetBot).toBe("Builder");
    expect(afterDiagnosis.dedupKey).toBe(`FIX_CI:11:${HEAD_SHA}:comment-3`);
    expect(mausbot.turnsStarted[2]?.mentions).toEqual([mausbot.bots.builder]);
  });

  it("ADR-010: sends the failed log of a red policy check to the Builder, not the green ci.yml run's", async () => {
    const policyRunUrl = `https://github.com/${REPO}/actions/runs/90`;
    setupGithubMock({
      reviews: [],
      checks: () => [
        { name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` },
        { name: "policy", state: "FAILURE", bucket: "fail", link: `${policyRunUrl}/job/5` },
      ],
      failedLog:
        "policy	Check game PR policy	2026-12-09T08:00:00.0000000Z Error: Game PR changes a file outside its scope: tools/x.ts",
    });
    const res = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(res.status).toBe("dispatched");
    expect(res.action).toBe("FIX_CI");
    expect(res.targetBot).toBe("Builder");
    expect(mausbot.turnsStarted[0]?.text).toContain("outside its scope: tools/x.ts");
    expect(gh).toHaveBeenCalledWith("run", "view", "90", "--repo", REPO, "--log-failed");
    expect(gh).not.toHaveBeenCalledWith("run", "view", "71", "--repo", REPO, "--log-failed");
  });

  it("ADR-010: a second red policy check on a new head routes to the Reviewer for DIAGNOSE", async () => {
    const policyFail = { conclusion: "failure", completedAt: "2026-12-09T08:05:00Z" };
    const green = (sha: string, order: number) => ({
      ...ciRun("completed", "success", sha, order),
      updated_at: `2026-12-09T08:0${order}:00Z`,
    });
    setupGithubMock({
      reviews: [],
      runs: () => [green(HEAD_SHA, 2)],
      branchRuns: [green(OLD_SHA, 1), green(HEAD_SHA, 2)],
      policyChecks: { [OLD_SHA]: policyFail, [HEAD_SHA]: policyFail },
      checks: () => [
        { name: "check", state: "SUCCESS", bucket: "pass", link: `${RUN_URL}/job/1` },
        {
          name: "policy",
          state: "FAILURE",
          bucket: "fail",
          link: `https://github.com/${REPO}/actions/runs/90/job/5`,
        },
      ],
    });
    const res = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(res.status).toBe("dispatched");
    expect(res.action).toBe("DIAGNOSE");
    expect(res.targetBot).toBe("Reviewer");
  });

  it("ADR-010: an approved PR that touches the lockfile goes to a human, not into an auto-merge wait", async () => {
    setupGithubMock({
      prAutoMerge: true,
      extraFiles: ["pnpm-lock.yaml"],
      reviews: [reviewItem("APPROVED", HEAD_SHA, 1)],
    });
    const res = await runTick("tap-dot", {
      stateDir,
      env: baseEnv(),
      now: () => Date.parse(reviewItem("APPROVED", HEAD_SHA, 1).submitted_at ?? "") + 1_000,
    });
    expect(res.status).toBe("dispatched");
    expect(res.action).toBe("ESCALATE_HUMAN");
    expect(res.targetBot).toBe("Chief");
    expect(mausbot.turnsStarted[0]?.text).toContain("Code Owner review của người bảo trì");
    expect(mausbot.turnsStarted[0]?.text).toContain("pnpm-lock.yaml");
  });

  it("auto-closes merged PR's open issue before computing SHIP_GAME, then transitions to noop_done once ship PR exists", async () => {
    setupGithubMock({
      openPrNumbers: [],
      closedPrs: [{ number: 11, headRef: "issue/5-tap-dot", mergedAt: "2026-12-06T09:00:00Z" }],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 5, state: "open", body: "Phụ thuộc: #4" },
      ],
    });

    const ship = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(gh).toHaveBeenCalledWith("issue", "close", "5", "--repo", REPO);
    expect(ship.closedIssues).toEqual([5]);
    expect(ship.status).toBe("dispatched");
    expect(ship.action).toBe("SHIP_GAME");
    expect(ship.targetBot).toBe("Chief");
    expect(mausbot.turnsStarted[0]?.mentions).toEqual([mausbot.bots.chief]);

    // Once Chief opens the ship PR game/tap-dot -> main (or it merges), tick returns noop_done.
    setupGithubMock({
      openPrNumbers: [],
      issues: [
        { number: 4, state: "closed", body: "Phụ thuộc: không" },
        { number: 5, state: "closed", body: "Phụ thuộc: #4" },
      ],
      mainPrs: [{ number: 50, state: "open", headRef: "game/tap-dot", headSha: BASE_SHA }],
    });
    const done = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(done.status).toBe("noop_done");
    expect(done.action).toBe("DONE");
  });

  it("handles noop_ci_pending, noop_thread_busy (queued/waiting), noop_locked, --dry-run, and transient HTTP 5xx/409 without persisting state", async () => {
    // 1. CI pending / in_progress -> noop_ci_pending immediately without sleeping
    setupGithubMock({ runs: () => [ciRun("in_progress", null, HEAD_SHA, 1)] });
    const ciPending = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(ciPending.status).toBe("noop_ci_pending");
    expect(mausbot.postRequests).toHaveLength(0);

    // 2. Concurrent live lock -> noop_locked
    setupGithubMock({ reviews: [] });
    const heldLock = acquireTickLock("tap-dot", { stateDir });
    expect(heldLock.acquired).toBe(true);
    try {
      const locked = await runTick("tap-dot", { stateDir, env: baseEnv() });
      expect(locked.status).toBe("noop_locked");
    } finally {
      if (heldLock.acquired) heldLock.release();
    }

    // 3. Thread has queued messages -> noop_thread_busy, does NOT persist lastDispatchedKey
    mausbot.jobState = { state: "idle", conversation: { busy: false, queued: 1 } };
    const queuedBusy = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(queuedBusy.status).toBe("noop_thread_busy");
    expect(readTickState("tap-dot", stateDir)).toBeNull();
    mausbot.jobState = { state: "idle", conversation: { busy: false, queued: 0 } };

    // 4. --dry-run returns planned payload without posting or saving state
    const dry = await runTick("tap-dot", { stateDir, env: baseEnv(), dryRun: true });
    expect(dry.status).toBe("dry_run");
    expect(dry.payload?.threadId).toBe(mausbot.threadId);
    expect(dry.payload?.mentions).toEqual([mausbot.bots.reviewer]);
    expect(mausbot.postRequests).toHaveLength(0);
    expect(readTickState("tap-dot", stateDir)).toBeNull();

    // 5. Transient 409 / 503 throws non-UsageError (exit 1) and does NOT persist lastDispatchedKey
    mausbot.nextPostStatus = 409;
    const conflictErr = await runTick("tap-dot", { stateDir, env: baseEnv() }).catch(
      (e: unknown) => e,
    );
    expect(conflictErr).toBeInstanceOf(Error);
    expect(conflictErr).not.toBeInstanceOf(UsageError);
    expect(readTickState("tap-dot", stateDir)).toBeNull();

    // Next tick succeeds cleanly because lastDispatchedKey was never persisted on error
    const ok = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(ok.status).toBe("dispatched");
    const rawJson = JSON.parse(await readFile(path.join(stateDir, "tap-dot.json"), "utf8")) as {
      lastDispatchedKey: string;
    };
    expect(rawJson.lastDispatchedKey).toBe(ok.dedupKey);
  });

  it("enforces bot-shell env guard (exit 2), loopback guard, thread disambiguation, and runTickAll", async () => {
    for (const envVar of BOT_SHELL_ENV_VARS) {
      await expect(
        runTick("tap-dot", {
          stateDir,
          env: { ...baseEnv(), [envVar]: "1" },
        }),
      ).rejects.toThrow(UsageError);
    }

    // Verify CLI process exits with exact code 2 when OMB_BOT_ID is set
    const cliProc = spawnSync(
      process.execPath,
      [path.join(ROOT, "tools/factory/src/cli.ts"), "tick", "tap-dot"],
      {
        cwd: ROOT,
        env: { ...process.env, OMB_BOT_ID: "bot-builder-1" },
        encoding: "utf8",
      },
    );
    expect(cliProc.status).toBe(2);
    expect(cliProc.stderr).toContain("OMB_BOT_ID");

    // Non-loopback URL rejected without OPENMAUSBOT_TOKEN
    await expect(
      runTick("tap-dot", {
        stateDir,
        env: { ...baseEnv(), OPENMAUSBOT_URL: "https://example.com:8799" },
      }),
    ).rejects.toThrow(UsageError);

    // Ambiguous (>1) or missing (0) [slug] threads fail with UsageError (exit 2)
    setupGithubMock({ reviews: [] });
    mausbot.tasks = [
      { id: "t-1", title: "[tap-dot] First" },
      { id: "t-2", title: "[tap-dot] Duplicate" },
    ];
    await expect(runTick("tap-dot", { stateDir, env: baseEnv() })).rejects.toThrow(UsageError);

    // Explicit --thread resolves ambiguity cleanly
    const disambiguated = await runTick("tap-dot", {
      stateDir,
      env: baseEnv(),
      threadId: "t-2",
      dryRun: true,
    });
    expect(disambiguated.status).toBe("dry_run");
    expect(disambiguated.threadId).toBe("t-2");

    // runTickAll discovers active game/* branches while skipping _policy-test and shipped games
    mausbot.tasks = [{ id: mausbot.threadId, title: "[tap-dot] Tap Dot" }];
    setupGithubMock({
      branches: [
        { name: "main" },
        { name: "game/_policy-test" },
        { name: "game/color-slide" },
        { name: "game/tap-dot" },
      ],
      mainPrs: [
        {
          number: 40,
          state: "closed",
          headRef: "game/color-slide",
          mergedAt: "2026-12-05T00:00:00Z",
        },
      ],
      reviews: [],
    });
    const allRes = await runTickAll({ stateDir, env: baseEnv() });
    expect(allRes.exitCode).toBe(0);
    expect(allRes.activeSlugs).toEqual(["tap-dot"]);
    expect(allRes.results).toHaveLength(1);
    expect(allRes.results[0]?.status).toBe("dispatched");
  });

  it("ignores concurrency-cancelled duplicate CI runs when a newer run is pending or green", async () => {
    const cancelledUrl = `https://github.com/${REPO}/actions/runs/71`;
    const activeUrl = `https://github.com/${REPO}/actions/runs/72`;
    let secondStatus: "in_progress" | "completed" = "in_progress";
    let secondConclusion: string | null = null;

    setupGithubMock({
      reviews: [],
      runs: () => [
        { ...ciRun("completed", "cancelled", HEAD_SHA, 1), html_url: cancelledUrl },
        { ...ciRun(secondStatus, secondConclusion, HEAD_SHA, 2), html_url: activeUrl },
      ],
      checks: () => [
        {
          name: "check",
          state: "SUCCESS",
          bucket: "pass",
          link: `${activeUrl}/job/99`,
        },
      ],
    });

    // While the superseding run (#72) is still running, tick must stay pending and NOT dispatch FIX_CI.
    const whileRunning = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(whileRunning.status).toBe("noop_ci_pending");
    expect(mausbot.turnsStarted).toHaveLength(0);

    // Once the superseding run (#72) succeeds (even if GitHub returns cancelled #71 first), tick dispatches REVIEW_PR.
    secondStatus = "completed";
    secondConclusion = "success";
    const afterSuccess = await runTick("tap-dot", { stateDir, env: baseEnv() });
    expect(afterSuccess.status).toBe("dispatched");
    expect(afterSuccess.action).toBe("REVIEW_PR");
    expect(afterSuccess.targetBot).toBe("Reviewer");
    expect(afterSuccess.dedupKey).toBe(`REVIEW_PR:11:${HEAD_SHA}:run-72`);
  });
});

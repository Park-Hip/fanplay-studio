import { createVerify, generateKeyPairSync } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  RealBlueprintExecutor,
  createAppJwt,
  type CollectResult,
  type FetchFn,
  type RunCollectFn,
} from "./blueprint-executor.ts";

const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const privatePem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

interface RecordedCall {
  argv: string[];
  env: NodeJS.ProcessEnv;
  input?: string | undefined;
}

const ENV_KEYS = [
  "COMMAND_CODE_API_KEY",
  "APP_CLIENT_ID",
  "APP_PRIVATE_KEY",
  "GH_TOKEN",
  "GITHUB_TOKEN",
];
let savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
  savedEnv = {};
  for (const key of ENV_KEYS) savedEnv[key] = process.env[key];
  process.env.COMMAND_CODE_API_KEY = "cc-test-key";
  process.env.APP_CLIENT_ID = "Iv23testclient";
  process.env.APP_PRIVATE_KEY = privatePem;
  process.env.GH_TOKEN = "must-not-leak-to-agent";
  process.env.GITHUB_TOKEN = "must-not-leak-to-agent";
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) Reflect.deleteProperty(process.env, key);
    else process.env[key] = savedEnv[key];
  }
});

function ok(stdout = ""): CollectResult {
  return { code: 0, stdout, stderr: "", timedOut: false };
}

describe("createAppJwt", () => {
  it("signs an RS256 JWT whose payload names the client and expires in ten minutes", () => {
    const jwt = createAppJwt("Iv23testclient", privatePem, 1_700_000_000);
    const [header = "", payload = "", signature = ""] = jwt.split(".");
    expect(header).toBeDefined();
    expect(payload).toBeDefined();
    expect(signature).toBeDefined();
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString()) as {
      iss: string;
      iat: number;
      exp: number;
    };
    expect(claims.iss).toBe("Iv23testclient");
    expect(claims.exp - claims.iat).toBe(660);
    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${header}.${payload}`);
    expect(verifier.verify(publicKey, Buffer.from(signature, "base64url"))).toBe(true);
  });
});

describe("RealBlueprintExecutor with a fake collect", () => {
  it("runs the agent with the Command Code key only and parses the JSON result line", async () => {
    const calls: RecordedCall[] = [];
    const collect: RunCollectFn = (argv, options) => {
      calls.push({ argv, env: options.env, input: options.input });
      const ndjson = [
        JSON.stringify({ type: "event", event: { type: "tool_running" } }),
        JSON.stringify({
          type: "result",
          subtype: "success",
          usage: { inputTokens: 42 },
          durationMs: 1234,
          sessionId: "sess-1",
        }),
      ].join("\n");
      return Promise.resolve(ok(ndjson));
    };
    const executor = new RealBlueprintExecutor({ collect });
    const result = await executor.runAgent({
      prompt: "làm việc này",
      maxTurns: 100,
      timeoutMs: 5000,
    });
    expect(result).toEqual({
      exitCode: 0,
      subtype: "success",
      usage: { inputTokens: 42 },
      durationMs: 1234,
      sessionId: "sess-1",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.argv).toContain("--yolo");
    expect(calls[0]?.argv).toContain("--max-turns");
    expect(calls[0]?.input).toBe("làm việc này");
    expect(calls[0]?.env.COMMAND_CODE_API_KEY).toBe("cc-test-key");
    expect(calls[0]?.env.GH_TOKEN).toBeUndefined();
    expect(calls[0]?.env.GITHUB_TOKEN).toBeUndefined();
  });

  it("mints an App token right before pushing and pushes through the token URL", async () => {
    const calls: RecordedCall[] = [];
    const collect: RunCollectFn = (argv, options) => {
      calls.push({ argv, env: options.env });
      return Promise.resolve(ok());
    };
    const fetchCalls: {
      url: string;
      method?: string | undefined;
      auth?: string | undefined;
      body?: string | undefined;
    }[] = [];
    const fetchFn: FetchFn = (url, init) => {
      fetchCalls.push({
        url,
        method: init?.method,
        auth: init?.headers?.Authorization,
        body: init?.body,
      });
      if (url.endsWith("/installation")) {
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ id: 777 }) });
      }
      return Promise.resolve({
        ok: true,
        status: 201,
        json: () =>
          Promise.resolve({
            token: "ghs_fake_token",
            expires_at: new Date(Date.now() + 3_600_000).toISOString(),
          }),
      });
    };
    const executor = new RealBlueprintExecutor({
      collect,
      fetchFn,
      ownerRepo: "Park-Hip/fanplay-studio",
    });
    await executor.push("issue/42-demo");
    expect(fetchCalls).toHaveLength(2);
    expect(fetchCalls[0]?.url).toContain("/repos/Park-Hip/fanplay-studio/installation");
    expect(fetchCalls[0]?.auth).toMatch(/^Bearer .+\..+\..+$/);
    expect(fetchCalls[1]?.url).toContain("/app/installations/777/access_tokens");
    expect(fetchCalls[1]?.method).toBe("POST");
    expect(JSON.parse(fetchCalls[1]?.body ?? "{}") as Record<string, unknown>).toMatchObject({
      repositories: ["fanplay-studio"],
      permissions: { contents: "write", "pull-requests": "write" },
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.argv).toEqual([
      "git",
      "push",
      "https://x-access-token:ghs_fake_token@github.com/Park-Hip/fanplay-studio.git",
      "issue/42-demo",
    ]);
  });

  it("verifyQuick adds --fast while verify runs the full check", async () => {
    const argvSeen: string[][] = [];
    const collect: RunCollectFn = (argv) => {
      argvSeen.push(argv);
      return Promise.resolve(ok("done"));
    };
    const executor = new RealBlueprintExecutor({ collect });
    await executor.verifyQuick("demo");
    await executor.verify("demo");
    expect(argvSeen[0]).toContain("--fast");
    expect(argvSeen[1]).not.toContain("--fast");
  });
});

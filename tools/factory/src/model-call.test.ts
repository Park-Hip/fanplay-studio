import { afterEach, describe, expect, it, vi } from "vitest";
import {
  callModel,
  ModelRefusalError,
  SpendCapError,
  type ClientLike,
  type CountTokensParamsLike,
  type FinalMessageLike,
  type ModelCallInput,
  type StreamParamsLike,
} from "./model-call.ts";
import { MODELS } from "./pipeline-contract.ts";

interface Answer {
  answer: number;
}

class FakeClient implements ClientLike {
  inputTokensToCount = 1_000;
  finalMessage: FinalMessageLike = {
    content: [{ type: "text", text: JSON.stringify({ answer: 42 }) }],
    model: MODELS.planner,
    stop_reason: "end_turn",
    stop_details: null,
    usage: { input_tokens: 1_200, output_tokens: 300 },
  };
  countParams: CountTokensParamsLike | undefined;
  streamParams: StreamParamsLike | undefined;
  streamCalls = 0;

  messages = {
    countTokens: (params: CountTokensParamsLike): Promise<{ input_tokens: number }> => {
      this.countParams = params;
      return Promise.resolve({ input_tokens: this.inputTokensToCount });
    },
  };

  beta = {
    messages: {
      stream: (params: StreamParamsLike) => {
        this.streamCalls += 1;
        this.streamParams = params;
        return {
          finalMessage: (): Promise<FinalMessageLike> => Promise.resolve(this.finalMessage),
        };
      },
    },
  };
}

function validateAnswer(value: unknown): Answer {
  if (
    typeof value === "object" &&
    value !== null &&
    "answer" in value &&
    typeof value.answer === "number"
  ) {
    return { answer: value.answer };
  }
  throw new Error("shape bad: expected { answer: number }");
}

function input(overrides: Partial<ModelCallInput<Answer>> = {}): ModelCallInput<Answer> {
  return {
    model: MODELS.planner,
    system: "system prompt",
    content: [{ type: "text", text: "user prompt" }],
    schema: {
      type: "object",
      properties: { answer: { type: "number" } },
      required: ["answer"],
      additionalProperties: false,
    },
    validate: validateAnswer,
    maxTokens: 500,
    capUsd: 3,
    ...overrides,
  };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("callModel", () => {
  it("happy path: counts, streams with structured output, validates and prices actual usage", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const client = new FakeClient();
    const result = await callModel(input(), client);
    expect(result.value).toEqual({ answer: 42 });
    expect(result.inputTokens).toBe(1_200);
    expect(result.outputTokens).toBe(300);
    // Opus prices: 1200 x $4/Mtok + 300 x $20/Mtok = $0.0108.
    expect(result.costUsd).toBeCloseTo(0.0108, 10);
    expect(result.model).toBe(MODELS.planner);
    expect(client.countParams).toEqual({
      model: MODELS.planner,
      system: "system prompt",
      messages: [{ role: "user", content: [{ type: "text", text: "user prompt" }] }],
    });
    expect(client.streamCalls).toBe(1);
    expect(client.streamParams).toEqual({
      model: MODELS.planner,
      max_tokens: 500,
      system: "system prompt",
      messages: [{ role: "user", content: [{ type: "text", text: "user prompt" }] }],
      output_config: {
        effort: "high",
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: { answer: { type: "number" } },
            required: ["answer"],
            additionalProperties: false,
          },
        },
      },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    });
    expect(client.streamParams).not.toHaveProperty("thinking");
    expect(client.streamParams).not.toHaveProperty("tool_choice");
    const logged = log.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(logged).toContain(`model=${MODELS.planner}`);
    expect(logged).toContain("inputTokens=1200");
    expect(logged).toContain("outputTokens=300");
    expect(logged).not.toContain("system prompt");
    expect(logged).not.toContain("user prompt");
  });

  it("passes an explicit effort through to output_config", async () => {
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    const client = new FakeClient();
    await callModel(input({ effort: "low" }), client);
    expect(client.streamParams?.output_config.effort).toBe("low");
  });

  it("throws SpendCapError before calling the model when the worst case exceeds the cap", async () => {
    const client = new FakeClient();
    client.inputTokensToCount = 1_000_000;
    // Opus worst case: 1,000,000 x $4/Mtok + 500 x $20/Mtok = $4.01 > $3 cap.
    await expect(callModel(input(), client)).rejects.toBeInstanceOf(SpendCapError);
    await expect(callModel(input(), client)).rejects.toThrow(/exceeds cap/);
    expect(client.countParams).toBeDefined();
    expect(client.streamCalls).toBe(0);
    expect(client.streamParams).toBeUndefined();
  });

  it("throws ModelRefusalError carrying the refusal category", async () => {
    const client = new FakeClient();
    client.finalMessage = {
      ...client.finalMessage,
      content: [],
      stop_reason: "refusal",
      stop_details: { category: "cyber" },
    };
    const error: unknown = await callModel(input(), client).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ModelRefusalError);
    expect(error).toMatchObject({ category: "cyber" });
    expect((error as Error).message).toContain("cyber");
  });

  it("throws a cut-off error when stop_reason is max_tokens", async () => {
    const client = new FakeClient();
    client.finalMessage = { ...client.finalMessage, stop_reason: "max_tokens" };
    await expect(callModel(input(), client)).rejects.toThrow(/cut off.*max_tokens/);
  });

  it("throws on invalid JSON and on a missing text block", async () => {
    const notJson = new FakeClient();
    notJson.finalMessage = {
      ...notJson.finalMessage,
      content: [{ type: "text", text: "not json" }],
    };
    await expect(callModel(input(), notJson)).rejects.toThrow(/invalid JSON/);
    const noText = new FakeClient();
    noText.finalMessage = { ...noText.finalMessage, content: [{ type: "thinking" }] };
    await expect(callModel(input(), noText)).rejects.toThrow(/invalid JSON/);
  });

  it("propagates validate failures unchanged", async () => {
    const client = new FakeClient();
    client.finalMessage = {
      ...client.finalMessage,
      content: [{ type: "text", text: JSON.stringify({ answer: "42" }) }],
    };
    await expect(callModel(input(), client)).rejects.toThrow(/shape bad/);
  });

  it("rejects an unknown model before counting tokens", async () => {
    const client = new FakeClient();
    await expect(callModel(input({ model: "claude-nope-9" }), client)).rejects.toThrow(
      /unknown model/,
    );
    expect(client.countParams).toBeUndefined();
    expect(client.streamCalls).toBe(0);
  });
});

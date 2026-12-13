import Anthropic from "@anthropic-ai/sdk";
import { PRICES_PER_MTOK } from "./pipeline-contract.ts";

export type ModelEffort = "low" | "medium" | "high" | "xhigh" | "max";

export interface ModelCallInput<T> {
  model: string;
  system: string;
  content: Anthropic.ContentBlockParam[];
  schema: Record<string, unknown>;
  validate: (value: unknown) => T;
  maxTokens: number;
  capUsd: number;
  effort?: ModelEffort;
}

export interface ModelCallResult<T> {
  value: T;
  costUsd: number;
  inputTokens: number;
  outputTokens: number;
  model: string;
}

export class SpendCapError extends Error {
  override readonly name = "SpendCapError";
}

export class ModelRefusalError extends Error {
  override readonly name = "ModelRefusalError";
  readonly category: string | null;

  constructor(message: string, category: string | null = null) {
    super(message);
    this.category = category;
  }
}

export interface CountTokensParamsLike {
  model: string;
  system: string;
  messages: { role: "user"; content: Anthropic.ContentBlockParam[] }[];
}

export interface StreamParamsLike {
  model: string;
  max_tokens: number;
  system: string;
  messages: { role: "user"; content: Anthropic.ContentBlockParam[] }[];
  output_config: {
    effort: ModelEffort;
    format: { type: "json_schema"; schema: Record<string, unknown> };
  };
  betas: ["server-side-fallback-2026-07-01"];
  fallbacks: "default";
}

export interface FinalMessageLike {
  content: readonly { readonly type: string; readonly text?: string }[];
  model?: string;
  stop_reason?: string | null;
  stop_details?: { readonly category: string | null } | null;
  usage?: { readonly input_tokens: number; readonly output_tokens: number };
}

export interface StreamLike {
  finalMessage(): Promise<FinalMessageLike>;
}

export interface ClientLike {
  messages: {
    countTokens(params: CountTokensParamsLike): Promise<{ input_tokens: number }>;
  };
  beta: {
    messages: {
      stream(params: StreamParamsLike): StreamLike;
    };
  };
}

function priceFor(model: string): { input: number; output: number } {
  const price = PRICES_PER_MTOK[model];
  if (!price) throw new Error(`unknown model "${model}": no price configured in PRICES_PER_MTOK`);
  return price;
}

export async function callModel<T>(
  input: ModelCallInput<T>,
  client?: ClientLike,
): Promise<ModelCallResult<T>> {
  const price = priceFor(input.model);
  const resolvedClient: ClientLike = client ?? new Anthropic();
  const messages = [{ role: "user" as const, content: input.content }];
  const counted = await resolvedClient.messages.countTokens({
    model: input.model,
    system: input.system,
    messages,
  });
  const worstCaseUsd =
    (counted.input_tokens / 1_000_000) * price.input + (input.maxTokens / 1_000_000) * price.output;
  if (worstCaseUsd > input.capUsd) {
    throw new SpendCapError(
      `worst-case spend $${worstCaseUsd.toFixed(4)} for model ${input.model} exceeds cap $${input.capUsd}; not calling the model`,
    );
  }
  const finalMessage = await resolvedClient.beta.messages
    .stream({
      model: input.model,
      max_tokens: input.maxTokens,
      system: input.system,
      messages,
      output_config: {
        effort: input.effort ?? "high",
        format: { type: "json_schema", schema: input.schema },
      },
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
    })
    .finalMessage();
  if (finalMessage.stop_reason === "refusal") {
    const category = finalMessage.stop_details?.category ?? null;
    throw new ModelRefusalError(
      `model ${input.model} refused the request (category: ${category ?? "unknown"})`,
      category,
    );
  }
  if (finalMessage.stop_reason === "max_tokens") {
    throw new Error(
      `model ${input.model} output was cut off (stop_reason=max_tokens after ${input.maxTokens} tokens); raise maxTokens`,
    );
  }
  const text = finalMessage.content
    .filter((block) => block.type === "text" && typeof block.text === "string")
    .map((block) => block.text ?? "")
    .join("");
  let parsed: unknown;
  try {
    parsed = JSON.parse(text) as unknown;
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    throw new Error(`model ${input.model} returned invalid JSON: ${detail}`, { cause: error });
  }
  const value = input.validate(parsed);
  const inputTokens = finalMessage.usage?.input_tokens ?? counted.input_tokens;
  const outputTokens = finalMessage.usage?.output_tokens ?? 0;
  const costUsd =
    (inputTokens / 1_000_000) * price.input + (outputTokens / 1_000_000) * price.output;
  console.log(
    `[model-call] model=${input.model} inputTokens=${inputTokens} outputTokens=${outputTokens} costUsd=${costUsd.toFixed(6)}`,
  );
  return {
    value,
    costUsd,
    inputTokens,
    outputTokens,
    model: finalMessage.model ?? input.model,
  };
}

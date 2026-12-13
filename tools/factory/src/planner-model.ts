import {
  callModel,
  type ModelCallInput,
  type ModelCallResult,
  type RunCodex,
} from "./model-call.ts";
import { CAPS, MODELS } from "./pipeline-contract.ts";
import { PLANNER_SCHEMA, validatePlanShape, type PlannerPlan } from "./planner-prompt.ts";

export type CallModelFn = <T>(
  input: ModelCallInput<T>,
  run?: RunCodex,
) => Promise<ModelCallResult<T>>;

/**
 * Binds the Planner model call: Codex via callModel, Planner model, contract caps,
 * and the App token plus private key guarded so a leak in the answer is refused.
 */
export function createPlannerModelCall(options: {
  secretsToGuard: string[];
  callModelFn?: CallModelFn;
}): (prompt: string) => Promise<PlannerPlan> {
  const run = options.callModelFn ?? callModel;
  return async (prompt: string): Promise<PlannerPlan> => {
    const result = await run({
      model: MODELS.planner,
      prompt,
      schema: PLANNER_SCHEMA,
      validate: validatePlanShape,
      timeoutMinutes: CAPS.plannerCallMinutes,
      secretsToGuard: options.secretsToGuard,
    });
    return result.value;
  };
}

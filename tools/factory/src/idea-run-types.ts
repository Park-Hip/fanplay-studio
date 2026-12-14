/** Shared shapes of one lượt (idea run): the state machine, its executor and the end-of-run comment. */

export type IdeaRunStatus = "passed" | "failed" | "out-of-scope";

export type IdeaRunStage =
  | "preflight"
  | "plan"
  | "scaffold"
  | "build"
  | "verify"
  | "critique"
  | "deliver"
  | "publish"
  | "done";

export type AgentRole = "planner" | "builder" | "critic";

/** Who has to act on a failure: a role whose output was wrong, or the factory itself. */
export type FailureOwner = AgentRole | "infra";

export interface CritiqueFinding {
  owner: "planner" | "builder";
  problem: string;
  evidence: string;
}

export interface Critique {
  verdict: "pass" | "fix";
  summary: string;
  scores: { brief: number; mechanics: number; layout: number; text: number };
  findings: CritiqueFinding[];
}

export interface AgentCallRecord {
  role: AgentRole;
  ok: boolean;
  durationMs: number;
  subtype?: string;
}

export interface IdeaRunResult {
  status: IdeaRunStatus;
  stage: IdeaRunStage;
  issue: number;
  slug?: string;
  title?: string;
  reason?: string;
  owner?: FailureOwner;
  branch?: string;
  base?: string;
  sha?: string;
  prUrl?: string;
  prNumber?: number;
  playtestUrl?: string;
  repairRounds: number;
  verifyAttempts: number;
  agentCalls: AgentCallRecord[];
  /** Findings still open when the run stopped, or the last Critic findings on a pass. */
  openFindings: CritiqueFinding[];
  critiqueSummary?: string;
  totalDurationMs: number;
}

/** First line of every end-of-run comment, so tools can find it on the idea issue. */
export const IDEA_RUN_MARKER = "<!-- fanplay:notify kind=luot -->";

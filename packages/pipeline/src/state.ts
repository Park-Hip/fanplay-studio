import { appendFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import type { GamePaths } from "./paths.ts";

type Phase = "startup" | "design" | "implement" | "verify" | "critic" | "repair" | "done";

/** Breadcrumbs, not proof: state says where a run is; reports and digests say what it proved. */
interface RunState {
  runId: string;
  slug: string;
  issue: number | undefined;
  phase: Phase;
  round: number;
  status: "running" | "PASS" | "FAIL" | "BLOCKED";
  buildDigest: string | undefined;
  verifyRunId: string | undefined;
  updatedAt: string;
}

/** Writes `.playtest/state.json` and appends every event to `.playtest/audit.jsonl`. */
export class Journal {
  readonly state: RunState;
  private readonly paths: GamePaths;
  private readonly log: (line: string) => void;

  constructor(paths: GamePaths, initial: Omit<RunState, "updatedAt">, log: (line: string) => void) {
    this.paths = paths;
    this.state = { ...initial, updatedAt: new Date().toISOString() };
    this.log = log;
  }

  async event(name: string, detail: Record<string, unknown> = {}): Promise<void> {
    const at = new Date().toISOString();
    this.log(
      `[${this.state.phase}${this.state.round > 0 ? ` r${String(this.state.round)}` : ""}] ${name}${
        typeof detail.message === "string" ? `: ${detail.message}` : ""
      }`,
    );
    await mkdir(path.dirname(this.paths.audit), { recursive: true });
    await appendFile(
      this.paths.audit,
      `${JSON.stringify({ at, phase: this.state.phase, round: this.state.round, event: name, ...detail })}\n`,
    );
  }

  async update(change: Partial<Omit<RunState, "updatedAt">>): Promise<void> {
    Object.assign(this.state, change, { updatedAt: new Date().toISOString() });
    await mkdir(path.dirname(this.paths.state), { recursive: true });
    await writeFile(this.paths.state, `${JSON.stringify(this.state, null, 2)}\n`);
  }
}

/**
 * Who fixes a problem. Like GCA's gate metadata, the owner routes repair work and never changes
 * pass or fail: `infra` problems stop the run instead of spending a repair round on the game.
 */
type Owner = "design" | "implement" | "infra";

export interface Issue {
  /** Where the problem was found: a verify step, a gate, the critic or an agent's own report. */
  source: string;
  owner: Owner;
  message: string;
  /** Evidence a fixer can open, relative to the game directory. */
  evidence?: string[] | undefined;
}

export function issue(source: string, owner: Owner, message: string, evidence?: string[]): Issue {
  return evidence && evidence.length > 0
    ? { source, owner, message, evidence }
    : { source, owner, message };
}

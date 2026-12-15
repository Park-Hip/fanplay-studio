type Owner = "design" | "implement" | "infra";

export interface Issue {
  source: string;
  owner: Owner;
  message: string;

  evidence?: string[] | undefined;
}

export function issue(source: string, owner: Owner, message: string, evidence?: string[]): Issue {
  return evidence && evidence.length > 0
    ? { source, owner, message, evidence }
    : { source, owner, message };
}

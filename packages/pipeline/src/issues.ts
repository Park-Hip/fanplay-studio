export type Owner = "assets" | "design" | "implement" | "infra";

export interface Issue {
  source: string;
  owner: Owner;
  message: string;

  evidence?: string[] | undefined;
  assetIds?: string[] | undefined;
}

export function issue(
  source: string,
  owner: Owner,
  message: string,
  evidence?: string[],
  assetIds?: string[],
): Issue {
  return {
    source,
    owner,
    message,
    ...(evidence && evidence.length > 0 ? { evidence } : {}),
    ...(assetIds && assetIds.length > 0 ? { assetIds } : {}),
  };
}

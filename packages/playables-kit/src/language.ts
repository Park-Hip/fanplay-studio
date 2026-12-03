/**
 * Picks the best supported language for a BCP-47 tag reported by `ytgame.system.getLanguage()`.
 *
 * Matching is case-insensitive: an exact tag wins, then the same primary language
 * ("vi-VN" matches "vi"), then the first supported language.
 */
export function resolveLanguage<L extends string>(
  requested: string,
  supported: readonly [L, ...L[]],
): L {
  const normalized = requested.trim().toLowerCase();
  const exact = supported.find((tag) => tag.toLowerCase() === normalized);
  if (exact) return exact;
  const primary = normalized.split("-")[0];
  const samePrimary = supported.find((tag) => tag.toLowerCase().split("-")[0] === primary);
  return samePrimary ?? supported[0];
}

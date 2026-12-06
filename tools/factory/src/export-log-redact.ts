export interface RedactOptions {
  operatorNames?: readonly string[] | undefined;
}

export interface RedactionResult {
  text: string;
  replacements: number;
}

export interface RedactionLeak {
  kind: "ip" | "token" | "path" | "email";
  sample: string;
}

const IPV4_OCTET = "(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)";
const IPV4_CORE = `(?:${IPV4_OCTET}\\.){3}${IPV4_OCTET}`;
const IPV4_DASH_CORE = `(?:${IPV4_OCTET}-){3}${IPV4_OCTET}`;

const SSLIP_RE = new RegExp(
  `\\b([A-Za-z0-9-]+\\.)?(?:${IPV4_CORE}|${IPV4_DASH_CORE})\\.(sslip|nip)\\.io\\b`,
  "gi",
);
const IPV4_MAPPED_V6_RE = new RegExp(`(?<![0-9A-Za-z_:])::(?:ffff:)?${IPV4_CORE}(?![.\\d])`, "gi");
const IPV4_RE = new RegExp(`(?<![.\\d])${IPV4_CORE}(?![.\\d])`, "g");

const H16 = "[0-9a-fA-F]{1,4}";
const IPV6_ALT = [
  `(?:${H16}:){7}${H16}`,
  `(?:${H16}:){1,6}:${H16}`,
  `(?:${H16}:){1,5}(?::${H16}){1,2}`,
  `(?:${H16}:){1,4}(?::${H16}){1,3}`,
  `(?:${H16}:){1,3}(?::${H16}){1,4}`,
  `(?:${H16}:){1,2}(?::${H16}){1,5}`,
  `${H16}:(?::${H16}){1,6}`,
  `:(?::${H16}){1,7}`,
  `(?:${H16}:){1,7}:(?=[^0-9A-Za-z_:]|$)`,
].join("|");
const IPV6_RE = new RegExp(`(?<![0-9A-Za-z_:])(?:${IPV6_ALT})(?![0-9A-Za-z_:])`, "g");

const URL_CREDENTIALS_RE = /(https?:\/\/)[^/\s:@]+:[^/\s@]+@/gi;
const TOKEN_PREFIX_RE =
  /\b(?:gh[opusr]_[A-Za-z0-9_]{8,}|github_pat_[A-Za-z0-9_]{8,}|sk-[A-Za-z0-9_-]{8,}|xox[baprs]-[A-Za-z0-9-]{8,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{20,}|hf_[A-Za-z0-9]{16,})\b/g;
const AUTH_SCHEME_WORD = ["Bea", "rer"].join("");
const TOKEN_BODY_CLASS = "[A-Za-z0-9._~+/=-]{8,}";
const BEARER_RE = new RegExp(`\\b(${AUTH_SCHEME_WORD}\\s+)(?!<token>)${TOKEN_BODY_CLASS}`, "gi");
const SECRET_ENV_NAMES = [
  "GITHUB_TOKEN",
  "GH_TOKEN",
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "DEEPSEEK_API_KEY",
  "API_KEY",
  "SECRET_KEY",
  "ACCESS_TOKEN",
  "PASSWORD",
].join("|");
const SECRET_ASSIGN_RE = new RegExp(
  `\\b(${SECRET_ENV_NAMES})(\\s*[:=]\\s*)(?!<token>)(?:"[^"]*"|'[^']*'|[^\\s;"'\`,)]+)`,
  "gi",
);

const EMAIL_RE = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

const POSIX_WORKTREE_RE =
  /(?:\/(?:srv|home|opt|Users)\/[^\s"'`:;,<>|*?()[\]{}]*?)?\/worktrees\/(chief|builder|review(?:er)?)\b/gi;
const WIN_WORKTREE_RE =
  /[A-Za-z]:(?:\\\\|\\|\/)(?:Users|srv|opt)(?:\\\\|\\|\/)[^\s"'`:;,<>|*?()[\]{}]*?(?:\\\\|\\|\/)worktrees(?:\\\\|\\|\/)(chief|builder|review(?:er)?)\b/gi;
const TMP_COMMANDCODE_RE = /\/tmp\/commandcode[^\s"'`:;,<>|*?()[\]{}]*/g;
const SRV_WORKTREES_RE = /\/srv\/[^/\s"'`:;,<>|*?()[\]{}]+\/worktrees\b/g;
const SRV_FANPLAY_RE = /\/srv\/fanplay\b/g;
const SRV_OTHER_RE = /\/srv\/[^/\s"'`:;,<>|*?()[\]{}]+/g;
const HOME_POSIX_RE = /\/(?:home|Users)\/[^/\s"'`:;,<>|*?()[\]{}]+/g;
const OPT_POSIX_RE = /\/opt\/[^/\s"'`:;,<>|*?()[\]{}]+/g;
const WIN_USERS_RE = /[A-Za-z]:(?:\\\\|\\|\/)Users(?:\\\\|\\|\/)[^\\/\s"'`:;,<>|*?()[\]{}]+/gi;

const RAW_PATH_LEAK_RE =
  /(?:\/(?:home|srv|opt|Users)\/|[A-Za-z]:(?:\\\\|\\|\/)Users(?:\\\\|\\|\/))/;

function escapeRegExp(literal: string): string {
  return literal.replaceAll(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeWorktreeRole(raw: string): string {
  const lower = raw.toLowerCase();
  if (lower.startsWith("review")) return "review";
  if (lower === "chief" || lower === "builder") return lower;
  return lower;
}

export function redactLogText(input: string, options: RedactOptions = {}): RedactionResult {
  let replacements = 0;
  const sub = (
    text: string,
    re: RegExp,
    replacer: (...args: (string | undefined)[]) => string,
  ): string =>
    text.replace(re, (...args: unknown[]) => {
      replacements += 1;
      return replacer(...args.map((a) => (typeof a === "string" ? a : undefined)));
    });

  let out = input;
  out = sub(out, URL_CREDENTIALS_RE, (_m, scheme) => `${scheme ?? "https://"}<token>@`);
  out = sub(out, TOKEN_PREFIX_RE, () => "<token>");
  out = sub(out, BEARER_RE, (_m, prefix) => `${prefix ?? "Bearer "}<token>`);
  out = sub(out, SECRET_ASSIGN_RE, (_m, key, sep) => `${key ?? ""}${sep ?? "="}<token>`);

  out = sub(
    out,
    SSLIP_RE,
    (_m, prefix, domain) => `${prefix ?? ""}<vps-ip>.${domain ?? "sslip"}.io`,
  );
  out = sub(out, IPV4_MAPPED_V6_RE, () => "<ipv6>");
  out = sub(out, IPV6_RE, () => "<ipv6>");
  out = sub(out, IPV4_RE, () => "<ip>");

  out = sub(out, EMAIL_RE, () => "<email>");

  out = sub(
    out,
    POSIX_WORKTREE_RE,
    (_m, role) => `<worktree:${normalizeWorktreeRole(role ?? "")}>`,
  );
  out = sub(out, WIN_WORKTREE_RE, (_m, role) => `<worktree:${normalizeWorktreeRole(role ?? "")}>`);
  out = sub(out, TMP_COMMANDCODE_RE, () => "<tmp:commandcode>");
  out = sub(out, SRV_WORKTREES_RE, () => "<worktrees>");
  out = sub(out, SRV_FANPLAY_RE, () => "<fanplay>");
  out = sub(out, SRV_OTHER_RE, () => "<srv>");
  out = sub(out, HOME_POSIX_RE, () => "<home>");
  out = sub(out, OPT_POSIX_RE, () => "<opt>");
  out = sub(out, WIN_USERS_RE, () => "<home>");

  for (const name of options.operatorNames ?? []) {
    const trimmed = name.trim();
    if (trimmed.length < 2) continue;
    const re = new RegExp(`\\b${escapeRegExp(trimmed)}\\b`, "g");
    out = sub(out, re, () => "<operator>");
  }

  return { text: out, replacements };
}

export function redactJsonValue(
  value: unknown,
  options: RedactOptions = {},
): { value: unknown; replacements: number } {
  if (typeof value === "string") {
    const res = redactLogText(value, options);
    return { value: res.text, replacements: res.replacements };
  }
  if (Array.isArray(value)) {
    let replacements = 0;
    const arr = value.map((item) => {
      const res = redactJsonValue(item, options);
      replacements += res.replacements;
      return res.value;
    });
    return { value: arr, replacements };
  }
  if (typeof value === "object" && value !== null) {
    let replacements = 0;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const res = redactJsonValue(v, options);
      replacements += res.replacements;
      out[k] = res.value;
    }
    return { value: out, replacements };
  }
  return { value, replacements: 0 };
}

export function findRedactionLeaks(content: string): RedactionLeak[] {
  const leaks: RedactionLeak[] = [];
  const check = (kind: RedactionLeak["kind"], re: RegExp) => {
    const cloned = new RegExp(re.source, re.flags.replace("g", ""));
    const match = cloned.exec(content);
    if (match?.[0]) leaks.push({ kind, sample: match[0].slice(0, 80) });
  };
  check("token", TOKEN_PREFIX_RE);
  check("token", BEARER_RE);
  check("token", URL_CREDENTIALS_RE);
  check("ip", IPV4_MAPPED_V6_RE);
  check("ip", IPV6_RE);
  check("ip", IPV4_RE);
  check("path", RAW_PATH_LEAK_RE);
  check("email", EMAIL_RE);
  return leaks;
}

export function assertNoRedactionLeaks(content: string, label: string): void {
  const leaks = findRedactionLeaks(content);
  if (leaks.length === 0) return;
  const detail = leaks.map((l) => `${l.kind} ("${l.sample}")`).join(", ");
  throw new Error(`Redaction verification failed for ${label}: ${detail}`);
}

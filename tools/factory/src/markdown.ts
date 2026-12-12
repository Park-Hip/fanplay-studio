import path from "node:path";

/** Shared Markdown reading for `docs-check`: prose without code, links, sections and anchors. */

export interface MarkdownLink {
  /** The link target as written, such as `../raw/a.md#mục`. */
  target: string;
  /** Repo-relative POSIX path the target resolves to; the linking file itself for `#anchor`. */
  resolved: string;
  /** Decoded anchor without `#`, or `""`. */
  anchor: string;
  /** True for `#anchor` links to the same file. */
  sameFile: boolean;
}

export interface MarkdownSection {
  title: string;
  lines: string[];
}

const LINK_PATTERN = /\]\(([^)\s]+)\)/g;
const FENCE = /^\s*(```|~~~)/;

/** Text outside fenced code blocks and inline code, so examples are not treated as links. */
export function proseOf(text: string): string {
  let inFence = false;
  return text
    .split("\n")
    .map((line) => {
      if (FENCE.test(line)) {
        inFence = !inFence;
        return "";
      }
      return inFence ? "" : line.replace(/`[^`]*`/g, "``");
    })
    .join("\n");
}

function decode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Relative links in the prose of `file`; URLs and template placeholders are left out. */
export function relativeLinks(file: string, text: string): MarkdownLink[] {
  const links: MarkdownLink[] = [];
  for (const match of proseOf(text).matchAll(LINK_PATTERN)) {
    const target = match[1] ?? "";
    if (/^(https?:|mailto:)/.test(target) || target.includes("{{")) continue;
    const hash = target.indexOf("#");
    const rawPath = hash === -1 ? target : target.slice(0, hash);
    const anchor = hash === -1 ? "" : decode(target.slice(hash + 1));
    const sameFile = rawPath === "";
    const resolved = sameFile
      ? file
      : path.posix.normalize(path.posix.join(path.posix.dirname(file), decode(rawPath)));
    links.push({ target, resolved, anchor, sameFile });
  }
  return links;
}

/** GitHub's heading anchor: link text kept, punctuation dropped, lowercase, spaces to hyphens. */
export function githubSlug(heading: string): string {
  return heading
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, "")
    .replace(/ /g, "-");
}

/** Every anchor GitHub generates for the headings of `text`, with `-1`, `-2` for repeats. */
export function headingAnchors(text: string): Set<string> {
  const anchors = new Set<string>();
  const seen = new Map<string, number>();
  let inFence = false;
  for (const line of text.split("\n")) {
    if (FENCE.test(line)) {
      inFence = !inFence;
      continue;
    }
    const match = inFence ? null : /^#{1,6}\s+(.+?)\s*$/.exec(line);
    if (match === null) continue;
    const base = githubSlug(match[1] ?? "");
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    anchors.add(count === 0 ? base : `${base}-${String(count)}`);
  }
  return anchors;
}

/** Sections that open with `marker` (such as `## `), each with its lines up to the next one. */
export function sectionsOf(text: string, marker: string): MarkdownSection[] {
  const sections: MarkdownSection[] = [];
  let current: MarkdownSection | undefined;
  let inFence = false;
  const level = marker.trim().length;
  for (const line of text.split("\n")) {
    if (FENCE.test(line)) inFence = !inFence;
    const heading = inFence ? null : /^(#{1,6})\s+(.+?)\s*$/.exec(line);
    if (heading !== null && (heading[1] ?? "").length <= level) {
      current =
        (heading[1] ?? "").length === level ? { title: heading[2] ?? "", lines: [] } : undefined;
      if (current !== undefined) sections.push(current);
      continue;
    }
    current?.lines.push(line);
  }
  return sections;
}

/** The section titles without a leading number such as `2. `. */
export function sectionTitles(text: string, marker: string): string[] {
  return sectionsOf(text, marker).map((section) => section.title.replace(/^\d+\.\s+/, ""));
}

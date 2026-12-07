export interface HeroHeadlineSegment {
  key: string;
  text: string;
  highlighted: boolean;
}

const HIGHLIGHT_SEGMENT_REGEX = /\*([^*]+)\*/g;

/**
 * Splits a single hero headline string into plain and emphasized (`*word*`) segments.
 */
export function parseHeroHeadlineSegments(headline: string): HeroHeadlineSegment[] {
  if (!headline) return [];

  const segments: HeroHeadlineSegment[] = [];
  let lastIndex = 0;

  for (const match of headline.matchAll(HIGHLIGHT_SEGMENT_REGEX)) {
    const matchIndex = match.index ?? 0;
    if (matchIndex > lastIndex) {
      const plainText = headline.slice(lastIndex, matchIndex);
      segments.push({
        key: `plain-${lastIndex}-${plainText}`,
        text: plainText,
        highlighted: false,
      });
    }

    segments.push({
      key: `accent-${matchIndex}-${match[1]}`,
      text: match[1],
      highlighted: true,
    });

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < headline.length) {
    const trailingText = headline.slice(lastIndex);
    segments.push({
      key: `plain-${lastIndex}-${trailingText}`,
      text: trailingText,
      highlighted: false,
    });
  }

  return segments.length > 0
    ? segments
    : [{ key: `plain-0-${headline}`, text: headline, highlighted: false }];
}

/** Strips `*` highlight markers from the headline for plain-text attributes like `alt`. */
export function stripHeadlineHighlightMarkers(headline: string): string {
  return headline.replaceAll("*", "").trim();
}

/**
 * Migrates legacy 3-part hero titles (`titlePart1`, `titleHighlight`, `titlePart2`)
 * into a single headline string while preserving accent emphasis via `*...*`.
 */
export function mergeLegacyHeroTitle(
  titlePart1: unknown,
  titleHighlight: unknown,
  titlePart2: unknown,
): string {
  const part1 = typeof titlePart1 === "string" ? titlePart1.trim() : "";
  const highlight = typeof titleHighlight === "string" ? titleHighlight.trim() : "";
  const part2 = typeof titlePart2 === "string" ? titlePart2.trim() : "";

  return [part1, highlight ? `*${highlight}*` : "", part2].filter(Boolean).join(" ");
}

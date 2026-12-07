export const TESTIMONIAL_STATUSES = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
} as const;

export type TestimonialStatus = (typeof TESTIMONIAL_STATUSES)[keyof typeof TESTIMONIAL_STATUSES];

/**
 * Extracts a compact two-character monogram from a client's display name for avatar badges.
 */
export function extractTestimonialInitials(authorName: string): string {
  const words = authorName.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return "GS";
  }
  if (words.length === 1) {
    const firstWord = words[0] ?? "";
    return firstWord.slice(0, 2).toUpperCase();
  }
  const firstChar = words[0]?.[0] ?? "";
  const lastChar = words[words.length - 1]?.[0] ?? "";
  return `${firstChar}${lastChar}`.toUpperCase();
}

/**
 * Published (approved) testimonials require typing `HAPUS` before permanent deletion.
 * Pending review submissions can be rejected and removed without the safety keyword.
 */
export function requiresTestimonialDeleteKeyword(
  records: ReadonlyArray<{ status: string }>,
): boolean {
  return records.some((record) => record.status === TESTIMONIAL_STATUSES.APPROVED);
}

/**
 * Partitions mixed testimonial records into Pending Review and Approved groups.
 */
export function partitionTestimonialsByStatus<T extends { status: string }>(
  records: readonly T[],
): { pending: T[]; approved: T[] } {
  const pending: T[] = [];
  const approved: T[] = [];

  for (const record of records) {
    if (record.status === TESTIMONIAL_STATUSES.APPROVED) {
      approved.push(record);
    } else {
      pending.push(record);
    }
  }

  return { pending, approved };
}

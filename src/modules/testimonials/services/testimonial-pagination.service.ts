export const TESTIMONIAL_MOBILE_PAGE_SIZE = 2;
export const TESTIMONIAL_DESKTOP_PAGE_SIZE = 6;

/**
 * Splits testimonials into fixed-size pages so the storefront keeps at most
 * 2 vertical rows per viewport (2 cards per slide on mobile 1-col, 6 cards
 * per slide on desktop 3-col) and unlocks swipe mode cleanly on overflow.
 */
export function chunkTestimonialsIntoPages<T>(items: T[], pageSize: number): T[][] {
  if (items.length === 0 || pageSize <= 0) {
    return [];
  }

  const pages: T[][] = [];
  for (let index = 0; index < items.length; index += pageSize) {
    pages.push(items.slice(index, index + pageSize));
  }
  return pages;
}

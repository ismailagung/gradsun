import {
  DEFAULT_GALLERY_ITEMS,
  type GalleryPortfolioItem,
} from "../schemas/content-settings.schema";

/**
 * Resolves the latest gallery highlights for the storefront home showcase.
 * Gallery CMS prepends newly added items at order = 1, so sorting ascending
 * by `order` places the newest / highest-priority photos first.
 */
export function resolveRecentGalleryHighlights(
  items: GalleryPortfolioItem[] | undefined | null,
  limit = 6,
): GalleryPortfolioItem[] {
  if (limit <= 0) {
    return [];
  }

  const source = items && items.length > 0 ? items : DEFAULT_GALLERY_ITEMS;

  return [...source]
    .sort((a, b) => (a.order ?? Number.MAX_SAFE_INTEGER) - (b.order ?? Number.MAX_SAFE_INTEGER))
    .slice(0, limit);
}

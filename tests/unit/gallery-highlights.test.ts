import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_GALLERY_ITEMS,
  type GalleryPortfolioItem,
} from "@/modules/content/schemas/content-settings.schema";
import { resolveRecentGalleryHighlights } from "@/modules/content/services/gallery-highlights.service";

const ROOT = path.resolve(__dirname, "../..");

function createGalleryItem(
  overrides: Partial<GalleryPortfolioItem> & Pick<GalleryPortfolioItem, "id" | "title" | "order">,
): GalleryPortfolioItem {
  return {
    category: "Outdoor",
    description: "Outdoor graduation session.",
    imageUrl: `https://example.com/${overrides.id}.jpg`,
    aspectRatio: "portrait",
    ...overrides,
  };
}

describe("resolveRecentGalleryHighlights", () => {
  it("falls back to up to 6 default gallery items when gallery is empty or undefined", () => {
    expect(resolveRecentGalleryHighlights(undefined)).toEqual(DEFAULT_GALLERY_ITEMS.slice(0, 6));
    expect(resolveRecentGalleryHighlights([])).toEqual(DEFAULT_GALLERY_ITEMS.slice(0, 6));
  });

  it("sorts gallery items by order ascending and returns only the top 6 items", () => {
    const items: GalleryPortfolioItem[] = [
      createGalleryItem({ id: "g-7", title: "Oldest Item 7", order: 7 }),
      createGalleryItem({ id: "g-3", title: "Highlight 3", order: 3 }),
      createGalleryItem({ id: "g-1", title: "Newest Upload 1", order: 1 }),
      createGalleryItem({ id: "g-6", title: "Highlight 6", order: 6 }),
      createGalleryItem({ id: "g-2", title: "Newest Upload 2", order: 2 }),
      createGalleryItem({ id: "g-8", title: "Oldest Item 8", order: 8 }),
      createGalleryItem({ id: "g-4", title: "Highlight 4", order: 4 }),
      createGalleryItem({ id: "g-5", title: "Highlight 5", order: 5 }),
    ];

    const resolved = resolveRecentGalleryHighlights(items);

    expect(resolved).toHaveLength(6);
    expect(resolved.map((item) => item.id)).toEqual(["g-1", "g-2", "g-3", "g-4", "g-5", "g-6"]);
  });

  it("supports fewer than 6 items cleanly when gallery has small count", () => {
    const items: GalleryPortfolioItem[] = [
      createGalleryItem({ id: "g-2", title: "Second", order: 2 }),
      createGalleryItem({ id: "g-1", title: "First", order: 1 }),
    ];

    const resolved = resolveRecentGalleryHighlights(items);

    expect(resolved.map((item) => item.id)).toEqual(["g-1", "g-2"]);
  });

  it("does not mutate the input array", () => {
    const items: GalleryPortfolioItem[] = [
      createGalleryItem({ id: "g-2", title: "Second", order: 2 }),
      createGalleryItem({ id: "g-1", title: "First", order: 1 }),
    ];

    resolveRecentGalleryHighlights(items);

    expect(items.map((item) => item.id)).toEqual(["g-2", "g-1"]);
  });
});

describe("Home gallery highlights storefront and CMS wiring", () => {
  it("renders dynamic recent gallery highlights on the home page instead of static item1..item4 placeholders", () => {
    const homeSource = fs.readFileSync(path.join(ROOT, "src/app/page.tsx"), "utf8");

    expect(homeSource).toContain("resolveRecentGalleryHighlights");
    expect(homeSource).toContain("settings.gallery?.items");
    expect(homeSource).not.toContain('tPortfolio("item1Title")');
    expect(homeSource).not.toContain('tPortfolio("item4Title")');
  });

  it("revalidates home, gallery, and admin content paths after updating gallery content", () => {
    const actionSource = fs.readFileSync(
      path.join(ROOT, "src/modules/content/actions/update-gallery-content.action.ts"),
      "utf8",
    );

    expect(actionSource).toContain('revalidatePath("/")');
    expect(actionSource).toContain('revalidatePath("/gallery")');
    expect(actionSource).toContain('revalidatePath("/admin/content")');
  });

  it("passes live gallery items from admin content page to CmsHomeEditor preview", () => {
    const adminContentPage = fs.readFileSync(
      path.join(ROOT, "src/app/admin/content/page.tsx"),
      "utf8",
    );
    const homeEditorSource = fs.readFileSync(
      path.join(ROOT, "src/modules/content/components/cms-home-editor.tsx"),
      "utf8",
    );

    expect(adminContentPage).toContain("recentGalleryItems={content.gallery.items}");
    expect(homeEditorSource).toContain("resolveRecentGalleryHighlights");
    expect(homeEditorSource).toContain("recentGalleryItems");
  });

  it("renders dynamic justified gallery showcase on the dedicated gallery page", () => {
    const gallerySource = fs.readFileSync(path.join(ROOT, "src/app/gallery/page.tsx"), "utf8");
    const filterableSource = fs.readFileSync(
      path.join(ROOT, "src/modules/content/components/gallery-filterable-showcase.tsx"),
      "utf8",
    );
    const showcaseSource = fs.readFileSync(
      path.join(ROOT, "src/modules/content/components/gallery-justified-showcase.tsx"),
      "utf8",
    );

    expect(gallerySource).toContain("GalleryFilterableShowcase");
    expect(filterableSource).toContain("GalleryJustifiedShowcase");
    expect(gallerySource).not.toContain("aspect-[3/4]");
    expect(showcaseSource).toContain("computeJustifiedGalleryRows");
    expect(showcaseSource).toContain("rounded-2xl");
    expect(showcaseSource).not.toContain("rounded-t-[");
  });
});

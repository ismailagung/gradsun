import { describe, expect, it } from "vitest";
import {
  extractGalleryCategories,
  filterGalleryItemsByCategory,
} from "@/modules/content/components/gallery-filterable-showcase";
import type { GalleryPortfolioItem } from "@/modules/content/schemas/content-settings.schema";

describe("Public Gallery Category Filter (TDD)", () => {
  const sampleItems: GalleryPortfolioItem[] = [
    {
      id: "1",
      title: "Photo 1",
      category: "Solo",
      description: "Desc 1",
      imageUrl: "/1.jpg",
      aspectRatio: "portrait",
      order: 1,
    },
    {
      id: "2",
      title: "Photo 2",
      category: "Outdoor",
      description: "Desc 2",
      imageUrl: "/2.jpg",
      aspectRatio: "landscape",
      order: 2,
    },
    {
      id: "3",
      title: "Photo 3",
      category: "Solo",
      description: "Desc 3",
      imageUrl: "/3.jpg",
      aspectRatio: "portrait",
      order: 3,
    },
    {
      id: "4",
      title: "Photo 4",
      category: "",
      description: "Desc 4",
      imageUrl: "/4.jpg",
      aspectRatio: "square",
      order: 4,
    },
  ];

  it("extracts unique non-empty categories preserving order", () => {
    expect(extractGalleryCategories(sampleItems)).toEqual(["Solo", "Outdoor"]);
  });

  it("returns all items when activeCategory is ALL and filters matching items otherwise", () => {
    expect(filterGalleryItemsByCategory(sampleItems, "ALL")).toHaveLength(4);
    expect(filterGalleryItemsByCategory(sampleItems, "Solo").map((i) => i.id)).toEqual(["1", "3"]);
    expect(filterGalleryItemsByCategory(sampleItems, "Outdoor").map((i) => i.id)).toEqual(["2"]);
  });
});

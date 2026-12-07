import { describe, expect, it } from "vitest";
import type { GalleryPortfolioItem } from "@/modules/content/schemas/content-settings.schema";
import {
  computeJustifiedGalleryRows,
  resolveInitialGalleryItemRatio,
} from "@/modules/content/services/justified-gallery.service";

function createItem(
  id: string,
  aspectRatio: GalleryPortfolioItem["aspectRatio"] = "portrait",
): GalleryPortfolioItem {
  return {
    id,
    title: `Photo ${id}`,
    category: "Solo Graduation",
    description: "Editorial outdoor graduation portrait.",
    imageUrl: `https://example.com/${id}.jpg`,
    aspectRatio,
    order: 1,
  };
}

describe("resolveInitialGalleryItemRatio", () => {
  it("maps landscape, square, and portrait presets to sensible initial aspect ratios", () => {
    expect(resolveInitialGalleryItemRatio("landscape")).toBe(1.5);
    expect(resolveInitialGalleryItemRatio("square")).toBe(1);
    expect(resolveInitialGalleryItemRatio("portrait")).toBe(0.8);
  });
});

describe("computeJustifiedGalleryRows", () => {
  it("returns an empty array when items is empty", () => {
    expect(computeJustifiedGalleryRows([], {}, 1200)).toEqual([]);
  });

  it("packs 1 landscape and 2 portraits into one balanced full-width desktop row", () => {
    const items = [
      createItem("photo-wide", "landscape"),
      createItem("photo-tall-1", "portrait"),
      createItem("photo-tall-2", "portrait"),
    ];
    const ratios = {
      "photo-wide": 1.5,
      "photo-tall-1": 0.67,
      "photo-tall-2": 0.67,
    };

    const rows = computeJustifiedGalleryRows(items, ratios, 1216, {
      targetRowHeight: 360,
      gap: 20,
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].justified).toBe(true);
    expect(rows[0].entries.map((entry) => entry.item.id)).toEqual([
      "photo-wide",
      "photo-tall-1",
      "photo-tall-2",
    ]);
    // Height adjusts uniformly so the 3 cards span 100% of containerWidth
    expect(rows[0].rowHeight).toBeGreaterThan(360);
    expect(rows[0].rowHeight).toBeLessThan(460);
  });

  it("splits 8 mixed-ratio photos into balanced justified rows without oversized orphan tail", () => {
    const items = [
      createItem("1", "landscape"),
      createItem("2", "portrait"),
      createItem("3", "portrait"),
      createItem("4", "square"),
      createItem("5", "landscape"),
      createItem("6", "portrait"),
      createItem("7", "portrait"),
      createItem("8", "portrait"),
    ];
    const ratios: Record<string, number> = {
      "1": 1.5,
      "2": 0.75,
      "3": 0.75,
      "4": 1,
      "5": 1.6,
      "6": 0.75,
      "7": 0.75,
      "8": 0.75,
    };

    const rows = computeJustifiedGalleryRows(items, ratios, 1200, {
      targetRowHeight: 340,
      gap: 20,
    });

    expect(rows.length).toBeGreaterThanOrEqual(2);
    expect(rows.flatMap((row) => row.entries.map((entry) => entry.item.id))).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
    ]);
    for (const row of rows) {
      expect(row.rowHeight).toBeLessThanOrEqual(480);
    }
  });

  it("caps incomplete lone portrait row height so a single card does not stretch vertically", () => {
    const items = [createItem("solo-1", "portrait")];
    const rows = computeJustifiedGalleryRows(items, { "solo-1": 0.67 }, 1200, {
      targetRowHeight: 360,
      gap: 20,
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].justified).toBe(false);
    expect(rows[0].rowHeight).toBeLessThanOrEqual(420);
  });

  it("stacks items cleanly one per row on narrow mobile viewports", () => {
    const items = [createItem("1", "landscape"), createItem("2", "portrait")];
    const rows = computeJustifiedGalleryRows(items, { "1": 1.5, "2": 0.67 }, 375, {
      targetRowHeight: 340,
      gap: 16,
    });

    expect(rows).toHaveLength(2);
    expect(rows.every((row) => row.entries.length === 1 && !row.justified)).toBe(true);
  });
});

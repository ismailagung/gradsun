"use client";

import { Filter } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/common/components/ui/button";
import type { GalleryPortfolioItem } from "../schemas/content-settings.schema";
import { GalleryJustifiedShowcase } from "./gallery-justified-showcase";

interface GalleryFilterableShowcaseProps {
  items: GalleryPortfolioItem[];
  allLabel: string;
}

export function extractGalleryCategories(items: GalleryPortfolioItem[]): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];

  for (const item of items) {
    const trimmed = item.category?.trim();
    if (trimmed && !seen.has(trimmed)) {
      seen.add(trimmed);
      categories.push(trimmed);
    }
  }

  return categories;
}

export function filterGalleryItemsByCategory(
  items: GalleryPortfolioItem[],
  activeCategory: string,
): GalleryPortfolioItem[] {
  if (activeCategory === "ALL") {
    return items;
  }
  return items.filter((item) => item.category?.trim() === activeCategory);
}

export function GalleryFilterableShowcase({ items, allLabel }: GalleryFilterableShowcaseProps) {
  const [activeCategory, setActiveCategory] = useState<string>("ALL");

  const categories = useMemo(() => extractGalleryCategories(items), [items]);
  const filteredItems = useMemo(
    () => filterGalleryItemsByCategory(items, activeCategory),
    [items, activeCategory],
  );

  return (
    <>
      <div className="py-5 sm:py-8 flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant={activeCategory === "ALL" ? "default" : "outline"}
          size="default"
          onClick={() => setActiveCategory("ALL")}
          aria-pressed={activeCategory === "ALL"}
          className="rounded-full px-4 text-xs shadow-xs"
        >
          <Filter className="size-3" />
          <span>{allLabel}</span>
        </Button>

        {categories.map((category) => {
          const isActive = activeCategory === category;
          return (
            <Button
              key={category}
              type="button"
              variant={isActive ? "default" : "outline"}
              size="default"
              onClick={() => setActiveCategory(category)}
              aria-pressed={isActive}
              className="rounded-full px-4 text-xs border-border"
            >
              <span>{category}</span>
            </Button>
          );
        })}
      </div>

      <GalleryJustifiedShowcase items={filteredItems} />
    </>
  );
}

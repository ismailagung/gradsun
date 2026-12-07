import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildLoopingSlideEntries,
  getRealIndexFromVirtual,
  normalizeLoopVirtualIndex,
} from "@/modules/content/services/looping-gallery.service";
import {
  clampCarouselIndex,
  computeSwipeDragOffset,
  resolveSingleStepSwipeIndex,
} from "@/modules/content/services/mobile-swipe-carousel.service";

const ROOT = path.resolve(__dirname, "../..");

describe("Mobile single-step swipe carousel logic", () => {
  describe("clampCarouselIndex", () => {
    it("bounds indices within valid item range", () => {
      expect(clampCarouselIndex(-2, 6)).toBe(0);
      expect(clampCarouselIndex(99, 6)).toBe(5);
      expect(clampCarouselIndex(3, 6)).toBe(3);
      expect(clampCarouselIndex(2, 0)).toBe(0);
    });
  });

  describe("resolveSingleStepSwipeIndex", () => {
    it("advances strictly one card on either a light or heavy swipe left", () => {
      const lightSwipe = resolveSingleStepSwipeIndex({
        currentIndex: 1,
        totalItems: 6,
        deltaX: -24,
        deltaY: 4,
      });
      const heavySwipe = resolveSingleStepSwipeIndex({
        currentIndex: 1,
        totalItems: 6,
        deltaX: -480,
        deltaY: 15,
      });

      expect(lightSwipe).toBe(2);
      expect(heavySwipe).toBe(2);
    });

    it("steps back strictly one card on either a light or heavy swipe right", () => {
      const lightSwipe = resolveSingleStepSwipeIndex({
        currentIndex: 4,
        totalItems: 6,
        deltaX: 24,
        deltaY: 2,
      });
      const heavySwipe = resolveSingleStepSwipeIndex({
        currentIndex: 4,
        totalItems: 6,
        deltaX: 500,
        deltaY: 10,
      });

      expect(lightSwipe).toBe(3);
      expect(heavySwipe).toBe(3);
    });

    it("ignores micro taps below threshold and vertical page scrolls", () => {
      const microTap = resolveSingleStepSwipeIndex({
        currentIndex: 2,
        totalItems: 6,
        deltaX: -12,
        deltaY: 0,
      });
      const verticalScroll = resolveSingleStepSwipeIndex({
        currentIndex: 2,
        totalItems: 6,
        deltaX: -40,
        deltaY: 85,
      });

      expect(microTap).toBe(2);
      expect(verticalScroll).toBe(2);
    });

    it("stays within first and last boundaries cleanly", () => {
      expect(
        resolveSingleStepSwipeIndex({
          currentIndex: 0,
          totalItems: 4,
          deltaX: 180,
          deltaY: 0,
        }),
      ).toBe(0);
      expect(
        resolveSingleStepSwipeIndex({
          currentIndex: 3,
          totalItems: 4,
          deltaX: -180,
          deltaY: 0,
        }),
      ).toBe(3);
    });
  });

  describe("computeSwipeDragOffset", () => {
    it("dampens edge drag resistance past first/last card and bounds drag offset", () => {
      expect(computeSwipeDragOffset(100, 0, 6)).toBeLessThan(45);
      expect(computeSwipeDragOffset(-100, 5, 6)).toBeGreaterThan(-45);
      expect(computeSwipeDragOffset(-300, 2, 6)).toBeGreaterThanOrEqual(-120);
      expect(computeSwipeDragOffset(300, 2, 6)).toBeLessThanOrEqual(120);
    });
  });

  describe("Single-row infinite looping gallery logic", () => {
    it("builds a 3x cloned slide buffer for seamless multi-card desktop looping when 3+ photos exist", () => {
      const result = buildLoopingSlideEntries(["a", "b", "c", "d", "e", "f"]);

      expect(result.canLoopDesktop).toBe(true);
      expect(result.baseOffset).toBe(6);
      expect(result.cycleLength).toBe(6);
      expect(result.entries).toHaveLength(18);
      expect(result.entries[6]?.item).toBe("a");
      expect(result.entries[12]?.item).toBe("a");
    });

    it("normalizes boundary virtual indices back into the center cycle without visual jump", () => {
      expect(normalizeLoopVirtualIndex(12, 6)).toBe(6);
      expect(normalizeLoopVirtualIndex(13, 6)).toBe(7);
      expect(normalizeLoopVirtualIndex(5, 6)).toBe(11);
      expect(normalizeLoopVirtualIndex(0, 6)).toBe(6);
      expect(getRealIndexFromVirtual(5, 6, 6)).toBe(5);
      expect(getRealIndexFromVirtual(12, 6, 6)).toBe(0);
    });
  });

  describe("Home & Gallery wiring", () => {
    it("renders Selected Gallery as a single-row looping showcase and Packages as mobile swipe showcase while keeping Gallery vertical", () => {
      const homeSource = fs.readFileSync(path.join(ROOT, "src/app/page.tsx"), "utf8");
      const gallerySource = fs.readFileSync(path.join(ROOT, "src/app/gallery/page.tsx"), "utf8");

      expect(homeSource).toContain("<LoopingGalleryShowcase>");
      expect(homeSource).toContain("<MobileSwipeShowcase");
      expect(gallerySource).not.toContain("MobileSwipeShowcase");
      expect(gallerySource).not.toContain("LoopingGalleryShowcase");
    });
  });
});

import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  chunkTestimonialsIntoPages,
  TESTIMONIAL_DESKTOP_PAGE_SIZE,
  TESTIMONIAL_MOBILE_PAGE_SIZE,
} from "@/modules/testimonials/services/testimonial-pagination.service";

const ROOT = path.resolve(__dirname, "../..");

describe("Home Testimonials 2-Row Pagination (TDD)", () => {
  it("defines 2-row page sizes for mobile (2) and desktop 3-col grid (6)", () => {
    expect(TESTIMONIAL_MOBILE_PAGE_SIZE).toBe(2);
    expect(TESTIMONIAL_DESKTOP_PAGE_SIZE).toBe(6);
  });

  it("returns an empty array when there are no testimonials", () => {
    expect(chunkTestimonialsIntoPages([], TESTIMONIAL_MOBILE_PAGE_SIZE)).toEqual([]);
    expect(chunkTestimonialsIntoPages([], TESTIMONIAL_DESKTOP_PAGE_SIZE)).toEqual([]);
  });

  it("chunks testimonials into strictly at most 2 rows per page for mobile and desktop", () => {
    const items = Array.from({ length: 8 }, (_, index) => ({ id: `t-${index + 1}` }));

    const mobilePages = chunkTestimonialsIntoPages(items, TESTIMONIAL_MOBILE_PAGE_SIZE);
    expect(mobilePages).toHaveLength(4);
    expect(mobilePages.every((page) => page.length <= 2)).toBe(true);
    expect(mobilePages[0]?.map((i) => i.id)).toEqual(["t-1", "t-2"]);
    expect(mobilePages[3]?.map((i) => i.id)).toEqual(["t-7", "t-8"]);

    const desktopPages = chunkTestimonialsIntoPages(items, TESTIMONIAL_DESKTOP_PAGE_SIZE);
    expect(desktopPages).toHaveLength(2);
    expect(desktopPages[0]).toHaveLength(6);
    expect(desktopPages[1]).toHaveLength(2);
  });

  it("keeps single page when count fits within 2 rows cleanly", () => {
    const twoItems = [{ id: "t-1" }, { id: "t-2" }];
    expect(chunkTestimonialsIntoPages(twoItems, TESTIMONIAL_MOBILE_PAGE_SIZE)).toHaveLength(1);

    const sixItems = Array.from({ length: 6 }, (_, index) => ({ id: `t-${index + 1}` }));
    expect(chunkTestimonialsIntoPages(sixItems, TESTIMONIAL_DESKTOP_PAGE_SIZE)).toHaveLength(1);
  });

  it("wires HomeTestimonialsSection to SingleStepSwipeTrack with 2-row mobile and desktop page sizes", () => {
    const source = fs.readFileSync(
      path.join(ROOT, "src/modules/testimonials/components/home-testimonials-section.tsx"),
      "utf8",
    );

    expect(source).toContain("chunkTestimonialsIntoPages");
    expect(source).toContain("SingleStepSwipeTrack");
    expect(source).toContain("TESTIMONIAL_MOBILE_PAGE_SIZE");
    expect(source).toContain("TESTIMONIAL_DESKTOP_PAGE_SIZE");
  });
});

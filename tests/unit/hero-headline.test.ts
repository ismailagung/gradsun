import { describe, expect, it } from "vitest";
import { homeHeroSchema } from "@/modules/content/schemas/content-settings.schema";
import {
  mergeLegacyHeroTitle,
  parseHeroHeadlineSegments,
  stripHeadlineHighlightMarkers,
} from "@/modules/content/services/hero-headline.service";

describe("hero-headline.service & single-box homeHeroSchema", () => {
  describe("parseHeroHeadlineSegments", () => {
    it("parses plain text without markers as a single plain segment", () => {
      expect(parseHeroHeadlineSegments("Timeless Graduation Portraits.")).toMatchObject([
        { text: "Timeless Graduation Portraits.", highlighted: false },
      ]);
    });

    it("parses *asterisk* spans as highlighted segments while preserving surrounding spacing", () => {
      expect(
        parseHeroHeadlineSegments("Every *Milestone* Deserves to Be Remembered."),
      ).toMatchObject([
        { text: "Every ", highlighted: false },
        { text: "Milestone", highlighted: true },
        { text: " Deserves to Be Remembered.", highlighted: false },
      ]);
    });

    it("supports multiple highlighted phrases", () => {
      expect(parseHeroHeadlineSegments("*Capture* Your *Golden* Day")).toMatchObject([
        { text: "Capture", highlighted: true },
        { text: " Your ", highlighted: false },
        { text: "Golden", highlighted: true },
        { text: " Day", highlighted: false },
      ]);
    });
  });

  describe("stripHeadlineHighlightMarkers", () => {
    it("removes asterisk highlight markers for plain alt/meta attributes", () => {
      expect(stripHeadlineHighlightMarkers("Every *Milestone* Deserves to Be Remembered.")).toBe(
        "Every Milestone Deserves to Be Remembered.",
      );
    });
  });

  describe("mergeLegacyHeroTitle", () => {
    it("combines legacy 3-part headline fields into a single headline string", () => {
      expect(mergeLegacyHeroTitle("Every", "Milestone", "Deserves to Be Remembered.")).toBe(
        "Every *Milestone* Deserves to Be Remembered.",
      );
    });
  });

  describe("homeHeroSchema backward compatibility", () => {
    it("accepts a single headline string and rejects empty headlines", () => {
      const parsed = homeHeroSchema.parse({
        headline: "Cherish Your *Graduation* Day",
        subtitle: "Editorial portraits.",
        primaryCta: "Book Now",
        secondaryCta: "View Gallery",
        badgeTitle: "Class of 2025",
        heroImageUrl: "/logo-bg.jpg",
        polaroidImageUrl: "/logo-bg.jpg",
      });

      expect(parsed.headline).toBe("Cherish Your *Graduation* Day");
      expect(() =>
        homeHeroSchema.parse({
          headline: "   ",
          subtitle: "Editorial portraits.",
          primaryCta: "Book Now",
          secondaryCta: "View Gallery",
          badgeTitle: "Class of 2025",
          heroImageUrl: "/logo-bg.jpg",
          polaroidImageUrl: "/logo-bg.jpg",
        }),
      ).toThrow();
    });

    it("migrates legacy saved DB objects containing titlePart1/titleHighlight/titlePart2", () => {
      const legacyParsed = homeHeroSchema.parse({
        titlePart1: "Every",
        titleHighlight: "Milestone",
        titlePart2: "Deserves to Be Remembered.",
        subtitle: "Editorial portraits.",
        primaryCta: "Book Now",
        secondaryCta: "View Gallery",
        badgeTitle: "Class of 2025",
        heroImageUrl: "/logo-bg.jpg",
        polaroidImageUrl: "/logo-bg.jpg",
      });

      expect(legacyParsed.headline).toBe("Every *Milestone* Deserves to Be Remembered.");
      expect("titlePart1" in legacyParsed).toBe(false);
      expect("titleHighlight" in legacyParsed).toBe(false);
      expect("titlePart2" in legacyParsed).toBe(false);
    });
  });
});

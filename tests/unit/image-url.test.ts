import { describe, expect, it } from "vitest";
import {
  galleryPortfolioItemSchema,
  homeHeroSchema,
  packageCardPresentationSchema,
} from "@/modules/content/schemas/content-settings.schema";
import {
  extractGoogleDriveFileId,
  isGoogleDriveFolderUrl,
  isGoogleDriveImageUrl,
  isValidImagePreviewSrc,
  normalizeCmsImageUrl,
} from "@/modules/content/services/image-url.service";

describe("image-url.service (Google Drive & direct image URL support)", () => {
  describe("extractGoogleDriveFileId", () => {
    it("extracts ID from standard /file/d/<ID>/view share URL", () => {
      expect(
        extractGoogleDriveFileId(
          "https://drive.google.com/file/d/1AbCDefGhIjKlMnOpQrStUvWxYz123456/view?usp=sharing",
        ),
      ).toBe("1AbCDefGhIjKlMnOpQrStUvWxYz123456");
    });

    it("extracts ID from /file/d/<ID>/preview and /u/0/ paths", () => {
      expect(
        extractGoogleDriveFileId(
          "https://drive.google.com/u/0/file/d/1ZyXwVuTsRqPoNmLkJiHgFeDcBa654321/preview",
        ),
      ).toBe("1ZyXwVuTsRqPoNmLkJiHgFeDcBa654321");
    });

    it("extracts ID from open?id=, uc?id=, and thumbnail?id= query URLs", () => {
      expect(
        extractGoogleDriveFileId("https://drive.google.com/open?id=1AbCDefGhIjKlMnOpQrStUvWxYz"),
      ).toBe("1AbCDefGhIjKlMnOpQrStUvWxYz");
      expect(
        extractGoogleDriveFileId(
          "https://drive.google.com/uc?export=view&id=1AbCDefGhIjKlMnOpQrStUvWxYz",
        ),
      ).toBe("1AbCDefGhIjKlMnOpQrStUvWxYz");
      expect(
        extractGoogleDriveFileId(
          "https://drive.google.com/thumbnail?id=1AbCDefGhIjKlMnOpQrStUvWxYz&sz=w1600",
        ),
      ).toBe("1AbCDefGhIjKlMnOpQrStUvWxYz");
    });

    it("extracts ID from lh3.googleusercontent.com/d/<ID> URLs", () => {
      expect(
        extractGoogleDriveFileId(
          "https://lh3.googleusercontent.com/d/1AbCDefGhIjKlMnOpQrStUvWxYz=w1200",
        ),
      ).toBe("1AbCDefGhIjKlMnOpQrStUvWxYz");
    });

    it("returns null for folder URLs or non-Google-Drive URLs", () => {
      expect(
        extractGoogleDriveFileId(
          "https://drive.google.com/drive/folders/1AbCDefGhIjKlMnOpQrStUvWxYz?usp=sharing",
        ),
      ).toBeNull();
      expect(
        extractGoogleDriveFileId("https://images.unsplash.com/photo-1234567890?w=1200"),
      ).toBeNull();
    });
  });

  describe("normalizeCmsImageUrl", () => {
    it("converts Google Drive share links into a stable direct thumbnail endpoint", () => {
      expect(
        normalizeCmsImageUrl(
          "  https://drive.google.com/file/d/1AbCDefGhIjKlMnOpQrStUvWxYz123456/view?usp=drive_link  ",
        ),
      ).toBe("https://lh3.googleusercontent.com/d/1AbCDefGhIjKlMnOpQrStUvWxYz123456=w1600");
      expect(
        normalizeCmsImageUrl(
          "https://drive.google.com/thumbnail?id=1AbCDefGhIjKlMnOpQrStUvWxYz123456&sz=w1600",
        ),
      ).toBe("https://lh3.googleusercontent.com/d/1AbCDefGhIjKlMnOpQrStUvWxYz123456=w1600");
    });

    it("preserves non-Drive direct image URLs and relative local paths", () => {
      expect(normalizeCmsImageUrl(" https://i.imgur.com/example.webp ")).toBe(
        "https://i.imgur.com/example.webp",
      );
      expect(normalizeCmsImageUrl("/logo-bg.jpg")).toBe("/logo-bg.jpg");
    });

    it("returns empty string for whitespace-only input", () => {
      expect(normalizeCmsImageUrl("   ")).toBe("");
    });
  });

  describe("URL helpers & preview safety checks", () => {
    it("identifies Google Drive file URLs and folder URLs accurately", () => {
      expect(
        isGoogleDriveImageUrl("https://drive.google.com/thumbnail?id=1AbCDefGhIjKlMnOp&sz=w1600"),
      ).toBe(true);
      expect(isGoogleDriveImageUrl("https://cdn.example.com/photo.webp")).toBe(false);

      expect(
        isGoogleDriveFolderUrl(
          "https://drive.google.com/drive/u/0/folders/1AbCDefGhIjKlMnOpQrStUvWxYz",
        ),
      ).toBe(true);
      expect(isGoogleDriveFolderUrl("https://drive.google.com/file/d/1AbCDefGhIjKlMnOp/view")).toBe(
        false,
      );
    });

    it("validates whether src is safe to pass into next/image without throwing", () => {
      expect(isValidImagePreviewSrc("/logo-bg.jpg")).toBe(true);
      expect(
        isValidImagePreviewSrc("https://drive.google.com/thumbnail?id=1234567890&sz=w1600"),
      ).toBe(true);
      expect(isValidImagePreviewSrc("data:image/webp;base64,AAAA")).toBe(true);
      expect(isValidImagePreviewSrc("")).toBe(false);
      expect(isValidImagePreviewSrc("ht")).toBe(false);
      expect(isValidImagePreviewSrc("not-a-valid-url")).toBe(false);
    });
  });

  describe("CMS Zod schema normalization", () => {
    it("automatically normalizes Google Drive share URLs when parsing CMS schemas", () => {
      const card = packageCardPresentationSchema.parse({
        id: "c-1",
        packageId: "pkg-1",
        thumbnailUrl:
          "https://drive.google.com/file/d/1AbCDefGhIjKlMnOpQrStUvWxYz/view?usp=sharing",
        customFeatures: [],
        order: 1,
      });
      expect(card.thumbnailUrl).toBe(
        "https://lh3.googleusercontent.com/d/1AbCDefGhIjKlMnOpQrStUvWxYz=w1600",
      );

      const galleryItem = galleryPortfolioItemSchema.parse({
        id: "g-1",
        title: "Grad Portrait",
        category: "Solo",
        description: "Campus Editorial",
        imageUrl: "https://drive.google.com/open?id=1ZyXwVuTsRqPoNmLkJiHgFeDcBa",
      });
      expect(galleryItem.imageUrl).toBe(
        "https://lh3.googleusercontent.com/d/1ZyXwVuTsRqPoNmLkJiHgFeDcBa=w1600",
      );

      const hero = homeHeroSchema.parse({
        titlePart1: "Every",
        titleHighlight: "Milestone",
        titlePart2: "Preserved",
        subtitle: "Fine-art graduation photography.",
        primaryCta: "Book",
        secondaryCta: "Gallery",
        badgeTitle: "Besties",
        heroImageUrl: "https://drive.google.com/uc?export=view&id=1AbCDefGhIjKlMnOpQrStUvWxYz",
        polaroidImageUrl: "/logo-bg.jpg",
      });
      expect(hero.heroImageUrl).toBe(
        "https://lh3.googleusercontent.com/d/1AbCDefGhIjKlMnOpQrStUvWxYz=w1600",
      );
      expect(hero.polaroidImageUrl).toBe("/logo-bg.jpg");
    });
  });
});

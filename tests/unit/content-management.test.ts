import { describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/prisma/client", () => ({
  prisma: {
    siteSetting: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

vi.mock("@/infrastructure/storage/s3-client", () => ({
  getPublicStorageUrl: vi
    .fn()
    .mockImplementation((key: string) => `https://storage.supabase.co/${key}`),
  s3Client: {
    send: vi.fn().mockResolvedValue({}),
  },
}));

import {
  ContentRepository,
  DEFAULT_CONTENT_SETTINGS,
  type IContentRepository,
} from "@/modules/content/repositories/content.repository";
import {
  DEFAULT_GALLERY_CONTENT,
  DEFAULT_HOME_CONTENT,
  DEFAULT_PACKAGES_CONTENT,
} from "@/modules/content/schemas/content-settings.schema";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { UpdateContentSettingsUseCase } from "@/modules/content/use-cases/update-content-settings.use-case";
import { UpdateHomeContentUseCase } from "@/modules/content/use-cases/update-home-content.use-case";

describe("Content Management System (TDD)", () => {
  it("returns default content settings covering all 4 public portal pages", async () => {
    const repo: IContentRepository = new ContentRepository();
    const getUseCase = new GetContentSettingsUseCase(repo);
    const settings = await getUseCase.execute();

    // Home Page CMS
    expect(settings.home.hero.headline).toBe(DEFAULT_HOME_CONTENT.hero.headline);
    expect(settings.home.hero.badgeTitle).toBe(DEFAULT_HOME_CONTENT.hero.badgeTitle);
    expect(settings.home.hero.heroImageUrl).toBe("/logo-bg.jpg");
    expect(settings.home.hero.polaroidImageUrl).toBe("/logo-bg.jpg");
    expect(settings.home.gallerySection.title).toBe(DEFAULT_HOME_CONTENT.gallerySection.title);
    expect(settings.home.packagesSection.title).toBe(DEFAULT_HOME_CONTENT.packagesSection.title);
    expect(settings.home.testimonialsSection.title).toBe(
      DEFAULT_HOME_CONTENT.testimonialsSection.title,
    );
    expect(settings.home.manifesto.primaryCta).toBe(DEFAULT_HOME_CONTENT.manifesto.primaryCta);

    // Gallery Page CMS
    expect(settings.gallery.title).toBe(DEFAULT_GALLERY_CONTENT.title);
    expect(settings.gallery.subtitle).toBeDefined();

    // Packages Page CMS
    expect(settings.packages.title).toBe(DEFAULT_PACKAGES_CONTENT.title);

    // Track Order Page CMS
    expect(settings.trackOrder.title).toBe(DEFAULT_CONTENT_SETTINGS.trackOrder.title);
    expect(settings.trackOrder.searchPlaceholder).toBeDefined();
  });

  it("updates Home page hero and persists settings in repository", async () => {
    const repo: IContentRepository = new ContentRepository();
    const getUseCase = new GetContentSettingsUseCase(repo);
    const updateUseCase = new UpdateContentSettingsUseCase(repo);

    const initial = await getUseCase.execute();
    const updated = await updateUseCase.execute({
      ...initial,
      home: {
        ...initial.home,
        hero: {
          ...initial.home.hero,
          headline: "Every *Timeless Sunlight* Deserves to Be Remembered.",
          badgeTitle: "Class of 2026",
          heroImageUrl: "/images/hero-custom.jpg",
          polaroidImageUrl: "/images/polaroid-custom.jpg",
        },
      },
    });

    expect(updated.home.hero.headline).toBe("Every *Timeless Sunlight* Deserves to Be Remembered.");
    expect(updated.home.hero.badgeTitle).toBe("Class of 2026");
    expect(updated.home.hero.heroImageUrl).toBe("/images/hero-custom.jpg");
    expect(updated.home.hero.polaroidImageUrl).toBe("/images/polaroid-custom.jpg");

    const reFetched = await getUseCase.execute();
    expect(reFetched.home.hero.headline).toBe(
      "Every *Timeless Sunlight* Deserves to Be Remembered.",
    );
    expect(reFetched.home.hero.badgeTitle).toBe("Class of 2026");
    expect(reFetched.home.hero.heroImageUrl).toBe("/images/hero-custom.jpg");
  });

  it("updates Gallery, Packages, and Track Order settings cleanly", async () => {
    const repo: IContentRepository = new ContentRepository();
    const updateUseCase = new UpdateContentSettingsUseCase(repo);
    const getUseCase = new GetContentSettingsUseCase(repo);

    const current = await getUseCase.execute();
    const updated = await updateUseCase.execute({
      ...current,
      gallery: {
        ...current.gallery,
        title: "Exclusive Graduation Archives",
      },
      packages: {
        ...current.packages,
        title: "Exclusive Commencement Packages",
      },
      trackOrder: {
        ...current.trackOrder,
        title: "Check Your Delivery Status",
      },
    });

    expect(updated.gallery.title).toBe("Exclusive Graduation Archives");
    expect(updated.packages.title).toBe("Exclusive Commencement Packages");
    expect(updated.trackOrder.title).toBe("Check Your Delivery Status");
  });

  it("updates Gallery CMS directly using UpdateGalleryContentUseCase", async () => {
    const { UpdateGalleryContentUseCase } = await import(
      "@/modules/content/use-cases/update-gallery-content.use-case"
    );
    const repo: IContentRepository = new ContentRepository();
    const useCase = new UpdateGalleryContentUseCase(repo);
    const getUseCase = new GetContentSettingsUseCase(repo);

    const initial = await getUseCase.execute();
    expect(initial.gallery.items.length).toBeGreaterThan(0);

    const updatedGallery = await useCase.execute({
      ...initial.gallery,
      title: "Updated Gallery Headline",
      items: [
        ...initial.gallery.items,
        {
          id: "custom-gallery-item",
          title: "Julian Vance",
          category: "Solo Graduation",
          description: "Faculty of Law • Commencement",
          imageUrl: "/custom-photo.webp",
          aspectRatio: "portrait",
          order: 99,
        },
      ],
    });

    expect(updatedGallery.title).toBe("Updated Gallery Headline");
    expect(updatedGallery.items.some((i) => i.id === "custom-gallery-item")).toBe(true);

    const reFetched = await getUseCase.execute();
    expect(reFetched.gallery.title).toBe("Updated Gallery Headline");
    expect(reFetched.gallery.items.some((i) => i.id === "custom-gallery-item")).toBe(true);
  });

  it("updates Home CMS directly using UpdateHomeContentUseCase", async () => {
    const repo: IContentRepository = new ContentRepository();
    const useCase = new UpdateHomeContentUseCase(repo);
    const getUseCase = new GetContentSettingsUseCase(repo);

    const beforeUpdate = await getUseCase.execute();
    const updated = await useCase.execute({
      hero: {
        headline: "Unforgettable *Memories* Forever.",
        subtitle: "A wonderful celebration.",
        primaryCta: "Book Now",
        secondaryCta: "View Works",
        badgeTitle: "Honors Class",
        heroImageUrl: "/images/hero-tdd.jpg",
        polaroidImageUrl: "/images/polaroid-tdd.jpg",
      },
      gallerySection: {
        tag: "TDD Gallery Tag",
        title: "TDD Gallery Title",
        subtitle: "TDD Gallery Subtitle",
      },
      packagesSection: {
        tag: "TDD Packages Tag",
        title: "TDD Packages Title",
        subtitle: "TDD Packages Subtitle",
      },
      testimonialsSection: {
        tag: "TDD Testimonials Tag",
        title: "TDD Testimonials Title",
        subtitle: "TDD Testimonials Subtitle",
      },
      manifesto: {
        title: "TDD Manifesto Title",
        subtitle: "TDD Manifesto Subtitle",
        primaryCta: "Start",
        secondaryCta: "Learn More",
      },
    });

    expect(updated.hero.badgeTitle).toBe("Honors Class");
    expect(updated.hero.heroImageUrl).toBe("/images/hero-tdd.jpg");
    expect(updated.gallerySection.title).toBe("TDD Gallery Title");
    expect(updated.packagesSection.title).toBe("TDD Packages Title");
    expect(updated.testimonialsSection.title).toBe("TDD Testimonials Title");

    const settings = await getUseCase.execute();
    expect(settings.home.hero.badgeTitle).toBe("Honors Class");
    expect(settings.home.hero.heroImageUrl).toBe("/images/hero-tdd.jpg");
    expect(settings.home.gallerySection.title).toBe("TDD Gallery Title");
    expect(settings.home.packagesSection.title).toBe("TDD Packages Title");
    expect(settings.home.testimonialsSection.title).toBe("TDD Testimonials Title");
    expect(settings.gallery.title).toBe(beforeUpdate.gallery.title);
  });

  it("verifies CmsHomeEditor renders faithful arched showcase and dark manifesto banner structure", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const editorSource = fs.readFileSync(
      path.join(process.cwd(), "src/modules/content/components/cms-home-editor.tsx"),
      "utf-8",
    );

    // Verify arched portrait frame and floating rotated polaroid styling in live preview
    expect(editorSource).toContain("aspect-[3/4]");
    expect(editorSource).toContain("rotate-[-3deg]");
    // Verify dark manifesto banner styling in live preview
    expect(editorSource).toContain("bg-foreground text-background");
  });

  it("validates and uploads CMS asset buffer to Supabase storage key structure", async () => {
    const { uploadCmsAssetSchema } = await import(
      "@/modules/content/schemas/upload-cms-asset.schema"
    );
    const { UploadCmsAssetUseCase } = await import(
      "@/modules/content/use-cases/upload-cms-asset.use-case"
    );

    const valid = uploadCmsAssetSchema.safeParse({
      folder: "hero",
      fileName: "commencement-sample.webp",
      contentType: "image/webp",
      base64Data: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4TBEAAAAvAAAAAAfQ//73v/+BiOh/AAA=",
    });
    expect(valid.success).toBe(true);
    if (!valid.success) {
      throw new Error("Validation failed");
    }

    const useCase = new UploadCmsAssetUseCase();
    const result = await useCase.execute(valid.data);
    expect(result.publicUrl).toContain("cms/hero/");
    expect(result.publicUrl).toContain("commencement-sample.webp");
    expect(result.key).toMatch(/^cms\/hero\/\d+-commencement-sample\.webp$/);
  });

  it("automatically transcodes raw PNG input into compressed WebP and normalizes extension", async () => {
    const sharp = (await import("sharp")).default;
    const { UploadCmsAssetUseCase } = await import(
      "@/modules/content/use-cases/upload-cms-asset.use-case"
    );

    // Create a 100x100 solid PNG image
    const rawPngBuffer = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 4,
        background: { r: 217, g: 119, b: 6, alpha: 1 },
      },
    })
      .png()
      .toBuffer();

    const base64Data = `data:image/png;base64,${rawPngBuffer.toString("base64")}`;

    const useCase = new UploadCmsAssetUseCase();
    const result = await useCase.execute({
      folder: "hero",
      fileName: "editorial-original-portrait.png",
      contentType: "image/png",
      base64Data,
    });

    expect(result.key).toMatch(/^cms\/hero\/\d+-editorial-original-portrait\.webp$/);
    expect(result.publicUrl).toContain(".webp");
  });

  it("configures Server Actions bodySizeLimit >= 10mb and client-side image compression in ImageUploaderField", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const nextConfigSource = fs.readFileSync(path.join(process.cwd(), "next.config.ts"), "utf-8");
    const uploaderSource = fs.readFileSync(
      path.join(process.cwd(), "src/modules/content/components/image-uploader-field.tsx"),
      "utf-8",
    );

    expect(nextConfigSource).toMatch(/bodySizeLimit:\s*"(10|12|15|20)mb"/);
    expect(uploaderSource).toContain("compressImageFile");
    expect(uploaderSource).toContain("toDataURL");
  });
});

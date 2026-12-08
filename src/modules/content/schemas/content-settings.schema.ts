import { z } from "zod";
import idMessages from "../../../../messages/id-ID.json";
import { mergeLegacyHeroTitle } from "../services/hero-headline.service";
import { normalizeCmsImageUrl } from "../services/image-url.service";

const d = idMessages.defaults;

const cmsImageUrlField = z.string().trim().min(1).transform(normalizeCmsImageUrl);

const rawHomeHeroSchema = z.object({
  headline: z.string().trim().min(1),
  subtitle: z.string().min(1),
  primaryCta: z.string().min(1),
  secondaryCta: z.string().min(1),
  badgeTitle: z.string().min(1),
  heroImageUrl: cmsImageUrlField,
  polaroidImageUrl: cmsImageUrlField,
});

export const homeHeroSchema = z.preprocess((raw) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;
  const record = raw as Record<string, unknown>;
  if (record.headline !== undefined && record.headline !== null) {
    return record;
  }
  const merged = mergeLegacyHeroTitle(record.titlePart1, record.titleHighlight, record.titlePart2);
  if (!merged) return record;
  return { ...record, headline: merged };
}, rawHomeHeroSchema);

export const homeSectionIntroSchema = z.object({
  tag: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
});

export const homeManifestoSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1),
  primaryCta: z.string().min(1),
  secondaryCta: z.string().min(1),
});

export const homeCmsSchema = z.object({
  hero: homeHeroSchema,
  gallerySection: homeSectionIntroSchema,
  packagesSection: homeSectionIntroSchema,
  testimonialsSection: homeSectionIntroSchema,
  manifesto: homeManifestoSchema,
});

export const galleryPortfolioItemSchema = z.object({
  id: z.string(),
  title: z.string().min(1),
  category: z.string().min(1),
  description: z.string().min(1),
  imageUrl: cmsImageUrlField,
  aspectRatio: z.enum(["portrait", "square", "landscape"]).default("portrait"),
  order: z.number().default(0),
});

export const galleryCmsSchema = z.object({
  tag: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  filterNote: z.string().default(""),
  items: z.array(galleryPortfolioItemSchema).default([]),
});

export const packageCardPresentationSchema = z.object({
  id: z.string(),
  packageId: z.string().min(1),
  thumbnailUrl: cmsImageUrlField,
  customFeatures: z.array(z.string()).default([]),
  order: z.number().default(0),
});

export const packagesCmsSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().min(1),
  cards: z.array(packageCardPresentationSchema).default([]),
});

export const trackOrderCmsSchema = z.object({
  tag: z.string().min(1),
  title: z.string().min(1),
  subtitle: z.string().min(1),
  searchPlaceholder: z.string().min(1),
  supportNote: z.string().min(1),
});

export const contentSettingsSchema = z.object({
  home: homeCmsSchema,
  gallery: galleryCmsSchema,
  packages: packagesCmsSchema,
  trackOrder: trackOrderCmsSchema,
});

export type HomeCms = z.infer<typeof homeCmsSchema>;
export type GalleryPortfolioItem = z.infer<typeof galleryPortfolioItemSchema>;
export type GalleryCms = z.infer<typeof galleryCmsSchema>;
export type PackageCardPresentation = z.infer<typeof packageCardPresentationSchema>;
export type PackagesCms = z.infer<typeof packagesCmsSchema>;
export type TrackOrderCms = z.infer<typeof trackOrderCmsSchema>;
export type ContentSettings = z.infer<typeof contentSettingsSchema>;

export const DEFAULT_GALLERY_ITEMS: GalleryPortfolioItem[] = [
  {
    id: "gallery-item-1",
    title: "Adinda Prameswari",
    category: d.galleryCatSolo,
    description: d.galleryItem1Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 1,
  },
  {
    id: "gallery-item-2",
    title: "Rayhan Dimas",
    category: d.galleryCatOutdoor,
    description: d.galleryItem2Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 2,
  },
  {
    id: "gallery-item-3",
    title: "Farah Nabilah",
    category: d.galleryCatStudio,
    description: d.galleryItem3Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 3,
  },
  {
    id: "gallery-item-4",
    title: "Arka Wicaksono",
    category: d.galleryCatGroup,
    description: d.galleryItem4Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 4,
  },
  {
    id: "gallery-item-5",
    title: "Farhan Pratama",
    category: d.galleryCatOutdoor,
    description: d.galleryItem5Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 5,
  },
  {
    id: "gallery-item-6",
    title: "Dimas Anggara",
    category: d.galleryCatStudio,
    description: d.galleryItem6Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 6,
  },
  {
    id: "gallery-item-7",
    title: "Nabilah Prameswari",
    category: d.galleryCatSolo,
    description: d.galleryItem7Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 7,
  },
  {
    id: "gallery-item-8",
    title: "Rafi Pratama",
    category: d.galleryCatSolo,
    description: d.galleryItem8Desc,
    imageUrl: "/logo-bg.jpg",
    aspectRatio: "portrait",
    order: 8,
  },
];

export const DEFAULT_GALLERY_CONTENT: GalleryCms = {
  tag: d.galleryTag,
  title: d.galleryTitle,
  subtitle: d.gallerySubtitle,
  filterNote: "",
  items: DEFAULT_GALLERY_ITEMS,
};

export const DEFAULT_PACKAGES_CARDS: PackageCardPresentation[] = [
  {
    id: "pkg-card-1",
    packageId: "single-package-1",
    thumbnailUrl: "/logo-bg.jpg",
    customFeatures: [d.pkg1Feat1, d.pkg1Feat2, d.pkg1Feat3],
    order: 1,
  },
  {
    id: "pkg-card-2",
    packageId: "single-package-2",
    thumbnailUrl: "/logo-bg.jpg",
    customFeatures: [d.pkg2Feat1, d.pkg2Feat2, d.pkg2Feat3],
    order: 2,
  },
  {
    id: "pkg-card-3",
    packageId: "group-package-1",
    thumbnailUrl: "/logo-bg.jpg",
    customFeatures: [d.pkg3Feat1, d.pkg3Feat2, d.pkg3Feat3],
    order: 3,
  },
  {
    id: "pkg-card-4",
    packageId: "group-package-2",
    thumbnailUrl: "/logo-bg.jpg",
    customFeatures: [d.pkg4Feat1, d.pkg4Feat2, d.pkg4Feat3],
    order: 4,
  },
];

export const DEFAULT_PACKAGES_CONTENT: PackagesCms = {
  title: d.packagesTitle,
  subtitle: d.packagesSubtitle,
  cards: DEFAULT_PACKAGES_CARDS,
};

export const DEFAULT_HOME_CONTENT: HomeCms = {
  hero: {
    headline: d.homeHeroHeadline,
    subtitle: d.homeHeroSubtitle,
    primaryCta: d.homeHeroPrimaryCta,
    secondaryCta: d.homeHeroSecondaryCta,
    badgeTitle: d.homeHeroBadgeTitle,
    heroImageUrl: "/logo-bg.jpg",
    polaroidImageUrl: "/logo-bg.jpg",
  },
  gallerySection: {
    tag: d.homeGalleryTag,
    title: d.homeGalleryTitle,
    subtitle: d.homeGallerySubtitle,
  },
  packagesSection: {
    tag: d.homePackagesTag,
    title: d.homePackagesTitle,
    subtitle: d.homePackagesSubtitle,
  },
  testimonialsSection: {
    tag: d.homeTestimonialsTag,
    title: d.homeTestimonialsTitle,
    subtitle: d.homeTestimonialsSubtitle,
  },
  manifesto: {
    title: d.homeManifestoTitle,
    subtitle: d.homeManifestoSubtitle,
    primaryCta: d.homeManifestoPrimaryCta,
    secondaryCta: d.homeManifestoSecondaryCta,
  },
};

export const DEFAULT_TRACK_ORDER_CONTENT: TrackOrderCms = {
  tag: d.trackOrderTag,
  title: d.trackOrderTitle,
  subtitle: d.trackOrderSubtitle,
  searchPlaceholder: d.trackOrderPlaceholder,
  supportNote: d.trackOrderSupportNote,
};

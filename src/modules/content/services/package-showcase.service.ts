import type { PackageWithAddons } from "@/modules/packages/repositories/package.repository";
import {
  DEFAULT_PACKAGES_CARDS,
  type PackageCardPresentation,
  type PackagesCms,
} from "../schemas/content-settings.schema";

export interface ResolvedPackageCard {
  id: string;
  cardId: string;
  title: string;
  description: string | null;
  slug: string;
  basePrice: number;
  price: string;
  dpPrice: string;
  durationMinutes: number;
  editQuota: number;
  thumbnailUrl: string;
  badge: string;
  features: string[];
  iconType: "single" | "sparkles" | "group";
  order: number;
}

/** Formats an integer IDR amount into localized currency notation. */
export function formatIdrPrice(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function inferPackageIconType(slug: string): "single" | "sparkles" | "group" {
  if (slug.includes("group") || slug.includes("cohort")) {
    return "group";
  }
  if (slug.includes("duo") || slug.includes("besties")) {
    return "sparkles";
  }
  return "single";
}

function mapPackageToResolvedCard(
  pkg: PackageWithAddons,
  downPaymentPercent: number,
  options: {
    cardId: string;
    thumbnailUrl: string;
    badge: string;
    features: string[];
    order: number;
  },
): ResolvedPackageCard {
  const dpAmount = Math.round((pkg.basePrice * downPaymentPercent) / 100);
  return {
    id: pkg.id,
    cardId: options.cardId,
    title: pkg.title,
    description: pkg.description ?? null,
    slug: pkg.slug,
    basePrice: pkg.basePrice,
    price: formatIdrPrice(pkg.basePrice),
    dpPrice: formatIdrPrice(dpAmount),
    durationMinutes: pkg.durationMinutes,
    editQuota: pkg.editQuota,
    thumbnailUrl: options.thumbnailUrl || "/logo-bg.jpg",
    badge: options.badge.trim(),
    features: options.features,
    iconType: inferPackageIconType(pkg.slug),
    order: options.order,
  };
}

/** Resolves CMS showcase cards joined with active master packages, sorted by card order. */
export function resolvePackageShowcaseCards(
  cards: PackageCardPresentation[],
  packages: PackageWithAddons[],
  downPaymentPercent = 30,
  fallbackFeatures: string[] = [],
): ResolvedPackageCard[] {
  const activePackages = packages.filter((pkg) => pkg.isActive);
  const sortedCards = [...cards].sort((a, b) => a.order - b.order);

  const resolvedFromCms = sortedCards
    .map((card) => {
      const pkg = activePackages.find((p) => p.id === card.packageId || p.slug === card.packageId);
      if (!pkg) return null;

      return mapPackageToResolvedCard(pkg, downPaymentPercent, {
        cardId: card.id,
        thumbnailUrl: card.thumbnailUrl || "/logo-bg.jpg",
        badge: card.badge || "",
        features: card.customFeatures.length > 0 ? card.customFeatures : fallbackFeatures,
        order: card.order,
      });
    })
    .filter((item): item is ResolvedPackageCard => item !== null);

  if (resolvedFromCms.length > 0) {
    return resolvedFromCms;
  }

  return activePackages.map((pkg, index) =>
    mapPackageToResolvedCard(pkg, downPaymentPercent, {
      cardId: `fallback-${pkg.id}`,
      thumbnailUrl: "/logo-bg.jpg",
      badge: "",
      features: fallbackFeatures,
      order: index + 1,
    }),
  );
}

/** Re-sequences presentation card order values sequentially starting from 1. */
export function normalizeCardOrders(cards: PackageCardPresentation[]): PackageCardPresentation[] {
  return cards.map((card, index) => ({
    ...card,
    order: index + 1,
  }));
}

/** Builds an isolated save payload for the packages intro section without committing draft card edits. */
export function buildIntroSavePayload(draft: PackagesCms, persisted: PackagesCms): PackagesCms {
  return {
    title: draft.title,
    subtitle: draft.subtitle,
    cards: persisted.cards,
  };
}

/** Builds an isolated save payload for presentation cards without committing draft intro edits. */
export function buildCardsSavePayload(draft: PackagesCms, persisted: PackagesCms): PackagesCms {
  return {
    title: persisted.title,
    subtitle: persisted.subtitle,
    cards: draft.cards,
  };
}

/** Returns true when the intro section has unsaved edits compared to persisted state. */
export function hasIntroChanges(draft: PackagesCms, persisted: PackagesCms): boolean {
  return draft.title !== persisted.title || draft.subtitle !== persisted.subtitle;
}

/** Returns true when presentation cards have unsaved edits compared to persisted state. */
export function hasCardsChanges(draft: PackagesCms, persisted: PackagesCms): boolean {
  return JSON.stringify(draft.cards) !== JSON.stringify(persisted.cards);
}

/** Ensures every active master package has a presentation card in the CMS editor without duplicating existing ones. */
export function syncPackageCardsWithMaster(
  existingCards: PackageCardPresentation[],
  packages: PackageWithAddons[],
  defaultCards: PackageCardPresentation[] = DEFAULT_PACKAGES_CARDS,
): PackageCardPresentation[] {
  const seenPackageIds = new Set<string>();
  const keptCards: PackageCardPresentation[] = [];

  for (const card of [...existingCards].sort((a, b) => a.order - b.order)) {
    const matchedPkg = packages.find((p) => p.id === card.packageId || p.slug === card.packageId);
    if (!matchedPkg || seenPackageIds.has(matchedPkg.id)) continue;

    seenPackageIds.add(matchedPkg.id);
    keptCards.push({
      ...card,
      packageId: matchedPkg.id,
    });
  }

  for (const pkg of packages) {
    if (!pkg.isActive || seenPackageIds.has(pkg.id)) continue;
    seenPackageIds.add(pkg.id);

    const preset = defaultCards.find((d) => d.packageId === pkg.id || d.packageId === pkg.slug);
    keptCards.push({
      id: preset?.id ?? `card-${pkg.id}`,
      packageId: pkg.id,
      thumbnailUrl: preset?.thumbnailUrl ?? "/logo-bg.jpg",
      badge: preset?.badge ?? "",
      customFeatures: preset?.customFeatures ? [...preset.customFeatures] : [],
      order: keptCards.length + 1,
    });
  }

  return normalizeCardOrders(keptCards);
}

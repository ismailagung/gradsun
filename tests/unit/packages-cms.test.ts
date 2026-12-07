import { describe, expect, it, vi } from "vitest";

vi.mock("@/infrastructure/prisma/client", () => ({
  prisma: {
    package: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    },
    siteSetting: {
      findUnique: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

import {
  DEFAULT_CONTENT_SETTINGS,
  type IContentRepository,
} from "@/modules/content/repositories/content.repository";
import {
  type PackagesCms,
  packagesCmsSchema,
} from "@/modules/content/schemas/content-settings.schema";
import {
  buildCardsSavePayload,
  buildIntroSavePayload,
  hasCardsChanges,
  hasIntroChanges,
  normalizeCardOrders,
  resolvePackageShowcaseCards,
  syncPackageCardsWithMaster,
} from "@/modules/content/services/package-showcase.service";
import { UpdatePackagesContentUseCase } from "@/modules/content/use-cases/update-packages-content.use-case";
import type {
  IPackageRepository,
  PackageWithAddons,
} from "@/modules/packages/repositories/package.repository";
import type { UpdatePackageInput } from "@/modules/packages/schemas/update-package.schema";
import { DeletePackageUseCase } from "@/modules/packages/use-cases/delete-package.use-case";
import { GetAllPackagesUseCase } from "@/modules/packages/use-cases/get-all-packages.use-case";
import { UpdatePackageUseCase } from "@/modules/packages/use-cases/update-package.use-case";

describe("Packages CMS & Master Data Use Cases", () => {
  const mockPackage: PackageWithAddons = {
    id: "pkg-1",
    title: "Solo Commencement",
    slug: "solo-commencement",
    codePrefix: null,
    description: "Individual studio photography session for graduates.",
    durationMinutes: 45,
    basePrice: 1500000,
    editQuota: 5,
    downPaymentPercent: 30,
    isActive: true,
    createdAt: new Date("2025-01-01T00:00:00Z"),
    updatedAt: new Date("2025-01-01T00:00:00Z"),
    addons: [
      {
        id: "addon-1",
        packageId: "pkg-1",
        name: "Fine-Art Hardcover Photobook",
        price: 450000,
        description: "Hardcover 20x20cm photobook",
        maxQuantity: 2,
        createdAt: new Date("2025-01-01T00:00:00Z"),
        updatedAt: new Date("2025-01-01T00:00:00Z"),
      },
    ],
  };

  const createMockPackageRepository = (
    overrides: Partial<IPackageRepository> = {},
  ): IPackageRepository => ({
    findActivePackages: vi.fn().mockResolvedValue([mockPackage]),
    findAll: vi.fn().mockResolvedValue([mockPackage]),
    findBySlug: vi.fn().mockResolvedValue(null),
    findById: vi.fn().mockResolvedValue(mockPackage),
    create: vi.fn().mockResolvedValue(mockPackage),
    update: vi.fn().mockResolvedValue(mockPackage),
    delete: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  });

  const createMockContentRepository = (
    overrides: Partial<IContentRepository> = {},
  ): IContentRepository => ({
    getContentSettings: vi.fn().mockResolvedValue(DEFAULT_CONTENT_SETTINGS),
    updateContentSettings: vi.fn().mockImplementation(async (data) => data),
    ...overrides,
  });

  describe("GetAllPackagesUseCase", () => {
    it("returns all packages including active and inactive ones", async () => {
      const repo = createMockPackageRepository();
      const useCase = new GetAllPackagesUseCase(repo);

      const result = await useCase.execute();

      expect(result).toEqual([mockPackage]);
      expect(repo.findAll).toHaveBeenCalledTimes(1);
    });
  });

  describe("UpdatePackageUseCase", () => {
    const updateInput: UpdatePackageInput = {
      id: "pkg-1",
      title: "Solo Commencement VIP",
      slug: "solo-commencement-vip",
      description: "Updated VIP session",
      durationMinutes: 60,
      basePrice: 1800000,
      editQuota: 8,
      downPaymentPercent: 30,
      isActive: true,
      addons: [],
    };

    it("updates package data when package exists", async () => {
      const updatedPackage: PackageWithAddons = {
        ...mockPackage,
        title: "Solo Commencement VIP",
        slug: "solo-commencement-vip",
        durationMinutes: 60,
        basePrice: 1800000,
        editQuota: 8,
      };

      const repo = createMockPackageRepository({
        findById: vi.fn().mockResolvedValue(mockPackage),
        update: vi.fn().mockResolvedValue(updatedPackage),
      });

      const useCase = new UpdatePackageUseCase(repo);
      const result = await useCase.execute(updateInput);

      const { id, ...expectedData } = updateInput;
      expect(result).toEqual(updatedPackage);
      expect(repo.findById).toHaveBeenCalledWith("pkg-1");
      expect(repo.update).toHaveBeenCalledWith("pkg-1", expectedData);
    });

    it("throws error when package to update does not exist", async () => {
      const repo = createMockPackageRepository({
        findById: vi.fn().mockResolvedValue(null),
      });

      const useCase = new UpdatePackageUseCase(repo);
      await expect(useCase.execute(updateInput)).rejects.toThrow("Package not found");
    });
  });

  describe("DeletePackageUseCase", () => {
    it("deletes package when package exists", async () => {
      const repo = createMockPackageRepository({
        findById: vi.fn().mockResolvedValue(mockPackage),
      });

      const useCase = new DeletePackageUseCase(repo);
      await useCase.execute({ id: "pkg-1" });

      expect(repo.findById).toHaveBeenCalledWith("pkg-1");
      expect(repo.delete).toHaveBeenCalledWith("pkg-1");
    });

    it("throws error when deleting non-existent package", async () => {
      const repo = createMockPackageRepository({
        findById: vi.fn().mockResolvedValue(null),
      });

      const useCase = new DeletePackageUseCase(repo);
      await expect(useCase.execute({ id: "pkg-not-found" })).rejects.toThrow("Package not found");
    });
  });

  describe("UpdatePackagesContentUseCase", () => {
    const validPackagesCms: PackagesCms = {
      title: "Capture The Moment",
      subtitle: "New editorial collections.",
      cards: [
        {
          id: "card-1",
          packageId: "pkg-1",
          thumbnailUrl: "/photos/cms/packages/solo.webp",
          customFeatures: ["Feature 1", "Feature 2"],
          order: 1,
        },
      ],
    };

    it("persists updated packages content with cards to settings", async () => {
      const repo = createMockContentRepository();
      const useCase = new UpdatePackagesContentUseCase(repo);

      const result = await useCase.execute(validPackagesCms);

      expect(result).toEqual(validPackagesCms);
      expect(repo.updateContentSettings).toHaveBeenCalledWith(
        expect.objectContaining({
          packages: validPackagesCms,
        }),
      );
    });
  });

  describe("packagesCmsSchema cleanup", () => {
    it("strips obsolete seasonTag, vowTitle, vowSubtitle, and card badge fields", () => {
      const legacyInput = {
        seasonTag: "Class of 2025",
        title: "Packages Heading",
        subtitle: "Packages Subtitle",
        vowTitle: "Rain Guarantee",
        vowSubtitle: "Free reschedule",
        cards: [
          {
            id: "c-legacy",
            packageId: "pkg-1",
            thumbnailUrl: "/logo-bg.jpg",
            badge: "Most Popular",
            customFeatures: [],
            order: 1,
          },
        ],
      };

      const parsed = packagesCmsSchema.parse(legacyInput);

      expect(parsed).toEqual({
        title: "Packages Heading",
        subtitle: "Packages Subtitle",
        cards: [
          {
            id: "c-legacy",
            packageId: "pkg-1",
            thumbnailUrl: "/logo-bg.jpg",
            customFeatures: [],
            order: 1,
          },
        ],
      });
      expect("seasonTag" in parsed).toBe(false);
      expect("vowTitle" in parsed).toBe(false);
      expect("vowSubtitle" in parsed).toBe(false);
      expect("badge" in parsed.cards[0]).toBe(false);
    });
  });

  describe("resolvePackageShowcaseCards", () => {
    const activePkg1: PackageWithAddons = {
      ...mockPackage,
      id: "pkg-1",
      title: "Solo Classic",
      slug: "solo-classic",
      basePrice: 450000,
      durationMinutes: 60,
      editQuota: 25,
      isActive: true,
    };

    const activePkg2: PackageWithAddons = {
      ...mockPackage,
      id: "pkg-2",
      title: "Group Milestone",
      slug: "group-milestone",
      basePrice: 950000,
      durationMinutes: 120,
      editQuota: 60,
      isActive: true,
    };

    const inactivePkg: PackageWithAddons = {
      ...mockPackage,
      id: "pkg-inactive",
      title: "Archived Package",
      slug: "archived-package",
      basePrice: 300000,
      durationMinutes: 30,
      editQuota: 10,
      isActive: false,
    };

    it("sorts cards by order, joins active packages, excludes inactive ones, and auto-appends newly created active packages", () => {
      const cards = [
        {
          id: "c-2",
          packageId: "pkg-2",
          thumbnailUrl: "/uploads/group.webp",
          customFeatures: ["60 edited photos", "2 hours"],
          order: 2,
        },
        {
          id: "c-inactive",
          packageId: "pkg-inactive",
          thumbnailUrl: "/uploads/old.webp",
          customFeatures: ["Old feature"],
          order: 3,
        },
        {
          id: "c-1",
          packageId: "solo-classic",
          thumbnailUrl: "/uploads/solo.webp",
          customFeatures: ["25 edited photos"],
          order: 1,
        },
      ];

      const newActivePkg: PackageWithAddons = {
        ...mockPackage,
        id: "pkg-3",
        title: "Family Gold",
        slug: "family-gold",
        basePrice: 1250000,
        durationMinutes: 120,
        editQuota: 80,
        isActive: true,
      };

      const resolved = resolvePackageShowcaseCards(
        cards,
        [activePkg1, activePkg2, inactivePkg, newActivePkg],
        30,
        ["Default fallback feature"],
      );

      expect(resolved).toHaveLength(3);
      expect(resolved[0]).toMatchObject({
        id: "pkg-1",
        cardId: "c-1",
        title: "Solo Classic",
        description: "Individual studio photography session for graduates.",
        thumbnailUrl: "/uploads/solo.webp",
        durationMinutes: 60,
        editQuota: 25,
        features: ["25 edited photos"],
        order: 1,
      });
      expect(resolved[1]).toMatchObject({
        id: "pkg-2",
        cardId: "c-2",
        title: "Group Milestone",
        thumbnailUrl: "/uploads/group.webp",
        durationMinutes: 120,
        editQuota: 60,
        features: ["60 edited photos", "2 hours"],
        order: 2,
      });
      expect(resolved[2]).toMatchObject({
        id: "pkg-3",
        cardId: "card-pkg-3",
        title: "Family Gold",
        thumbnailUrl: "/logo-bg.jpg",
        features: ["Default fallback feature"],
        order: 3,
      });
    });

    it("falls back to active packages when cards list is empty or has no active matches", () => {
      const resolved = resolvePackageShowcaseCards([], [activePkg1, inactivePkg], 50, [
        "Default feature",
      ]);

      expect(resolved).toHaveLength(1);
      expect(resolved[0]).toMatchObject({
        id: "pkg-1",
        title: "Solo Classic",
        thumbnailUrl: "/logo-bg.jpg",
        features: ["Default feature"],
      });
    });
  });

  describe("CMS Packages Editor state & payload helpers", () => {
    const persisted: PackagesCms = {
      title: "Saved Title",
      subtitle: "Saved Subtitle",
      cards: [
        {
          id: "card-1",
          packageId: "pkg-1",
          thumbnailUrl: "/a.webp",
          customFeatures: ["Feat A"],
          order: 1,
        },
        {
          id: "card-2",
          packageId: "pkg-2",
          thumbnailUrl: "/b.webp",
          customFeatures: ["Feat B"],
          order: 2,
        },
      ],
    };

    const draft: PackagesCms = {
      title: "Draft Title",
      subtitle: "Saved Subtitle",
      cards: [
        {
          id: "card-1",
          packageId: "pkg-1",
          thumbnailUrl: "/a-new.webp",
          customFeatures: ["Feat A"],
          order: 1,
        },
      ],
    };

    it("isolates intro and cards save payloads so unsaved drafts in the other section are not saved", () => {
      expect(buildIntroSavePayload(draft, persisted)).toEqual({
        title: "Draft Title",
        subtitle: "Saved Subtitle",
        cards: persisted.cards,
      });

      expect(buildCardsSavePayload(draft, persisted)).toEqual({
        title: "Saved Title",
        subtitle: "Saved Subtitle",
        cards: draft.cards,
      });
    });

    it("tracks unsaved changes independently for intro and cards", () => {
      expect(hasIntroChanges(draft, persisted)).toBe(true);
      expect(hasCardsChanges(draft, persisted)).toBe(true);
      expect(hasIntroChanges(persisted, persisted)).toBe(false);
      expect(hasCardsChanges(persisted, persisted)).toBe(false);
    });

    it("normalizes card order sequentially starting from 1", () => {
      const normalized = normalizeCardOrders([
        { ...persisted.cards[0], order: 5 },
        { ...persisted.cards[1], order: 9 },
      ]);

      expect(normalized.map((c) => c.order)).toEqual([1, 2]);
    });
  });

  describe("syncPackageCardsWithMaster", () => {
    const seededPkg: PackageWithAddons = {
      ...mockPackage,
      id: "uuid-single-1",
      slug: "single-package-1",
      title: "Single Package 1",
      basePrice: 450000,
      durationMinutes: 60,
      editQuota: 25,
      isActive: true,
    };

    const customPkg: PackageWithAddons = {
      ...mockPackage,
      id: "uuid-custom-1",
      slug: "family-graduation",
      title: "Family Graduation",
      basePrice: 1200000,
      durationMinutes: 90,
      editQuota: 50,
      isActive: true,
    };

    const inactivePkg: PackageWithAddons = {
      ...mockPackage,
      id: "uuid-inactive-1",
      slug: "archived-tier",
      title: "Archived Tier",
      isActive: false,
    };

    it("hydrates default cards for active master packages when CMS cards are empty", () => {
      const synced = syncPackageCardsWithMaster([], [seededPkg, customPkg, inactivePkg]);

      expect(synced).toHaveLength(2);
      expect(synced[0]).toMatchObject({
        packageId: "uuid-single-1",
        thumbnailUrl: "/logo-bg.jpg",
        order: 1,
      });
      expect(synced[1]).toMatchObject({
        packageId: "uuid-custom-1",
        thumbnailUrl: "/logo-bg.jpg",
        customFeatures: [],
        order: 2,
      });
    });

    it("preserves existing customized cards and appends newly added active master packages without duplicates", () => {
      const existing = [
        {
          id: "custom-card-1",
          packageId: "uuid-single-1",
          thumbnailUrl: "https://storage.example.com/custom.webp",
          customFeatures: ["Custom bullet"],
          order: 1,
        },
      ];

      const synced = syncPackageCardsWithMaster(existing, [seededPkg, customPkg]);

      expect(synced).toHaveLength(2);
      expect(synced[0]).toMatchObject({
        id: "custom-card-1",
        packageId: "uuid-single-1",
        thumbnailUrl: "https://storage.example.com/custom.webp",
        customFeatures: ["Custom bullet"],
        order: 1,
      });
      expect(synced[1]).toMatchObject({
        packageId: "uuid-custom-1",
        order: 2,
      });
    });
  });

  describe("Storefront & CmsPackagesEditor structural integration", () => {
    it("wires Home page to CMS cards and PackageRepository without hardcoded pkg1..pkg4 fallbacks in primary render", async () => {
      const fs = await import("node:fs");
      const path = await import("node:path");
      const homeSource = fs.readFileSync(path.join(process.cwd(), "src/app/page.tsx"), "utf-8");
      const flowSource = fs.readFileSync(
        path.join(process.cwd(), "src/modules/reservations/components/packages-booking-flow.tsx"),
        "utf-8",
      );
      const editorSource = fs.readFileSync(
        path.join(process.cwd(), "src/modules/content/components/cms-packages-editor.tsx"),
        "utf-8",
      );
      const packagesPageSource = fs.readFileSync(
        path.join(process.cwd(), "src/app/packages/page.tsx"),
        "utf-8",
      );
      const sharedCardPath = path.join(
        process.cwd(),
        "src/modules/content/components/package-showcase-card.tsx",
      );

      expect(fs.existsSync(sharedCardPath)).toBe(true);
      expect(homeSource).toContain("PackageShowcaseCard");
      expect(flowSource).toContain("PackageShowcaseCard");
      expect(editorSource).toContain("PackageShowcaseCard");
      expect(homeSource).toContain("resolvePackageShowcaseCards");
      expect(homeSource).toContain("PackageRepository");
      expect(flowSource).not.toContain("labels.summarySlotBadge");
      expect(flowSource).toContain("useLocale");
      expect(flowSource).toContain("!instagram.trim()");
      expect(flowSource).toContain("!location.trim()");
      expect(packagesPageSource).toContain("percent: globalDpPercent");
      expect(editorSource).not.toContain("sm:gap-0");
      expect(editorSource).toContain("sm:gap-2");
      expect(editorSource).not.toContain("btnAddPackageCard");
      expect(editorSource).not.toContain("btnSyncMasterPackages");
      expect(editorSource).not.toContain("btnDeleteCard");
    });
  });
});

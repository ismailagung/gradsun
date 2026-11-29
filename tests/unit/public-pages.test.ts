import { describe, expect, it, vi } from "vitest";

// Mock next-intl/server
vi.mock("next-intl/server", () => ({
  getTranslations: vi.fn().mockImplementation(async (namespace: string) => {
    return (key: string, params?: Record<string, string>) => {
      if (params?.date) return `${namespace}.${key}.${params.date}`;
      return `${namespace}.${key}`;
    };
  }),
}));

// Mock GeneralSettingsRepository & UseCase
vi.mock("@/modules/settings/repositories/general-settings.repository", () => {
  return {
    GeneralSettingsRepository: class MockGeneralSettingsRepository {
      async getSettings() {
        return {
          branding: {
            brandName: "Gradsun Studio",
            brandTagline: "Graduation & Portraiture",
            logoUrl: "/gradsun-no-bg.png",
            showBrandText: true,
          },
          footer: {
            description: "Timeless graduation portraiture.",
            ownerName: "Ismail Agung",
            whatsappUrl: "https://wa.me/6281234567890",
            whatsappNumber: "6281234567890",
            showWhatsapp: true,
            instagramUrl: "https://instagram.com/gradsun.studio",
            instagramHandle: "@gradsun.studio",
            showInstagram: true,
            tiktokUrl: "https://tiktok.com/@gradsun.studio",
            tiktokHandle: "@gradsun.studio",
            showTiktok: true,
            youtubeUrl: "https://youtube.com/@gradsun.studio",
            youtubeHandle: "@gradsun.studio",
            showYoutube: true,
            email: "concierge@gradsun.studio",
            showEmail: true,
            basecampAddress: "Depok, Jawa Barat",
            showBasecamp: true,
            copyrightText: "All rights reserved.",
            termsOfService:
              "Official Terms of Service line 1.\n\nOfficial Terms of Service line 2.",
          },
          orders: {
            downPaymentPercent: 50,
            trackingCodePrefix: "GS-",
            paymentDueHours: 24,
            operatingHoursStart: "08:00",
            operatingHoursEnd: "18:00",
            bankTransferInstructions: "BCA 123",
            qrisImageUrl: "",
            showQris: false,
            termsAndConditions: "Booking terms",
          },
        };
      }
    },
  };
});

import ContactPage, { generateMetadata as generateContactMetadata } from "@/app/contact/page";
import TermsPage, { generateMetadata as generateTermsMetadata } from "@/app/terms/page";

describe("Public Pages - Terms and Contact (/terms and /contact)", () => {
  describe("Terms of Service Page (/terms)", () => {
    it("generates correct metadata using i18n keys", async () => {
      const meta = await generateTermsMetadata();
      expect(meta.title).toBe("termsPage.metaTitle");
      expect(meta.description).toBe("termsPage.metaDescription");
    });

    it("renders TermsPage component without crashing", async () => {
      const rendered = await TermsPage();
      expect(rendered).toBeDefined();
      expect(rendered.type).toBe("div");
    });
  });

  describe("Contact Information Page (/contact)", () => {
    it("generates correct metadata using i18n keys", async () => {
      const meta = await generateContactMetadata();
      expect(meta.title).toBe("contactPage.metaTitle");
      expect(meta.description).toBe("contactPage.metaDescription");
    });

    it("renders ContactPage component without crashing", async () => {
      const rendered = await ContactPage();
      expect(rendered).toBeDefined();
      expect(rendered.type).toBe("div");
    });
  });
});

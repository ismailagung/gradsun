import fs from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { CACHE_TAGS, createSafeTaggedCache } from "@/common/lib/server-cache";

const ROOT = path.resolve(__dirname, "../..");

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

describe("Web Performance & Vercel Optimization Safeguards (TDD)", () => {
  describe("Public asset compression", () => {
    it("keeps public/gradsun-no-bg.png and public/logo-bg.jpg lightweight for fast mobile loads", () => {
      const logoPng = fs.statSync(path.join(ROOT, "public/gradsun-no-bg.png"));
      const logoBgJpg = fs.statSync(path.join(ROOT, "public/logo-bg.jpg"));

      expect(logoPng.size).toBeLessThan(200 * 1024);
      expect(logoBgJpg.size).toBeLessThan(400 * 1024);
    });
  });

  describe("Safe tagged server cache helper", () => {
    it("falls back gracefully to direct execution outside Next.js incremental cache runtime", async () => {
      const fetcher = vi.fn(async () => ({ items: [1, 2, 3] }));
      const cached = createSafeTaggedCache(fetcher, ["test-key"], [CACHE_TAGS.content], 300);

      const first = await cached();
      const second = await cached();

      expect(first).toEqual({ items: [1, 2, 3] });
      expect(second).toEqual({ items: [1, 2, 3] });
      expect(fetcher).toHaveBeenCalledTimes(2);
    });
  });

  describe("Parallel data loading & revalidation wiring", () => {
    it("runs independent server queries in parallel with Promise.all on public pages", () => {
      const homeSource = readSource("src/app/page.tsx");
      const packagesSource = readSource("src/app/packages/page.tsx");

      expect(homeSource).toContain("Promise.all([");
      expect(homeSource).toContain("getCachedContentSettings");
      expect(homeSource).toContain("getCachedGeneralSettings");
      expect(homeSource).toContain("getCachedHomePackages");
      expect(homeSource).toContain("getCachedHomeTestimonials");

      expect(packagesSource).toContain("Promise.all([");
      expect(packagesSource).toContain("getCachedContentSettings");
      expect(packagesSource).toContain("getCachedGeneralSettings");
      expect(packagesSource).toContain("getCachedActivePackages");
    });

    it("invalidates tagged caches in content, settings, packages, and testimonials server actions", () => {
      const updateHomeAction = readSource(
        "src/modules/content/actions/update-home-content.action.ts",
      );
      const updateGalleryAction = readSource(
        "src/modules/content/actions/update-gallery-content.action.ts",
      );
      const updatePackagesContentAction = readSource(
        "src/modules/content/actions/update-packages-content.action.ts",
      );
      const updateSettingsAction = readSource(
        "src/modules/settings/actions/update-general-settings.action.ts",
      );
      const approveTestimonialAction = readSource(
        "src/modules/testimonials/actions/approve-testimonials.action.ts",
      );
      const updatePackageAction = readSource(
        "src/modules/packages/actions/update-package.action.ts",
      );

      expect(updateHomeAction).toContain("revalidateTag(CACHE_TAGS.content)");
      expect(updateGalleryAction).toContain("revalidateTag(CACHE_TAGS.content)");
      expect(updatePackagesContentAction).toContain("revalidateTag(CACHE_TAGS.content)");
      expect(updateSettingsAction).toContain("revalidateTag(CACHE_TAGS.generalSettings)");
      expect(approveTestimonialAction).toContain("revalidateTag(CACHE_TAGS.testimonials)");
      expect(updatePackageAction).toContain("revalidateTag(CACHE_TAGS.packages)");
    });
  });

  describe("Client bundle & image optimization config", () => {
    it("lazy-loads invoice PDF generation on click instead of static bundle import", () => {
      const trackerSource = readSource(
        "src/modules/reservations/components/order-tracker-view.tsx",
      );
      const invoiceCardSource = readSource("src/modules/reservations/components/invoice-card.tsx");

      expect(trackerSource).toContain('import("../services/invoice-pdf.service")');
      expect(trackerSource).not.toContain('} from "../services/invoice-pdf.service"');
      expect(invoiceCardSource).toContain('import("../services/invoice-pdf.service")');
      expect(invoiceCardSource).not.toContain('} from "../services/invoice-pdf.service"');
    });

    it("enables modern avif/webp image formats and compression in next.config.ts", () => {
      const nextConfigSource = readSource("next.config.ts");

      expect(nextConfigSource).toContain('formats: ["image/avif", "image/webp"]');
      expect(nextConfigSource).toContain("compress: true");
    });
  });
});

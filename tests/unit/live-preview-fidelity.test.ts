import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = process.cwd();

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf-8");
}

describe("Storefront Live Preview Fidelity Across All Pages (TDD)", () => {
  it("provides a shared LivePreviewFrame using authentic SiteHeader logo and 3-column SiteFooter", () => {
    const framePath = path.join(ROOT, "src/modules/content/components/live-preview-frame.tsx");
    expect(fs.existsSync(framePath)).toBe(true);

    const source = readSource("src/modules/content/components/live-preview-frame.tsx");
    expect(source).toContain('"/gradsun-no-bg.png"');
    expect(source).not.toContain("<Sun ");
    expect(source).toContain("formatFooterCopyright");
    expect(source).toContain("grid-cols-1 md:grid-cols-3");
  });

  it("wires live packages, testimonials, and generalSettings from /admin/content/page.tsx into CmsHomeEditor", () => {
    const pageSource = readSource("src/app/admin/content/page.tsx");
    expect(pageSource).toContain("recentGalleryItems={content.gallery.items}");
    expect(pageSource).toContain("PackageRepository");
    expect(pageSource).toContain("GetApprovedTestimonialsUseCase");
    expect(pageSource).toContain("GeneralSettingsRepository");

    const editorSource = readSource("src/modules/content/components/cms-home-editor.tsx");
    expect(editorSource).toContain("LivePreviewFrame");
    expect(editorSource).toContain("PackageShowcaseCard");
    expect(editorSource).toContain("bg-secondary/20");
    expect(editorSource).toContain("rounded-3xl");
    expect(editorSource).toContain("overflow-x-auto");
    expect(editorSource).not.toContain('tCms("sampleYear")');
    expect(editorSource).not.toContain('tCms("samplePkg1Title")');
  });

  it("aligns CmsGalleryEditor preview with /gallery header CTA, filters, and GalleryJustifiedShowcase", () => {
    const pageSource = readSource("src/app/admin/content/gallery/page.tsx");
    expect(pageSource).toContain("GeneralSettingsRepository");

    const editorSource = readSource("src/modules/content/components/cms-gallery-editor.tsx");
    expect(editorSource).toContain("LivePreviewFrame");
    expect(editorSource).toContain("GalleryJustifiedShowcase");
    expect(editorSource).not.toContain("aspect-[3/4]");
  });

  it("aligns CmsPackagesEditor preview with /packages stepper flow and LivePreviewFrame", () => {
    const pageSource = readSource("src/app/admin/content/packages/page.tsx");
    expect(pageSource).toContain("GeneralSettingsRepository");

    const editorSource = readSource("src/modules/content/components/cms-packages-editor.tsx");
    expect(editorSource).toContain("LivePreviewFrame");
    expect(editorSource).toContain("PackageShowcaseCard");
    expect(editorSource).toContain("step1Title");
    expect(editorSource).toContain("step2Title");
  });

  it("aligns CmsTrackEditor preview with /track-order centered header and 2-field search card", () => {
    const pageSource = readSource("src/app/admin/content/track-order/page.tsx");
    expect(pageSource).toContain("GeneralSettingsRepository");

    const editorSource = readSource("src/modules/content/components/cms-track-editor.tsx");
    expect(editorSource).toContain("LivePreviewFrame");
    expect(editorSource).toContain("items-center text-center");
    expect(editorSource).toContain("ShieldCheck");
    expect(editorSource).toContain("bookingCodeLabel");
    expect(editorSource).toContain("emailInputLabel");
  });

  it("aligns GeneralSettingsManager navbar and footer previews with SiteHeader and SiteFooter", () => {
    const settingsSource = readSource(
      "src/modules/settings/components/general-settings-manager.tsx",
    );

    expect(settingsSource).not.toContain("previewNavSilhouette");
    expect(settingsSource).not.toContain("settings.branding.brandTagline ||");
    expect(settingsSource).toContain('t("previewFooterTitle")');
    expect(settingsSource).toContain('t("previewFooterDesc")');
    expect(settingsSource).toContain("formatFooterCopyright");
  });
});

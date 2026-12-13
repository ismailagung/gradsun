import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = path.resolve(__dirname, "../..");

function readSource(relativePath: string): string {
  return fs.readFileSync(path.join(ROOT, relativePath), "utf8");
}

describe("Global Mobile UI Safeguards (TDD)", () => {
  it("constrains shared DialogContent height and vertical scrolling for short mobile screens", () => {
    const dialogSource = readSource("src/common/components/ui/dialog.tsx");
    expect(dialogSource).toContain("max-h-[90dvh]");
    expect(dialogSource).toContain("overflow-y-auto");
  });

  it("prevents Home hero polaroid card and CTA buttons from clipping on narrow mobile screens", () => {
    const homeSource = readSource("src/app/page.tsx");
    expect(homeSource).toContain("left-2");
    expect(homeSource).not.toContain("absolute -bottom-6 -left-6");
    expect(homeSource).toContain("flex-col sm:flex-row");
  });

  it("guards Contact cards and Gallery header CTA against narrow mobile overflow", () => {
    const contactSource = readSource("src/app/contact/page.tsx");
    const gallerySource = readSource("src/app/gallery/page.tsx");

    expect(contactSource).toContain("min-w-0 flex-1");
    expect(contactSource).toContain("break-words");
    expect(gallerySource).toContain("h-11 sm:h-8");
  });

  it("ensures Order Tracker and Proofing Grid have thumb-friendly mobile CTAs, 2-col timeline, and non-overflowing detail rows", () => {
    const trackerSource = readSource("src/modules/reservations/components/order-tracker-view.tsx");
    const proofingSource = readSource("src/modules/galleries/components/proofing-grid.tsx");

    expect(trackerSource).toContain("grid-cols-2 sm:grid-cols-3 lg:grid-cols-6");
    expect(trackerSource).toContain("flex items-center gap-2 flex-wrap");
    expect(trackerSource).toContain("h-11 sm:h-9");
    expect(trackerSource).toContain("h-11 sm:h-10");
    expect(proofingSource).toContain("h-11 sm:h-8");
  });

  it("keeps Booking Flow, Terms Dialog, and Time Picker ergonomic on mobile screens", () => {
    const bookingSource = readSource(
      "src/modules/reservations/components/packages-booking-flow.tsx",
    );
    const termsSource = readSource("src/modules/reservations/components/booking-terms-dialog.tsx");
    const timePickerSource = readSource(
      "src/modules/reservations/components/time-picker-control.tsx",
    );

    expect(bookingSource).toContain("p-4 sm:p-6");
    expect(bookingSource).toContain("min-w-0 truncate");
    expect(termsSource).toContain("h-11 sm:h-8");
    expect(timePickerSource).toContain("max-w-[calc(100vw-3rem)]");
  });

  it("prevents Admin Calendar, Packages dialog, Dashboard status strip, and Gallery CMS header from squeezing on mobile", () => {
    const calendarSource = readSource(
      "src/modules/schedules/components/admin-calendar-manager.tsx",
    );
    const packagesSource = readSource("src/modules/packages/components/admin-packages-manager.tsx");
    const dashboardSource = readSource(
      "src/modules/reservations/components/admin-dashboard-view.tsx",
    );
    const cmsGallerySource = readSource("src/modules/content/components/cms-gallery-editor.tsx");

    expect(calendarSource).toContain("h-14 sm:h-20 md:h-24");
    expect(calendarSource).toContain("gap-1 sm:gap-1.5");
    expect(packagesSource).toContain("grid-cols-1 sm:grid-cols-2 gap-4");
    expect(dashboardSource).toContain("grid-cols-2 sm:grid-cols-4");
    expect(dashboardSource).toContain("grid-cols-1 sm:grid-cols-2 gap-2");
    expect(dashboardSource).toContain("md:hidden space-y-3");
    expect(dashboardSource).toContain("hidden md:block");
    expect(dashboardSource).toContain("h-9 sm:h-6");
    expect(cmsGallerySource).toContain("flex-col sm:flex-row sm:items-center justify-between");

    const adminShellSource = readSource("src/common/components/admin-shell.tsx");
    expect(adminShellSource).toContain("min-w-0");
    expect(adminShellSource).toContain('href="/admin/password"');
  });

  it("provides mobile card views and 44px mobile CTA targets across admin managers and storefront header", () => {
    const siteHeaderSource = readSource("src/common/components/shared/site-header.tsx");
    const passwordFormSource = readSource(
      "src/modules/auth/components/password-management-form.tsx",
    );
    const packagesSource = readSource("src/modules/packages/components/admin-packages-manager.tsx");
    const galleriesSource = readSource(
      "src/modules/galleries/components/admin-galleries-manager.tsx",
    );
    const testimonialsSource = readSource(
      "src/modules/testimonials/components/admin-testimonials-manager.tsx",
    );
    const bookingsSource = readSource(
      "src/modules/reservations/components/admin-bookings-manager.tsx",
    );

    expect(siteHeaderSource).toContain("h-9 px-3 text-xs sm:h-9 sm:px-4 sm:text-sm");
    expect(passwordFormSource).toContain("h-11 w-full sm:h-8 sm:w-auto");
    expect(packagesSource).toContain("md:hidden space-y-3");
    expect(galleriesSource).toContain("md:hidden space-y-3");
    expect(testimonialsSource).toContain("md:hidden space-y-3 p-4");
    expect(bookingsSource).toContain("md:hidden space-y-3");
  });

  it("includes custom Gradsun favicon assets replacing the Next.js default icon", () => {
    const iconPng = fs.statSync(path.join(ROOT, "src/app/icon.png"));
    const appleIconPng = fs.statSync(path.join(ROOT, "src/app/apple-icon.png"));
    const faviconBuffer = fs.readFileSync(path.join(ROOT, "public/favicon.ico"));

    expect(iconPng.size).toBeGreaterThan(1000);
    expect(appleIconPng.size).toBeGreaterThan(1000);
    // Standard ICO header: reserved (0x0000), type (0x0001)
    expect(faviconBuffer.readUInt16LE(0)).toBe(0);
    expect(faviconBuffer.readUInt16LE(2)).toBe(1);
    expect(faviconBuffer.readUInt16LE(4)).toBe(3);
  });
});

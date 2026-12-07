import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { getAdminMobileDockItems } from "@/common/components/admin-mobile-dock";
import { getPublicMobileDockItems } from "@/common/components/shared/main-nav";

const ROOT = path.resolve(__dirname, "../..");

describe("Mobile Floating Pill Navigation Dock", () => {
  describe("Public mobile dock configuration", () => {
    it("exposes 5 concise public navigation targets with active matching and featured center reservation", () => {
      const items = getPublicMobileDockItems("/portfolio", (key) => `nav.${key}`);

      expect(items).toHaveLength(5);
      expect(items.map((item) => item.href)).toEqual([
        "/",
        "/gallery",
        "/packages",
        "/track-order",
        "/contact",
      ]);
      expect(items.map((item) => item.label)).toEqual([
        "nav.home",
        "nav.portfolio",
        "nav.mobilePackages",
        "nav.mobileTrackOrder",
        "nav.contact",
      ]);
      expect(items.find((item) => item.href === "/gallery")?.active).toBe(true);
      expect(items.find((item) => item.href === "/")?.active).toBe(false);
      expect(items[2]?.href).toBe("/packages");
      expect(items[2]?.featured).toBe(true);
      expect(items.filter((item) => item.featured)).toHaveLength(1);
    });
  });

  describe("Admin horizontal scrollable bottom bar configuration", () => {
    it("includes all Operations, CMS, Account, Storefront, and Sign Out items in one scrollable strip", () => {
      const tNav = (key: string) => `adminNav.${key}`;

      const items = getAdminMobileDockItems("/admin/content/gallery", tNav);
      expect(items.map((item) => item.href)).toEqual([
        "/admin",
        "/admin/bookings",
        "/admin/calendar",
        "/admin/packages",
        "/admin/customers",
        "/admin/settings",
        "/admin/content",
        "/admin/content/gallery",
        "/admin/content/packages",
        "/admin/content/testimonials",
        "/admin/password",
        "/",
        undefined,
      ]);

      expect(items.find((item) => item.href === "/admin/content/gallery")?.active).toBe(true);
      expect(items.find((item) => item.href === "/admin/content")?.active).toBe(false);
      expect(items.at(-1)?.key).toBe("signout");
    });

    it("highlights active Operations routes accurately", () => {
      const tNav = (key: string) => `adminNav.${key}`;
      const items = getAdminMobileDockItems("/admin/settings", tNav);

      expect(items.find((item) => item.href === "/admin/settings")?.active).toBe(true);
      expect(items.find((item) => item.href === "/admin")?.active).toBe(false);
    });
  });

  describe("Component wiring & safe bottom spacing", () => {
    it("renders MobileFloatingDock as a rounded-full mobile-only capsule with min-h-12 tap targets", () => {
      const dockSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/shared/mobile-floating-dock.tsx"),
        "utf8",
      );

      expect(dockSource).toContain("md:hidden");
      expect(dockSource).toContain("rounded-full");
      expect(dockSource).toContain("min-h-12");
      expect(dockSource).toContain("item.featured");
      expect(dockSource).not.toContain("<button");
    });

    it("mounts public dock in SiteHeader outside sticky backdrop header and adds footer mobile clearance", () => {
      const headerSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/shared/site-header.tsx"),
        "utf8",
      );
      const footerSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/shared/site-footer.tsx"),
        "utf8",
      );

      expect(headerSource).toContain("PublicMobileDock");
      expect(footerSource).toContain("pb-24 md:pb-8");
    });

    it("mounts horizontal scrollable AdminMobileDock in AdminShell and keeps SidebarTrigger desktop-only", () => {
      const adminShellSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/admin-shell.tsx"),
        "utf8",
      );
      const adminDockSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/admin-mobile-dock.tsx"),
        "utf8",
      );

      const dockSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/shared/mobile-floating-dock.tsx"),
        "utf8",
      );

      expect(adminShellSource).toContain("AdminMobileDock");
      expect(adminShellSource).toContain("pb-24 md:pb-4");
      expect(adminShellSource).toContain("hidden md:inline-flex");

      expect(dockSource).toContain("overflow-x-auto");
      expect(dockSource).toContain("scrollIntoView");
      expect(dockSource).toContain("md:hidden");
      expect(dockSource).toContain("SCROLL_INDICATOR_DOTS");
      expect(dockSource).toContain("activeScrollDot");
      expect(adminDockSource).toContain("scrollable");
      expect(adminDockSource).toContain("authClient.signOut");
      expect(adminDockSource).not.toContain("<Sheet");
    });
  });
});

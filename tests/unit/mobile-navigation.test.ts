import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  getAdminMobileDockItems,
  isAdminMobileMenuRoute,
} from "@/common/components/admin-mobile-dock";
import { getPublicMobileDockItems } from "@/common/components/shared/main-nav";

const ROOT = path.resolve(__dirname, "../..");

describe("Mobile Floating Pill Navigation Dock", () => {
  describe("Public mobile dock configuration", () => {
    it("exposes 5 concise public navigation targets with active matching", () => {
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

  describe("Admin mobile dock configuration", () => {
    it("highlights Dashboard, Bookings, Calendar, and CMS across sub-routes", () => {
      const tNav = (key: string) => `adminNav.${key}`;

      const dashItems = getAdminMobileDockItems("/admin", tNav);
      expect(dashItems.find((item) => item.key === "overview")?.active).toBe(true);
      expect(dashItems.find((item) => item.key === "cms")?.active).toBe(false);

      const cmsSubItems = getAdminMobileDockItems("/admin/content/gallery", tNav);
      expect(cmsSubItems.find((item) => item.key === "cms")?.active).toBe(true);
      expect(cmsSubItems.find((item) => item.key === "overview")?.active).toBe(false);
    });

    it("detects drawer-accessible secondary admin routes for the Menu pill", () => {
      expect(isAdminMobileMenuRoute("/admin/packages")).toBe(true);
      expect(isAdminMobileMenuRoute("/admin/customers")).toBe(true);
      expect(isAdminMobileMenuRoute("/admin/settings")).toBe(true);
      expect(isAdminMobileMenuRoute("/admin/password")).toBe(true);
      expect(isAdminMobileMenuRoute("/admin/galleries")).toBe(true);
      expect(isAdminMobileMenuRoute("/admin/bookings")).toBe(false);
      expect(isAdminMobileMenuRoute("/admin/content/packages")).toBe(false);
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

    it("mounts complete AdminMobileDock bottom hub in AdminShell and hides desktop SidebarTrigger on mobile", () => {
      const adminShellSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/admin-shell.tsx"),
        "utf8",
      );
      const adminDockSource = fs.readFileSync(
        path.join(ROOT, "src/common/components/admin-mobile-dock.tsx"),
        "utf8",
      );

      expect(adminShellSource).toContain("AdminMobileDock currentUser={currentUser}");
      expect(adminShellSource).toContain("pb-24 md:pb-4");
      expect(adminShellSource).toContain("hidden md:inline-flex");

      expect(adminDockSource).toContain("getAdminNavGroups");
      expect(adminDockSource).toContain('side="bottom"');
      expect(adminDockSource).toContain("/admin/password");
      expect(adminDockSource).toContain("authClient.signOut");
      expect(adminDockSource).toContain("md:hidden");
    });
  });
});

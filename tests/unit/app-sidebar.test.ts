import { describe, expect, it } from "vitest";
import { getAdminNavGroups } from "@/common/components/app-sidebar";
import { isAdminNavItemActive } from "@/common/components/nav-main";

describe("Admin App Sidebar Navigation Structure (TDD)", () => {
  it("provides two distinct categories: Studio Operations and Content Management", () => {
    const groups = getAdminNavGroups((key: string) => key);
    expect(groups).toHaveLength(2);
    expect(groups[0]?.labelKey).toBe("sectionOperations");
    expect(groups[1]?.labelKey).toBe("sectionContent");
  });

  it("retains core operational pages inside Studio Operations", () => {
    const groups = getAdminNavGroups((key: string) => key);
    const operationsGroup = groups[0];
    expect(operationsGroup).toBeDefined();

    const urls = operationsGroup?.items.map((i) => i.url);
    expect(urls).toEqual([
      "/admin",
      "/admin/bookings",
      "/admin/calendar",
      "/admin/packages",
      "/admin/customers",
      "/admin/settings",
    ]);
  });

  it("contains curated public portal management pages inside Content Management", () => {
    const groups = getAdminNavGroups((key: string) => key);
    const contentGroup = groups[1];
    expect(contentGroup).toBeDefined();

    const urls = contentGroup?.items.map((i) => i.url);
    expect(urls).toEqual([
      "/admin/content",
      "/admin/content/gallery",
      "/admin/content/packages",
      "/admin/content/testimonials",
    ]);
  });

  it("highlights only the active admin page route without false matches", () => {
    expect(isAdminNavItemActive("/admin", "/admin")).toBe(true);
    expect(isAdminNavItemActive("/admin/packages", "/admin")).toBe(false);
    expect(isAdminNavItemActive("/admin/packages", "/admin/packages")).toBe(true);
    expect(isAdminNavItemActive("/admin/content/packages", "/admin/content")).toBe(false);
    expect(isAdminNavItemActive("/admin/content/packages", "/admin/content/packages")).toBe(true);
  });

  it("defaults app locale to id-ID while keeping admin sidebar page terms in English", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");

    const reqCfg = fs.readFileSync(path.join(process.cwd(), "src/i18n/request.ts"), "utf-8");
    expect(reqCfg).toContain('"id-ID"');

    const idJson = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/id-ID.json"), "utf-8"),
    ) as { adminNav: Record<string, string> };

    expect(idJson.adminNav.dashboard).toBe("Dashboard");
    expect(idJson.adminNav.bookings).toBe("Bookings");
    expect(idJson.adminNav.calendar).toBe("Calendar");
    expect(idJson.adminNav.packages).toBe("Master Packages");
    expect(idJson.adminNav.customers).toBe("Customers");
    expect(idJson.adminNav.generalSettings).toBe("General Settings");
    expect(idJson.adminNav.changePassword).toBe("Change Password");
    expect(idJson.adminNav.contentHome).toBe("Home Page");
    expect(idJson.adminNav.contentGallery).toBe("Gallery Page");
    expect(idJson.adminNav.contentPackages).toBe("Packages Page");
    expect(idJson.adminNav.contentTestimonials).toBe("Testimonials");
  });

  it("omits the static studioStatus indicator from AppSidebar and message dictionaries", async () => {
    const fs = await import("node:fs");
    const path = await import("node:path");

    const sidebarSource = fs.readFileSync(
      path.join(process.cwd(), "src/common/components/app-sidebar.tsx"),
      "utf-8",
    );
    const idJson = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/id-ID.json"), "utf-8"),
    ) as { adminNav: Record<string, string> };
    const enJson = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "messages/en-US.json"), "utf-8"),
    ) as { adminNav: Record<string, string> };

    expect(sidebarSource).not.toContain("studioStatus");
    expect(idJson.adminNav.studioStatus).toBeUndefined();
    expect(enJson.adminNav.studioStatus).toBeUndefined();
  });
});

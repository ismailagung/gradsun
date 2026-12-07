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
});

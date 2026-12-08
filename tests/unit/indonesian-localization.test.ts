import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_GALLERY_CONTENT,
  DEFAULT_HOME_CONTENT,
  DEFAULT_PACKAGES_CONTENT,
} from "@/modules/content/schemas/content-settings.schema";
import { DEFAULT_GENERAL_SETTINGS } from "@/modules/settings/schemas/general-settings.schema";

describe("Full Indonesian Localization Coverage (TDD)", () => {
  const idJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "messages/id-ID.json"), "utf-8"),
  ) as Record<string, Record<string, string>>;
  const enJson = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "messages/en-US.json"), "utf-8"),
  ) as Record<string, Record<string, string>>;

  it("localizes storefront navigation and key UI labels away from English", () => {
    expect(idJson.nav?.portfolio).not.toBe(enJson.nav?.portfolio);
    expect(idJson.hero?.badgeTitle).not.toBe(enJson.hero?.badgeTitle);
    expect(idJson.hero?.secondaryCta).not.toContain("Gallery");
    expect(idJson.landingPortfolio?.tag).not.toContain("Gallery");
    expect(idJson.footer?.staffPortal).not.toBe(enJson.footer?.staffPortal);
    expect(idJson.footer?.ownerValue).not.toBe(enJson.footer?.ownerValue);
    expect(idJson.contactPage?.categoryBasecamp).not.toBe(enJson.contactPage?.categoryBasecamp);
    expect(idJson.adminDashboard?.statusPending).not.toBe(enJson.adminDashboard?.statusPending);
    expect(idJson.adminCalendar?.legendPending).not.toBe(enJson.adminCalendar?.legendPending);
    expect(idJson.adminSettings?.placeholderCopyright).not.toBe(
      enJson.adminSettings?.placeholderCopyright,
    );
  });

  it("uses Indonesian defaults for CMS Home, Gallery, and Packages schemas", () => {
    expect(DEFAULT_HOME_CONTENT.hero.headline).not.toContain("Every *Milestone*");
    expect(DEFAULT_HOME_CONTENT.hero.primaryCta).not.toBe("Book Your Session");
    expect(DEFAULT_HOME_CONTENT.gallerySection.title).not.toBe("Recent Graduation Highlights");
    expect(DEFAULT_HOME_CONTENT.packagesSection.title).not.toBe("Graduation Photo Packages");
    expect(DEFAULT_HOME_CONTENT.testimonialsSection.title).not.toBe("What Our Clients Say");
    expect(DEFAULT_GALLERY_CONTENT.title).not.toBe("The Gradsun Gallery");
    expect(DEFAULT_GALLERY_CONTENT.tag).not.toBe("Fine-Art Archives");
    expect(DEFAULT_PACKAGES_CONTENT.title).not.toBe("Reserve Your Golden Hour Chapter");
    expect(DEFAULT_PACKAGES_CONTENT.cards[0]?.customFeatures[0]).not.toContain("All unedited");
  });

  it("uses Indonesian defaults for General Settings branding, footer, and order policies", () => {
    expect(DEFAULT_GENERAL_SETTINGS.branding.brandTagline).not.toBe("Graduation & Portraiture");
    expect(DEFAULT_GENERAL_SETTINGS.footer.description).not.toContain("Timeless editorial");
    expect(DEFAULT_GENERAL_SETTINGS.footer.copyrightText).not.toBe("All rights reserved.");
    expect(DEFAULT_GENERAL_SETTINGS.orders.bankTransferInstructions).not.toContain(
      "Please include your Booking Code",
    );
    expect(DEFAULT_GENERAL_SETTINGS.orders.termsAndConditions).not.toContain("non-refundable");
  });

  it("wires Indonesian copyCode and copiedCode labels into the booking confirmation dialog", () => {
    const packagesPageSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/packages/page.tsx"),
      "utf-8",
    );
    expect(packagesPageSource).toContain('copyCode: tPkg("copyCode")');
    expect(packagesPageSource).toContain('copiedCode: tPkg("copiedCode")');
  });

  it("eliminates hardcoded English package count labels in admin packages manager", () => {
    const managerSource = fs.readFileSync(
      path.join(process.cwd(), "src/modules/packages/components/admin-packages-manager.tsx"),
      "utf-8",
    );
    expect(managerSource).not.toContain("package tier configured");
    expect(managerSource).not.toContain("package tiers configured");
  });
});

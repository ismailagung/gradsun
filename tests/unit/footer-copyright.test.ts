import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { formatFooterCopyright } from "@/modules/settings/services/footer-copyright.service";

describe("Footer Copyright Formatting (TDD)", () => {
  it("combines current year, brand name, and CMS copyright notice", () => {
    const result = formatFooterCopyright({
      year: 2026,
      brandName: "Gradsun Studio",
      copyrightText: "All rights reserved.",
      fallbackNotice: "All rights reserved.",
    });

    expect(result).toBe("© 2026 Gradsun Studio. All rights reserved.");
  });

  it("falls back to localized default notice and brand when inputs are blank", () => {
    const result = formatFooterCopyright({
      year: 2026,
      brandName: "   ",
      copyrightText: "",
      fallbackBrandName: "Gradsun Studio",
      fallbackNotice: "Studio rights reserved.",
    });

    expect(result).toBe("© 2026 Gradsun Studio. Studio rights reserved.");
  });

  it("uses current system year when year is omitted", () => {
    const currentYear = new Date().getFullYear();
    const result = formatFooterCopyright({
      brandName: "Atelier Lumiere",
      copyrightText: "Crafted with care.",
      fallbackNotice: "All rights reserved.",
    });

    expect(result).toBe(`© ${currentYear} Atelier Lumiere. Crafted with care.`);
  });

  it("SiteFooter reads CMS copyrightText, brandName, and dynamic current year", () => {
    const footerPath = path.join(process.cwd(), "src/common/components/shared/site-footer.tsx");
    const content = fs.readFileSync(footerPath, "utf-8");

    expect(content).toContain("formatFooterCopyright");
    expect(content).toContain("footer?.copyrightText");
    expect(content).not.toContain('tFoot("copyright")');
  });
});

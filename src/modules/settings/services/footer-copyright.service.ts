export interface FormatFooterCopyrightInput {
  year?: number;
  brandName?: string;
  copyrightText?: string;
  fallbackBrandName?: string;
  fallbackNotice?: string;
}

/**
 * Formats the public footer copyright line using the active year, studio brand name,
 * and configurable CMS copyright suffix.
 */
export function formatFooterCopyright({
  year = new Date().getFullYear(),
  brandName,
  copyrightText,
  fallbackBrandName = "Gradsun Studio",
  fallbackNotice = "All rights reserved.",
}: FormatFooterCopyrightInput): string {
  const resolvedBrand = brandName?.trim() || fallbackBrandName;
  const resolvedNotice = copyrightText?.trim() || fallbackNotice;
  return `© ${year} ${resolvedBrand}. ${resolvedNotice}`;
}

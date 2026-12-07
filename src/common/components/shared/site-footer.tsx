"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import type {
  BrandingSettings,
  FooterSettings,
} from "@/modules/settings/schemas/general-settings.schema";
import { formatFooterCopyright } from "@/modules/settings/services/footer-copyright.service";

interface SiteFooterProps {
  footer?: FooterSettings;
  branding?: BrandingSettings;
}

export function SiteFooter({ footer, branding }: SiteFooterProps) {
  const pathname = usePathname();
  const tNav = useTranslations("nav");
  const tFoot = useTranslations("footer");

  // Omit marketing footer on admin portal and print invoice pages
  if (pathname?.startsWith("/admin") || pathname?.startsWith("/invoice")) {
    return null;
  }

  const logoSrc = branding?.logoUrl || "/gradsun-no-bg.png";
  const brandName = branding?.brandName || tNav("brand");
  const description = footer?.description || tFoot("description");
  const ownerName = footer?.ownerName || tFoot("ownerValue");
  const waUrl = footer?.whatsappUrl || "https://wa.me";
  const igUrl = footer?.instagramUrl || "https://instagram.com";
  const tiktokUrl = footer?.tiktokUrl || "https://tiktok.com";
  const youtubeUrl = footer?.youtubeUrl || "https://youtube.com";
  const showWa = footer?.showWhatsapp ?? true;
  const showIg = footer?.showInstagram ?? true;
  const showTiktok = footer?.showTiktok ?? false;
  const showYoutube = footer?.showYoutube ?? false;
  const copyrightLine = formatFooterCopyright({
    year: new Date().getFullYear(),
    brandName,
    copyrightText: footer?.copyrightText,
    fallbackBrandName: tNav("brand"),
    fallbackNotice: tFoot("copyrightDefault"),
  });

  return (
    <footer className="border-t border-border bg-card pt-14 pb-24 md:pb-8 px-4 sm:px-6 lg:px-8 mt-auto print:hidden">
      <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-3 gap-8 pb-10 border-b border-border">
        {/* Col 1: Brand & Owner */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-3">
            <Image
              src={logoSrc}
              alt={tNav("logoAlt")}
              width={32}
              height={32}
              className="size-8 object-contain"
              unoptimized
            />
            <span className="font-serif text-lg font-semibold tracking-tight text-foreground">
              {brandName}
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
          <div className="pt-2">
            <span className="text-[11px] font-semibold text-foreground uppercase tracking-wider block font-serif">
              {tFoot("ownerTitle")}
            </span>
            <span className="text-xs text-muted-foreground">{ownerName}</span>
          </div>
        </div>

        {/* Col 2: Studio Navigation */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-serif">
            {tFoot("navTitle")}
          </span>
          <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            <Link href="/gallery" className="hover:text-foreground transition-colors">
              {tNav("portfolio")}
            </Link>
            <Link href="/packages" className="hover:text-foreground transition-colors">
              {tNav("packages")}
            </Link>
            <Link href="/track-order" className="hover:text-foreground transition-colors">
              {tNav("trackOrder")}
            </Link>
            <Link href="/contact" className="hover:text-foreground transition-colors">
              {tNav("contact")}
            </Link>
          </div>
        </div>

        {/* Col 3: Contact & Socials */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-serif">
            {tFoot("contactTitle")}
          </span>
          <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            {showIg && (
              <a
                href={igUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                {tFoot("instagram")}
              </a>
            )}
            {showWa && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                {tFoot("whatsapp")}
              </a>
            )}
            {showTiktok && (
              <a
                href={tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                {tFoot("tiktok")}
              </a>
            )}
            {showYoutube && (
              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary transition-colors"
              >
                {tFoot("youtube")}
              </a>
            )}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
        <p>{copyrightLine}</p>
        <div className="flex items-center gap-4">
          <Link href="/terms" className="hover:text-foreground transition-colors">
            {tFoot("terms")}
          </Link>
          <Link href="/login" className="hover:text-primary transition-colors">
            {tFoot("staffPortal")}
          </Link>
        </div>
      </div>
    </footer>
  );
}

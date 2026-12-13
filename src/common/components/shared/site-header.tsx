"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/common/components/ui/button";
import type { BrandingSettings } from "@/modules/settings/schemas/general-settings.schema";
import { MainNav, PublicMobileDock, shouldRenderSiteHeader } from "./main-nav";

interface SiteHeaderProps {
  branding?: BrandingSettings;
}

export function SiteHeader({ branding }: SiteHeaderProps) {
  const pathname = usePathname();
  const tNav = useTranslations("nav");

  if (!shouldRenderSiteHeader(pathname)) {
    return null;
  }

  const logoSrc = branding?.logoUrl || "/gradsun-no-bg.png";
  const brandName = branding?.brandName || tNav("brand");
  const showText = branding?.showBrandText ?? true;

  return (
    <>
      <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 items-center gap-2 sm:gap-3 group">
            <Image
              src={logoSrc}
              alt={tNav("logoAlt")}
              width={56}
              height={56}
              priority
              className="size-12 sm:size-14 object-contain"
              unoptimized
            />
            {showText && (
              <span className="truncate font-serif text-base sm:text-lg font-semibold tracking-tight text-foreground leading-tight group-hover:text-primary transition-colors">
                {brandName}
              </span>
            )}
          </Link>

          <MainNav />

          <div className="flex shrink-0 items-center gap-2">
            <Button
              size="default"
              asChild
              className="h-9 px-3 text-xs sm:h-9 sm:px-4 sm:text-sm rounded-full shadow-xs"
            >
              <Link href="/packages">{tNav("bookSession")}</Link>
            </Button>
          </div>
        </div>
      </header>
      <PublicMobileDock />
    </>
  );
}

"use client";

import { cn } from "cn";
import { Eye, Laptop, Smartphone } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  type BrandingSettings,
  DEFAULT_GENERAL_SETTINGS,
  type FooterSettings,
} from "@/modules/settings/schemas/general-settings.schema";
import { formatFooterCopyright } from "@/modules/settings/services/footer-copyright.service";

export type LivePreviewDevice = "desktop" | "mobile";
export type LivePreviewNavKey = "home" | "gallery" | "packages" | "track";

interface StorefrontHeaderPreviewProps {
  branding?: BrandingSettings;
  isMobile?: boolean;
  activeNav?: LivePreviewNavKey;
}

/**
 * Shared live header matching `SiteHeader` (bare transparent PNG logo, brand title, desktop links, rounded CTA).
 */
export function StorefrontHeaderPreview({
  branding,
  isMobile = false,
  activeNav = "home",
}: StorefrontHeaderPreviewProps) {
  const tNav = useTranslations("nav");
  const logoSrc = branding?.logoUrl || "/gradsun-no-bg.png";
  const brandName = branding?.brandName || tNav("brand");
  const showText = branding?.showBrandText ?? true;

  const navItems: { key: LivePreviewNavKey; label: string }[] = [
    { key: "home", label: tNav("home") },
    { key: "gallery", label: tNav("portfolio") },
    { key: "packages", label: tNav("packages") },
    { key: "track", label: tNav("trackOrder") },
  ];

  return (
    <div className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background/95 px-4 backdrop-blur-xs">
      <div className="flex items-center gap-3 min-w-0">
        <Image
          src={logoSrc}
          alt={tNav("logoAlt")}
          width={44}
          height={44}
          unoptimized
          className="size-10 sm:size-11 shrink-0 object-contain"
        />
        {showText ? (
          <span className="font-serif text-base font-semibold tracking-tight text-foreground truncate">
            {brandName}
          </span>
        ) : null}
      </div>

      {!isMobile ? (
        <div className="hidden sm:flex items-center gap-4 text-xs text-muted-foreground font-medium">
          {navItems.map((item) => (
            <span
              key={item.key}
              className={cn(
                "transition-colors",
                item.key === activeNav && "text-foreground font-semibold",
              )}
            >
              {item.label}
            </span>
          ))}
        </div>
      ) : null}

      <Button type="button" size="sm" className="h-8 rounded-full px-3 text-xs shadow-xs shrink-0">
        <span>{tNav("bookSession")}</span>
      </Button>
    </div>
  );
}

interface StorefrontFooterPreviewProps {
  footer?: FooterSettings;
  branding?: BrandingSettings;
  isMobile?: boolean;
}

/**
 * Shared 3-column footer preview matching `SiteFooter` layout, social toggles, and copyright rules.
 */
export function StorefrontFooterPreview({
  footer,
  branding,
  isMobile = false,
}: StorefrontFooterPreviewProps) {
  const tNav = useTranslations("nav");
  const tFoot = useTranslations("footer");

  const resolvedBranding = branding ?? DEFAULT_GENERAL_SETTINGS.branding;
  const resolvedFooter = footer ?? DEFAULT_GENERAL_SETTINGS.footer;
  const logoSrc = resolvedBranding.logoUrl || "/gradsun-no-bg.png";
  const brandName = resolvedBranding.brandName || tNav("brand");
  const description = resolvedFooter.description || tFoot("description");
  const ownerName = resolvedFooter.ownerName || tFoot("ownerValue");
  const showWa = resolvedFooter.showWhatsapp ?? true;
  const showIg = resolvedFooter.showInstagram ?? true;
  const showTiktok = resolvedFooter.showTiktok ?? false;
  const showYoutube = resolvedFooter.showYoutube ?? false;

  const copyrightLine = formatFooterCopyright({
    year: new Date().getFullYear(),
    brandName,
    copyrightText: resolvedFooter.copyrightText,
    fallbackBrandName: tNav("brand"),
    fallbackNotice: tFoot("copyrightDefault"),
  });

  return (
    <div className="border-t border-border bg-card px-4 py-8 text-left mt-auto">
      <div
        className={cn(
          "grid gap-6 pb-6 border-b border-border",
          isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-3",
        )}
      >
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-2.5">
            <Image
              src={logoSrc}
              alt={tNav("logoAlt")}
              width={32}
              height={32}
              unoptimized
              className="size-8 shrink-0 object-contain"
            />
            <span className="font-serif text-base font-semibold tracking-tight text-foreground">
              {brandName}
            </span>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
          <div className="pt-1">
            <span className="text-[10px] font-semibold text-foreground uppercase tracking-wider block font-serif">
              {tFoot("ownerTitle")}
            </span>
            <span className="text-xs text-muted-foreground">{ownerName}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-serif">
            {tFoot("navTitle")}
          </span>
          <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            <span>{tNav("portfolio")}</span>
            <span>{tNav("packages")}</span>
            <span>{tNav("trackOrder")}</span>
            <span>{tNav("contact")}</span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-foreground uppercase tracking-wider font-serif">
            {tFoot("contactTitle")}
          </span>
          <div className="flex flex-col gap-1.5 text-xs text-muted-foreground">
            {showIg ? <span>{tFoot("instagram")}</span> : null}
            {showWa ? <span>{tFoot("whatsapp")}</span> : null}
            {showTiktok ? <span>{tFoot("tiktok")}</span> : null}
            {showYoutube ? <span>{tFoot("youtube")}</span> : null}
          </div>
        </div>
      </div>

      <div
        className={cn(
          "pt-4 flex items-center justify-between gap-2 text-[11px] text-muted-foreground",
          isMobile ? "flex-col text-center" : "flex-col sm:flex-row",
        )}
      >
        <p>{copyrightLine}</p>
        <div className="flex items-center gap-3">
          <span>{tFoot("terms")}</span>
          <span>{tFoot("staffPortal")}</span>
        </div>
      </div>
    </div>
  );
}

interface LivePreviewFrameProps {
  url: string;
  device: LivePreviewDevice;
  onDeviceChange: (device: LivePreviewDevice) => void;
  activeNav: LivePreviewNavKey;
  branding?: BrandingSettings;
  footer?: FooterSettings;
  children: ReactNode;
}

const DESKTOP_NATIVE_WIDTH = 1280;
const MOBILE_NATIVE_WIDTH = 390;

/**
 * Unified desktop/mobile browser shell for CMS editors featuring authentic header and footer fidelity
 * with proportional viewport scaling so desktop (1280px) and mobile (390px) layouts render at native proportions.
 */
export function LivePreviewFrame({
  url,
  device,
  onDeviceChange,
  activeNav,
  branding,
  footer,
  children,
}: LivePreviewFrameProps) {
  const tCms = useTranslations("adminCms");
  const isMobile = device === "mobile";
  const nativeWidth = isMobile ? MOBILE_NATIVE_WIDTH : DESKTOP_NATIVE_WIDTH;

  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const [contentHeight, setContentHeight] = useState<number>(0);

  useEffect(() => {
    const viewportEl = viewportRef.current;
    const contentEl = contentRef.current;
    if (!viewportEl || !contentEl) return;

    const updateMeasurements = () => {
      setContainerWidth(viewportEl.clientWidth);
      setContentHeight(contentEl.offsetHeight);
    };

    updateMeasurements();

    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateMeasurements);
    observer.observe(viewportEl);
    observer.observe(contentEl);

    return () => observer.disconnect();
  }, []);

  const scale = containerWidth > 0 ? Math.min(1, containerWidth / nativeWidth) : 1;
  const scaledHeight = contentHeight > 0 ? Math.ceil(contentHeight * scale) : undefined;

  return (
    <div className="min-w-0 w-full space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-xl border bg-card shadow-xs">
        <div className="flex items-center gap-1.5">
          <Badge
            variant="outline"
            className="gap-1 border-primary/40 text-primary font-mono text-[10px] uppercase tracking-wider"
          >
            <Eye className="size-3 text-primary animate-pulse" />
            <span>{tCms("previewBadge")}</span>
          </Badge>
          <span className="hidden sm:inline text-[11px] text-muted-foreground">
            {tCms("liveSyncActive")}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant={device === "desktop" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 px-2.5 gap-1 text-xs"
            onClick={() => onDeviceChange("desktop")}
          >
            <Laptop className="size-3.5" />
            <span>{tCms("previewDesktop")}</span>
          </Button>
          <Button
            type="button"
            variant={device === "mobile" ? "secondary" : "ghost"}
            size="sm"
            className="h-8 px-2.5 gap-1 text-xs"
            onClick={() => onDeviceChange("mobile")}
          >
            <Smartphone className="size-3.5" />
            <span>{tCms("previewMobile")}</span>
          </Button>
        </div>
      </div>

      <div
        className={cn(
          "mx-auto min-w-0 max-w-full transition-all duration-300 rounded-2xl border-2 border-border shadow-lg bg-background overflow-hidden",
          isMobile ? "max-w-[390px]" : "w-full",
        )}
      >
        <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/60 text-[11px] text-muted-foreground select-none">
          <div className="flex items-center gap-1.5">
            <div className="size-2 rounded-full bg-rose-400" />
            <div className="size-2 rounded-full bg-amber-400" />
            <div className="size-2 rounded-full bg-emerald-400" />
          </div>
          <div className="font-mono text-[10px] px-2 py-0.5 rounded bg-background/80 border text-muted-foreground truncate max-w-[220px]">
            {`${url} (${device})`}
          </div>
          <div className="size-2" />
        </div>

        <div
          ref={viewportRef}
          className="max-h-[calc(100vh-11rem)] overflow-y-auto overflow-x-hidden bg-background text-foreground"
        >
          <div
            className="overflow-hidden"
            style={{
              width: containerWidth > 0 ? Math.floor(nativeWidth * scale) : "100%",
              height: scaledHeight,
            }}
          >
            <div
              ref={contentRef}
              className="flex flex-col min-h-full bg-background text-foreground origin-top-left"
              style={{
                width: nativeWidth,
                transform: `scale(${scale})`,
              }}
            >
              <StorefrontHeaderPreview
                branding={branding}
                isMobile={isMobile}
                activeNav={activeNav}
              />
              <div className="flex-1 flex flex-col">{children}</div>
              <StorefrontFooterPreview footer={footer} branding={branding} isMobile={isMobile} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { cn } from "cn";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Button } from "@/common/components/ui/button";

export interface MobileDockItem {
  key: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  dividerBefore?: boolean;
  featured?: boolean;
  tone?: "default" | "destructive";
  disabled?: boolean;
  href?: string;
  onClick?: () => void;
}

interface MobileFloatingDockProps {
  ariaLabel: string;
  items: MobileDockItem[];
  scrollable?: boolean;
}

const SCROLL_INDICATOR_DOTS = [0, 1, 2] as const;

export function MobileFloatingDock({
  ariaLabel,
  items,
  scrollable = false,
}: MobileFloatingDockProps) {
  const tCommon = useTranslations("common");
  const scrollerRef = React.useRef<HTMLDivElement | null>(null);
  const activeItemRef = React.useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);
  const activeKey = items.find((item) => item.active)?.key;
  const [activeScrollDot, setActiveScrollDot] = React.useState(0);

  const syncScrollDot = React.useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;

    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    if (maxScroll <= 4) {
      setActiveScrollDot(0);
      return;
    }

    const ratio = scroller.scrollLeft / maxScroll;
    const nextDot = Math.min(
      SCROLL_INDICATOR_DOTS.length - 1,
      Math.max(0, Math.round(ratio * (SCROLL_INDICATOR_DOTS.length - 1))),
    );
    setActiveScrollDot(nextDot);
  }, []);

  React.useEffect(() => {
    if (!scrollable || !activeKey) return;
    activeItemRef.current?.scrollIntoView({
      behavior: "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [scrollable, activeKey]);

  React.useEffect(() => {
    if (!scrollable) return;
    syncScrollDot();

    const scroller = scrollerRef.current;
    if (!scroller || typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver(syncScrollDot);
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scrollable, syncScrollDot]);

  const handleDotClick = (dotIndex: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const maxScroll = scroller.scrollWidth - scroller.clientWidth;
    if (maxScroll <= 0) return;

    const targetLeft = (dotIndex / (SCROLL_INDICATOR_DOTS.length - 1)) * maxScroll;
    scroller.scrollTo({ left: targetLeft, behavior: "smooth" });
  };

  return (
    <nav
      aria-label={ariaLabel}
      className={cn(
        "pointer-events-none fixed inset-x-0 z-40 px-3 md:hidden print:hidden",
        scrollable
          ? "bottom-[max(0.5rem,env(safe-area-inset-bottom))]"
          : "bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
      )}
    >
      <div className="pointer-events-auto mx-auto max-w-md rounded-full border border-border/80 bg-card/90 p-1.5 shadow-lg backdrop-blur-md">
        <div
          ref={scrollerRef}
          onScroll={scrollable ? syncScrollDot : undefined}
          className={cn(
            "flex items-center gap-1 rounded-full",
            scrollable
              ? "overflow-x-auto snap-x snap-proximity [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
              : "justify-between",
          )}
        >
          {items.map((item) => {
            const Icon = item.icon;
            const itemClasses = cn(
              "min-h-12 h-12 rounded-full py-1.5 flex flex-col items-center justify-center gap-0.5 text-[10px] leading-none tracking-tight sm:tracking-wide uppercase transition-all",
              scrollable ? "shrink-0 min-w-[68px] px-2.5 snap-start" : "",
              item.featured
                ? cn(
                    scrollable ? "" : "flex-[1.2] px-2",
                    "bg-primary text-primary-foreground font-semibold shadow-md hover:bg-primary/90 hover:text-primary-foreground",
                    item.active && "ring-2 ring-primary/35 ring-offset-2 ring-offset-card",
                  )
                : cn(
                    scrollable ? "" : "flex-1 px-1",
                    item.tone === "destructive"
                      ? "text-destructive font-medium hover:bg-destructive/10 hover:text-destructive"
                      : item.active
                        ? "bg-secondary text-foreground font-semibold shadow-2xs ring-1 ring-border/70 hover:bg-secondary"
                        : "text-muted-foreground font-medium hover:bg-muted/60 hover:text-foreground",
                  ),
            );

            const iconStrokeWidth = item.active || item.featured ? 2.25 : 1.75;

            if (item.href) {
              return (
                <React.Fragment key={item.key}>
                  {item.dividerBefore ? (
                    <div aria-hidden="true" className="mx-0.5 h-7 w-px shrink-0 bg-border/80" />
                  ) : null}
                  <Button variant="ghost" asChild className={itemClasses}>
                    <Link
                      ref={(node) => {
                        if (item.active) {
                          activeItemRef.current = node;
                        }
                      }}
                      href={item.href}
                      aria-current={item.active ? "page" : undefined}
                    >
                      <Icon className="size-[18px]" strokeWidth={iconStrokeWidth} />
                      <span className="max-w-full truncate">{item.label}</span>
                    </Link>
                  </Button>
                </React.Fragment>
              );
            }

            return (
              <React.Fragment key={item.key}>
                {item.dividerBefore ? (
                  <div aria-hidden="true" className="mx-0.5 h-7 w-px shrink-0 bg-border/80" />
                ) : null}
                <Button
                  ref={(node) => {
                    if (item.active) {
                      activeItemRef.current = node;
                    }
                  }}
                  type="button"
                  variant="ghost"
                  disabled={item.disabled}
                  onClick={item.onClick}
                  aria-pressed={item.active}
                  className={itemClasses}
                >
                  <Icon className="size-[18px]" strokeWidth={iconStrokeWidth} />
                  <span className="max-w-full truncate">{item.label}</span>
                </Button>
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {scrollable ? (
        <div className="pointer-events-auto mx-auto mt-1.5 flex w-fit items-center justify-center gap-1.5 rounded-full bg-background/80 px-2.5 py-1 backdrop-blur-xs shadow-2xs border border-border/50">
          {SCROLL_INDICATOR_DOTS.map((dotIndex) => {
            const isCurrent = activeScrollDot === dotIndex;
            return (
              <Button
                key={`dock-scroll-dot-${dotIndex}`}
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => handleDotClick(dotIndex)}
                aria-label={tCommon("goToSlide", { number: dotIndex + 1 })}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "h-1.5 min-h-1.5 p-0 rounded-full transition-all",
                  isCurrent
                    ? "w-4 bg-primary hover:bg-primary"
                    : "w-1.5 bg-muted-foreground/35 hover:bg-muted-foreground/60",
                )}
              />
            );
          })}
        </div>
      ) : null}
    </nav>
  );
}

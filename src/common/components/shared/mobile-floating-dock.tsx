"use client";

import { cn } from "cn";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/common/components/ui/button";

export interface MobileDockItem {
  key: string;
  label: string;
  icon: LucideIcon;
  active: boolean;
  href?: string;
  onClick?: () => void;
}

interface MobileFloatingDockProps {
  ariaLabel: string;
  items: MobileDockItem[];
}

export function MobileFloatingDock({ ariaLabel, items }: MobileFloatingDockProps) {
  return (
    <nav
      aria-label={ariaLabel}
      className="pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 px-3 md:hidden print:hidden"
    >
      <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-border/80 bg-card/90 p-1.5 shadow-lg backdrop-blur-md">
        {items.map((item) => {
          const Icon = item.icon;
          const itemClasses = cn(
            "min-h-12 h-12 flex-1 rounded-full px-1 py-1.5 flex flex-col items-center justify-center gap-0.5 text-[10px] leading-none tracking-wide uppercase transition-all",
            item.active
              ? "bg-secondary text-foreground font-semibold shadow-2xs ring-1 ring-border/70 hover:bg-secondary"
              : "text-muted-foreground font-medium hover:bg-muted/60 hover:text-foreground",
          );

          if (item.href) {
            return (
              <Button key={item.key} variant="ghost" asChild className={itemClasses}>
                <Link href={item.href} aria-current={item.active ? "page" : undefined}>
                  <Icon className="size-[18px]" strokeWidth={item.active ? 2.25 : 1.75} />
                  <span className="max-w-full truncate">{item.label}</span>
                </Link>
              </Button>
            );
          }

          return (
            <Button
              key={item.key}
              type="button"
              variant="ghost"
              onClick={item.onClick}
              aria-pressed={item.active}
              className={itemClasses}
            >
              <Icon className="size-[18px]" strokeWidth={item.active ? 2.25 : 1.75} />
              <span className="max-w-full truncate">{item.label}</span>
            </Button>
          );
        })}
      </div>
    </nav>
  );
}

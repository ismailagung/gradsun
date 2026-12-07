import { cn } from "cn";
import { Check } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent } from "@/common/components/ui/card";

export interface PackageShowcaseCardProps {
  title: string;
  description?: string | null;
  price: string;
  scope: string;
  duration: string;
  thumbnailUrl: string;
  imageAlt: string;
  badge?: string;
  features: string[];
  /** Optional link target for storefront navigation (Home -> /packages?package=...) */
  href?: string;
  /** Label for link or action CTA in footer */
  ctaLabel?: string;
  /** Interactive selection state for booking wizard Step 1 */
  selected?: boolean;
  onSelect?: () => void;
  selectedLabel?: string;
  /** Optional staggered vertical offset on desktop grids */
  stagger?: boolean;
  /** Optional inactive marker shown inside CMS Live Preview */
  inactiveLabel?: string;
}

/** Shared arched package card rendered consistently across Home, Booking Wizard, and CMS Live Preview. */
export function PackageShowcaseCard({
  title,
  description,
  price,
  scope,
  duration,
  thumbnailUrl,
  imageAlt,
  badge,
  features,
  href,
  ctaLabel,
  selected = false,
  onSelect,
  selectedLabel,
  stagger = false,
  inactiveLabel,
}: PackageShowcaseCardProps) {
  const isSelectable = typeof onSelect === "function";

  return (
    <Card
      onClick={onSelect}
      className={cn(
        "group relative flex flex-col rounded-t-[5rem] rounded-b-2xl border bg-card p-3 shadow-xs transition-all",
        stagger && "lg:translate-y-4",
        isSelectable && "cursor-pointer hover:shadow-md",
        !isSelectable && "hover:shadow-md",
        selected ? "border-primary bg-primary/5 ring-1 ring-primary/40" : "border-border",
        inactiveLabel && "opacity-60 border-dashed",
      )}
    >
      {/* Arched Thumbnail */}
      <div className="relative w-full aspect-[3/4] rounded-t-[4.5rem] rounded-b-xl overflow-hidden bg-muted mb-4">
        <Image
          src={thumbnailUrl || "/logo-bg.jpg"}
          alt={imageAlt}
          fill
          unoptimized
          className="object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {badge ? (
          <Badge className="absolute top-3 left-3 bg-background/90 text-foreground backdrop-blur-xs text-[11px] font-medium shadow-xs border">
            {badge}
          </Badge>
        ) : null}
        {selected ? (
          <div className="absolute top-3 right-3 size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm">
            <Check className="size-3.5" />
          </div>
        ) : null}
        {inactiveLabel ? (
          <Badge
            variant="outline"
            className="absolute bottom-2.5 left-2.5 bg-background/90 border-amber-500/50 text-amber-600 dark:text-amber-400 text-[10px]"
          >
            {inactiveLabel}
          </Badge>
        ) : null}
      </div>

      {/* Card Body */}
      <CardContent className="p-2 flex flex-col flex-1 justify-between gap-3">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-serif text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
              {title}
            </h3>
            <Badge
              variant="outline"
              className="text-xs font-semibold border-primary/40 text-primary shrink-0"
            >
              {price}
            </Badge>
          </div>

          {description ? (
            <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2">
              {description}
            </p>
          ) : null}

          <p className="text-xs font-medium text-foreground/80">{scope}</p>

          {features.length > 0 ? (
            <ul className="space-y-1.5 pt-2 text-xs text-muted-foreground border-t border-border/50">
              {features.map((feat) => (
                <li key={`${title}-${feat}`} className="flex items-start gap-2">
                  <Check className="size-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2">
          <Badge variant="secondary" className="text-[11px] font-normal">
            {duration}
          </Badge>

          {href && ctaLabel ? (
            <Button variant="link" size="sm" asChild className="p-0 h-auto text-xs">
              <Link href={href}>{ctaLabel}</Link>
            </Button>
          ) : isSelectable && ctaLabel ? (
            <Button
              type="button"
              variant={selected ? "default" : "outline"}
              size="sm"
              className="h-7 px-2.5 text-xs"
              onClick={(e) => {
                e.stopPropagation();
                onSelect();
              }}
            >
              {selected && selectedLabel ? selectedLabel : ctaLabel}
            </Button>
          ) : ctaLabel ? (
            <span className="text-[11px] font-medium text-primary">{ctaLabel}</span>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

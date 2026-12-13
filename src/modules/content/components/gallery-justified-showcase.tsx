"use client";

import { X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card } from "@/common/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/common/components/ui/dialog";
import type { GalleryPortfolioItem } from "../schemas/content-settings.schema";
import {
  computeJustifiedGalleryRows,
  type JustifiedGalleryEntry,
} from "../services/justified-gallery.service";
import { ImageZoomStage } from "./image-zoom-stage";

interface GalleryJustifiedShowcaseProps {
  items: GalleryPortfolioItem[];
}

const DEFAULT_CONTAINER_WIDTH = 1200;
const JUSTIFIED_GAP_PX = 20;

export function GalleryJustifiedShowcase({ items }: GalleryJustifiedShowcaseProps) {
  const tCommon = useTranslations("common");
  const containerRef = React.useRef<HTMLDivElement>(null);
  const measuredRatiosRef = React.useRef<Record<string, number>>({});
  const [containerWidth, setContainerWidth] = React.useState<number>(DEFAULT_CONTAINER_WIDTH);
  const [measuredRatios, setMeasuredRatios] = React.useState<Record<string, number>>({});

  React.useEffect(() => {
    const element = containerRef.current;
    if (!element) return;

    const updateWidth = (width: number) => {
      const rounded = Math.round(width);
      if (rounded > 0) {
        setContainerWidth((prev) => (prev === rounded ? prev : rounded));
      }
    };

    updateWidth(element.getBoundingClientRect().width);

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        updateWidth(entry.contentRect.width);
      }
    });
    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const syncImageRatio = React.useCallback((itemId: string, img: HTMLImageElement | null) => {
    if (!img?.naturalWidth || !img.naturalHeight) return;

    const ratio = img.naturalWidth / img.naturalHeight;
    const existing = measuredRatiosRef.current[itemId];
    if (existing !== undefined && Math.abs(existing - ratio) < 0.01) {
      return;
    }

    measuredRatiosRef.current[itemId] = ratio;
    setMeasuredRatios((prev) => ({ ...prev, [itemId]: ratio }));
  }, []);

  const targetRowHeight = containerWidth >= 1024 ? 360 : 300;
  const rows = computeJustifiedGalleryRows(items, measuredRatios, containerWidth, {
    targetRowHeight,
    gap: JUSTIFIED_GAP_PX,
  });

  const renderCardDialog = (
    entry: JustifiedGalleryEntry,
    wrapperStyle: React.CSSProperties,
    sizes: string,
  ) => {
    const { item, aspectRatio } = entry;

    return (
      <div key={item.id} style={wrapperStyle} className="min-w-0">
        <Dialog>
          <DialogTrigger asChild>
            <Card
              style={{ aspectRatio: String(aspectRatio) }}
              className="group relative w-full overflow-hidden rounded-2xl border-border bg-muted p-0 py-0 gap-0 shadow-xs hover:shadow-xl transition-all cursor-pointer"
            >
              <Image
                ref={(node) => {
                  if (node?.complete) {
                    syncImageRatio(item.id, node);
                  }
                }}
                src={item.imageUrl || "/logo-bg.jpg"}
                alt={item.title}
                fill
                sizes={sizes}
                unoptimized
                referrerPolicy="no-referrer"
                onLoad={(event) => syncImageRatio(item.id, event.currentTarget)}
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-foreground/80 via-foreground/15 to-transparent" />
              <Badge
                variant="secondary"
                className="absolute top-3 left-3 text-[10px] py-0.5 px-2.5 bg-background/85 backdrop-blur-xs font-mono"
              >
                {item.category}
              </Badge>
              <div className="pointer-events-none absolute inset-x-0 bottom-0 p-4 flex flex-col gap-0.5 text-left">
                <h3 className="font-serif text-base sm:text-lg font-bold text-background leading-snug line-clamp-1">
                  {item.title}
                </h3>
                {item.description ? (
                  <p className="text-xs text-background/85 leading-relaxed line-clamp-1">
                    {item.description}
                  </p>
                ) : null}
              </div>
            </Card>
          </DialogTrigger>
          <DialogContent
            showCloseButton={false}
            className="max-w-3xl bg-card border-border p-0 overflow-hidden"
          >
            <div className="relative">
              <ImageZoomStage src={item.imageUrl || "/logo-bg.jpg"} alt={item.title} />
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  aria-label={tCommon("close")}
                  className="absolute top-3 right-3 z-30 size-9 rounded-full border border-border/80 bg-background/90 text-foreground shadow-md backdrop-blur-md hover:bg-background"
                >
                  <X className="size-4" />
                </Button>
              </DialogClose>
            </div>
            <div className="p-6 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <DialogTitle className="font-serif text-xl font-bold">{item.title}</DialogTitle>
                <Badge variant="secondary" className="text-xs shrink-0">
                  {item.category}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
                {item.description}
              </DialogDescription>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  };

  return (
    <div ref={containerRef} className="flex flex-col gap-5">
      {rows.map((row) => {
        if (containerWidth < 640) {
          const entry = row.entries[0];
          return renderCardDialog(entry, { width: "100%" }, "100vw");
        }

        if (row.justified) {
          return (
            <div key={row.id} className="flex items-start gap-5">
              {row.entries.map((entry) =>
                renderCardDialog(
                  entry,
                  {
                    flexGrow: entry.aspectRatio,
                    flexShrink: 1,
                    flexBasis: 0,
                  },
                  "(max-width: 1024px) 50vw, 33vw",
                ),
              )}
            </div>
          );
        }

        return (
          <div key={row.id} className="flex flex-wrap items-start gap-5">
            {row.entries.map((entry) => {
              const cardWidth = Math.min(
                containerWidth,
                Math.round(entry.aspectRatio * row.rowHeight),
              );
              return renderCardDialog(
                entry,
                { width: `${cardWidth}px` },
                "(max-width: 1024px) 50vw, 33vw",
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

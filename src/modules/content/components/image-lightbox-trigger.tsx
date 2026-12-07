"use client";

import { cn } from "cn";
import { ZoomIn } from "lucide-react";
import Image from "next/image";
import type * as React from "react";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/common/components/ui/dialog";
import { isValidImagePreviewSrc, normalizeCmsImageUrl } from "../services/image-url.service";

interface ImageLightboxTriggerProps {
  src: string;
  alt: string;
  title: string;
  subtitle?: string | null;
  children: React.ReactNode;
  className?: string;
  /** Stop click propagation when nested inside an interactive card container. */
  stopPropagation?: boolean;
  /** Hide the floating zoom icon badge on compact thumbnail previews. */
  compact?: boolean;
}

export function ImageLightboxTrigger({
  src,
  alt,
  title,
  subtitle,
  children,
  className,
  stopPropagation = false,
  compact = false,
}: ImageLightboxTriggerProps) {
  const normalizedSrc = normalizeCmsImageUrl(src) || "/logo-bg.jpg";
  const resolvedSrc = isValidImagePreviewSrc(normalizedSrc) ? normalizedSrc : "/logo-bg.jpg";

  return (
    <Dialog>
      <div className={cn("group/preview relative", className)}>
        {children}
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            aria-label={alt}
            onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
            className="absolute inset-0 z-10 h-full w-full rounded-none border-0 p-0 hover:bg-transparent dark:hover:bg-transparent focus-visible:ring-inset cursor-zoom-in"
          >
            {!compact ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-2.5 right-2.5 flex size-7 items-center justify-center rounded-full bg-background/85 text-foreground opacity-0 shadow-xs backdrop-blur-xs transition-opacity group-hover/preview:opacity-100"
              >
                <ZoomIn className="size-3.5" />
              </span>
            ) : null}
          </Button>
        </DialogTrigger>
      </div>
      <DialogContent
        className="max-w-2xl bg-card border-border p-0 overflow-hidden"
        onClick={stopPropagation ? (e) => e.stopPropagation() : undefined}
      >
        <div className="relative h-[70vh] max-h-[680px] w-full bg-black">
          <Image
            src={resolvedSrc}
            alt={alt}
            fill
            unoptimized
            referrerPolicy="no-referrer"
            className="object-contain"
          />
        </div>
        <DialogHeader className="p-5 sm:p-6 text-left gap-1">
          <DialogTitle className="font-serif text-lg sm:text-xl font-bold">{title}</DialogTitle>
          {subtitle ? (
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {subtitle}
            </DialogDescription>
          ) : (
            <DialogDescription className="sr-only">{alt}</DialogDescription>
          )}
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Button } from "@/common/components/ui/button";
import {
  buildLoopingSlideEntries,
  getRealIndexFromVirtual,
  normalizeLoopVirtualIndex,
} from "../services/looping-gallery.service";
import {
  computeSwipeDragOffset,
  resolveSingleStepSwipeIndex,
} from "../services/mobile-swipe-carousel.service";

interface LoopingGalleryShowcaseProps {
  children: React.ReactNode;
}

const AXIS_LOCK_THRESHOLD_PX = 8;
const CLICK_SUPPRESSION_THRESHOLD_PX = 10;
const DESKTOP_AUTO_LOOP_MS = 4000;

export function LoopingGalleryShowcase({ children }: LoopingGalleryShowcaseProps) {
  const tCommon = useTranslations("common");
  const rawSlides = React.Children.toArray(children);
  const buffer = React.useMemo(() => buildLoopingSlideEntries(rawSlides), [rawSlides]);

  const [virtualIndex, setVirtualIndex] = React.useState(buffer.baseOffset);
  const [dragOffsetPx, setDragOffsetPx] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);
  const [isHovered, setIsHovered] = React.useState(false);
  const [disableTransition, setDisableTransition] = React.useState(false);

  const dragRef = React.useRef<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    lockedAxis: "x" | "y" | null;
    movedHorizontally: boolean;
    mode: "touch" | "mouse";
  } | null>(null);
  const suppressNextClickRef = React.useRef(false);

  const totalReal = buffer.cycleLength;
  const totalVirtual = buffer.entries.length;
  const boundedVirtualIndex =
    totalVirtual > 0 ? Math.min(totalVirtual - 1, Math.max(0, virtualIndex)) : 0;
  const activeRealIndex = getRealIndexFromVirtual(
    boundedVirtualIndex,
    buffer.baseOffset,
    totalReal,
  );

  React.useEffect(() => {
    setDisableTransition(true);
    setVirtualIndex(buffer.baseOffset);
    const frameId = requestAnimationFrame(() => setDisableTransition(false));
    return () => cancelAnimationFrame(frameId);
  }, [buffer.baseOffset]);

  const stepBy = React.useCallback(
    (delta: number) => {
      if (totalReal <= 1) return;
      setDisableTransition(false);
      setVirtualIndex((prev) => {
        const next = prev + delta;
        return Math.min(totalVirtual - 1, Math.max(0, next));
      });
    },
    [totalReal, totalVirtual],
  );

  React.useEffect(() => {
    if (!buffer.canLoopDesktop || isHovered || isDragging) return;
    if (typeof window === "undefined") return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const desktopViewport = window.matchMedia("(min-width: 768px)");

    const timer = window.setInterval(() => {
      if (!desktopViewport.matches || reducedMotion.matches) return;
      if (document.querySelector('[data-slot="dialog-content"]')) return;
      stepBy(1);
    }, DESKTOP_AUTO_LOOP_MS);

    return () => window.clearInterval(timer);
  }, [buffer.canLoopDesktop, isHovered, isDragging, stepBy]);

  const handleTransitionEnd = () => {
    if (totalReal <= 1) return;
    if (
      boundedVirtualIndex < buffer.baseOffset ||
      boundedVirtualIndex >= buffer.baseOffset + totalReal
    ) {
      const normalized = normalizeLoopVirtualIndex(boundedVirtualIndex, totalReal);
      setDisableTransition(true);
      setVirtualIndex(normalized);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setDisableTransition(false));
      });
    }
  };

  const beginDrag = (x: number, y: number, mode: "touch" | "mouse") => {
    if (totalReal <= 1) return;
    suppressNextClickRef.current = false;
    dragRef.current = {
      startX: x,
      startY: y,
      currentX: x,
      currentY: y,
      lockedAxis: mode === "mouse" ? "x" : null,
      movedHorizontally: false,
      mode,
    };
  };

  const moveDrag = (x: number, y: number) => {
    const drag = dragRef.current;
    if (!drag) return;

    drag.currentX = x;
    drag.currentY = y;

    const dx = drag.currentX - drag.startX;
    const dy = drag.currentY - drag.startY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (!drag.lockedAxis && (absX > AXIS_LOCK_THRESHOLD_PX || absY > AXIS_LOCK_THRESHOLD_PX)) {
      drag.lockedAxis = absX >= absY ? "x" : "y";
    }

    if (drag.lockedAxis !== "x") {
      return;
    }

    if (absX > CLICK_SUPPRESSION_THRESHOLD_PX) {
      drag.movedHorizontally = true;
      setIsDragging(true);
      setDisableTransition(false);
      setDragOffsetPx(computeSwipeDragOffset(dx, boundedVirtualIndex, totalVirtual));
    }
  };

  const endDrag = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    setIsDragging(false);
    setDragOffsetPx(0);

    if (drag?.lockedAxis !== "x") {
      return;
    }

    if (drag.movedHorizontally) {
      suppressNextClickRef.current = true;
    }

    const dx = drag.currentX - drag.startX;
    const dy = drag.currentY - drag.startY;
    const targetVirtual = resolveSingleStepSwipeIndex({
      currentIndex: boundedVirtualIndex,
      totalItems: totalVirtual,
      deltaX: dx,
      deltaY: dy,
    });

    if (targetVirtual !== boundedVirtualIndex) {
      setDisableTransition(false);
      setVirtualIndex(targetVirtual);
    }
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressNextClickRef.current) return;
    suppressNextClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") {
          setIsHovered(true);
        }
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") {
          setIsHovered(false);
        }
        if (dragRef.current?.mode === "mouse") {
          endDrag();
        }
      }}
    >
      <div
        onTouchStart={(event) => {
          if (event.touches.length === 1) {
            beginDrag(event.touches[0].clientX, event.touches[0].clientY, "touch");
          }
        }}
        onTouchMove={(event) => {
          if (event.touches.length === 1) {
            moveDrag(event.touches[0].clientX, event.touches[0].clientY);
          }
        }}
        onTouchEnd={endDrag}
        onTouchCancel={endDrag}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse" && event.button === 0) {
            beginDrag(event.clientX, event.clientY, "mouse");
          }
        }}
        onPointerMove={(event) => {
          if (event.pointerType === "mouse" && dragRef.current?.mode === "mouse") {
            moveDrag(event.clientX, event.clientY);
          }
        }}
        onPointerUp={(event) => {
          if (event.pointerType === "mouse" && dragRef.current?.mode === "mouse") {
            endDrag();
          }
        }}
        onPointerCancel={() => {
          if (dragRef.current?.mode === "mouse") {
            endDrag();
          }
        }}
        onClickCapture={handleClickCapture}
        className="-mx-3 overflow-x-hidden py-1 touch-pan-y select-none cursor-grab active:cursor-grabbing"
      >
        <div
          onTransitionEnd={handleTransitionEnd}
          style={{
            transform: `translate3d(calc(${-boundedVirtualIndex} * var(--slide-step) + ${dragOffsetPx}px), 0, 0)`,
          }}
          className={cn(
            "flex [--slide-step:100%] md:[--slide-step:50%] lg:[--slide-step:33.333333%]",
            isDragging || disableTransition
              ? "transition-none"
              : "transition-transform duration-300 ease-out",
          )}
        >
          {buffer.entries.map((entry) => (
            <div
              key={entry.key}
              className="shrink-0 basis-full md:basis-1/2 lg:basis-1/3 px-3 min-w-0"
            >
              {entry.item}
            </div>
          ))}
        </div>
      </div>

      {totalReal > 1 ? (
        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            {rawSlides.map((slide, index) => {
              const isCurrent = index === activeRealIndex;
              const dotKey =
                React.isValidElement(slide) && slide.key != null ? String(slide.key) : index;

              return (
                <Button
                  key={`loop-dot-${dotKey}`}
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setDisableTransition(false);
                    setVirtualIndex(buffer.baseOffset + index);
                  }}
                  aria-label={tCommon("goToSlide", { number: index + 1 })}
                  aria-current={isCurrent ? "true" : undefined}
                  className={cn(
                    "h-2 min-h-2 p-0 rounded-full transition-all",
                    isCurrent
                      ? "w-6 bg-primary hover:bg-primary"
                      : "w-2 bg-border hover:bg-muted-foreground/50",
                  )}
                />
              );
            })}
            <span className="ml-1.5 text-xs font-medium text-muted-foreground tabular-nums">
              {tCommon("slideCounter", { current: activeRealIndex + 1, total: totalReal })}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stepBy(-1)}
              aria-label={tCommon("previousSlide")}
              className="size-9 rounded-full"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => stepBy(1)}
              aria-label={tCommon("nextSlide")}
              className="size-9 rounded-full"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

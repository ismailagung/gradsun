"use client";

import { cn } from "cn";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Button } from "@/common/components/ui/button";
import {
  clampCarouselIndex,
  computeSwipeDragOffset,
  resolveSingleStepSwipeIndex,
} from "@/common/lib/swipe-carousel";

interface SingleStepSwipeTrackProps {
  children: React.ReactNode;
  className?: string;
}

const AXIS_LOCK_THRESHOLD_PX = 8;
const CLICK_SUPPRESSION_THRESHOLD_PX = 10;

/**
 * Horizontal paged carousel where every touch or mouse swipe advances or
 * retreats strictly one slide regardless of swipe speed or force.
 */
export function SingleStepSwipeTrack({ children, className }: SingleStepSwipeTrackProps) {
  const tCommon = useTranslations("common");
  const slides = React.Children.toArray(children);
  const totalSlides = slides.length;

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [dragOffsetPx, setDragOffsetPx] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);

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

  const safeIndex = clampCarouselIndex(activeIndex, totalSlides);

  if (totalSlides <= 1) {
    return <div className={className}>{slides}</div>;
  }

  const beginDrag = (x: number, y: number, mode: "touch" | "mouse") => {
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
      setDragOffsetPx(computeSwipeDragOffset(dx, safeIndex, totalSlides));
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
    setActiveIndex(
      resolveSingleStepSwipeIndex({
        currentIndex: safeIndex,
        totalItems: totalSlides,
        deltaX: dx,
        deltaY: dy,
      }),
    );
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressNextClickRef.current) return;
    suppressNextClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  return (
    <div className={className}>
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
        onPointerLeave={() => {
          if (dragRef.current?.mode === "mouse") {
            endDrag();
          }
        }}
        onClickCapture={handleClickCapture}
        className="-mx-1 overflow-x-hidden py-1 touch-pan-y select-none cursor-grab active:cursor-grabbing"
      >
        <div
          style={{
            transform: `translate3d(calc(-${safeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
          className={cn(
            "flex",
            isDragging ? "transition-none" : "transition-transform duration-300 ease-out",
          )}
        >
          {slides.map((slide, index) => (
            <div
              key={
                React.isValidElement(slide) && slide.key != null ? slide.key : `page-slide-${index}`
              }
              className="w-full shrink-0 px-1 min-w-0"
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          {slides.map((slide, index) => {
            const isCurrent = index === safeIndex;
            const dotKey =
              React.isValidElement(slide) && slide.key != null ? String(slide.key) : index;

            return (
              <Button
                key={`paged-dot-${dotKey}`}
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setActiveIndex(index)}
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
            {tCommon("slideCounter", { current: safeIndex + 1, total: totalSlides })}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setActiveIndex((prev) => clampCarouselIndex(prev - 1, totalSlides))}
            disabled={safeIndex === 0}
            aria-label={tCommon("previousSlide")}
            className="size-9 rounded-full"
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => setActiveIndex((prev) => clampCarouselIndex(prev + 1, totalSlides))}
            disabled={safeIndex >= totalSlides - 1}
            aria-label={tCommon("nextSlide")}
            className="size-9 rounded-full"
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

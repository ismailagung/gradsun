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
} from "../services/mobile-swipe-carousel.service";

interface MobileSwipeShowcaseProps {
  children: React.ReactNode;
  desktopGridClassName: string;
}

const AXIS_LOCK_THRESHOLD_PX = 8;
const CLICK_SUPPRESSION_THRESHOLD_PX = 10;

export function MobileSwipeShowcase({ children, desktopGridClassName }: MobileSwipeShowcaseProps) {
  const tCommon = useTranslations("common");
  const slides = React.Children.toArray(children);
  const totalSlides = slides.length;

  const [activeIndex, setActiveIndex] = React.useState(0);
  const [dragOffsetPx, setDragOffsetPx] = React.useState(0);
  const [isDragging, setIsDragging] = React.useState(false);

  const dragStateRef = React.useRef<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    lockedAxis: "x" | "y" | null;
    movedHorizontally: boolean;
  } | null>(null);
  const suppressNextClickRef = React.useRef(false);

  const safeIndex = clampCarouselIndex(activeIndex, totalSlides);

  const handleTouchStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (totalSlides <= 1 || event.touches.length !== 1) return;
    const touch = event.touches[0];
    suppressNextClickRef.current = false;
    dragStateRef.current = {
      startX: touch.clientX,
      startY: touch.clientY,
      currentX: touch.clientX,
      currentY: touch.clientY,
      lockedAxis: null,
      movedHorizontally: false,
    };
  };

  const handleTouchMove = (event: React.TouchEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag || event.touches.length !== 1) return;

    const touch = event.touches[0];
    drag.currentX = touch.clientX;
    drag.currentY = touch.clientY;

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
    }

    setIsDragging(true);
    setDragOffsetPx(computeSwipeDragOffset(dx, safeIndex, totalSlides));
  };

  const finishTouchGesture = () => {
    const drag = dragStateRef.current;
    dragStateRef.current = null;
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
    const nextIndex = resolveSingleStepSwipeIndex({
      currentIndex: safeIndex,
      totalItems: totalSlides,
      deltaX: dx,
      deltaY: dy,
    });
    setActiveIndex(nextIndex);
  };

  const handleClickCapture = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!suppressNextClickRef.current) return;
    suppressNextClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  const handleStep = (delta: number) => {
    setActiveIndex((prev) => clampCarouselIndex(prev + delta, totalSlides));
  };

  return (
    <div>
      <div
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={finishTouchGesture}
        onTouchCancel={finishTouchGesture}
        onClickCapture={handleClickCapture}
        className={cn(
          "-my-1 overflow-x-hidden py-1 touch-pan-y md:m-0 md:overflow-visible md:p-0 md:touch-auto",
          desktopGridClassName,
        )}
      >
        <div
          style={{
            transform: `translate3d(calc(-${safeIndex * 100}% + ${dragOffsetPx}px), 0, 0)`,
          }}
          className={cn(
            "flex md:contents md:transform-none",
            isDragging ? "transition-none" : "transition-transform duration-300 ease-out",
          )}
        >
          {slides.map((slide, index) => (
            <div
              key={React.isValidElement(slide) && slide.key != null ? slide.key : `slide-${index}`}
              className="w-full shrink-0 px-0.5 md:w-auto md:shrink md:px-0 min-w-0"
            >
              {slide}
            </div>
          ))}
        </div>
      </div>

      {totalSlides > 1 ? (
        <div className="mt-5 flex items-center justify-between gap-3 md:hidden">
          <div className="flex items-center gap-1.5">
            {slides.map((slide, index) => {
              const isCurrent = index === safeIndex;
              const dotKey =
                React.isValidElement(slide) && slide.key != null ? String(slide.key) : index;

              return (
                <Button
                  key={`dot-${dotKey}`}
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
              onClick={() => handleStep(-1)}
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
              onClick={() => handleStep(1)}
              disabled={safeIndex >= totalSlides - 1}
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

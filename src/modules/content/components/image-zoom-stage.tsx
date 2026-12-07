"use client";

import { cn } from "cn";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import * as React from "react";
import { Button } from "@/common/components/ui/button";
import { isValidImagePreviewSrc, normalizeCmsImageUrl } from "../services/image-url.service";
import {
  clampPanOffset,
  MAX_ZOOM_SCALE,
  MIN_ZOOM_SCALE,
  type PanOffset,
  stepZoomScale,
  ZOOM_STEP,
} from "../services/zoom-stage.service";

interface ImageZoomStageProps {
  src: string;
  alt: string;
  className?: string;
}

const CLICK_DRAG_THRESHOLD_PX = 5;
const QUICK_TOGGLE_SCALE = 2;

export function ImageZoomStage({ src, alt, className }: ImageZoomStageProps) {
  const tCommon = useTranslations("common");
  const stageRef = React.useRef<HTMLDivElement>(null);
  const dragStartRef = React.useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  const [scale, setScale] = React.useState<number>(MIN_ZOOM_SCALE);
  const [offset, setOffset] = React.useState<PanOffset>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = React.useState(false);

  const normalizedSrc = normalizeCmsImageUrl(src) || "/logo-bg.jpg";
  const resolvedSrc = isValidImagePreviewSrc(normalizedSrc) ? normalizedSrc : "/logo-bg.jpg";

  const applyScale = React.useCallback((nextScale: number) => {
    const rect = stageRef.current?.getBoundingClientRect();
    setScale(nextScale);
    setOffset((prev) => clampPanOffset(prev, nextScale, rect?.width ?? 0, rect?.height ?? 0));
  }, []);

  const handleReset = React.useCallback(() => {
    setScale(MIN_ZOOM_SCALE);
    setOffset({ x: 0, y: 0 });
  }, []);

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    applyScale(stepZoomScale(scale, delta));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: offset.x,
      originY: offset.y,
      moved: false,
    };
    if (scale > MIN_ZOOM_SCALE) {
      setIsDragging(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > CLICK_DRAG_THRESHOLD_PX) {
      drag.moved = true;
    }

    if (scale <= MIN_ZOOM_SCALE || !drag.moved) return;

    const rect = stageRef.current?.getBoundingClientRect();
    setOffset(
      clampPanOffset(
        { x: drag.originX + dx, y: drag.originY + dy },
        scale,
        rect?.width ?? 0,
        rect?.height ?? 0,
      ),
    );
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasClick = !drag.moved;
    dragStartRef.current = null;
    setIsDragging(false);

    if (wasClick) {
      if (scale > MIN_ZOOM_SCALE) {
        handleReset();
      } else {
        applyScale(QUICK_TOGGLE_SCALE);
      }
    }
  };

  const isZoomed = scale > MIN_ZOOM_SCALE;
  const zoomPercent = `${Math.round(scale * 100)}%`;

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={cn(
        "relative h-[70vh] max-h-[680px] w-full overflow-hidden bg-black touch-none select-none",
        isZoomed ? (isDragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in",
        className,
      )}
    >
      <div
        className={cn(
          "relative size-full will-change-transform",
          !isDragging && "transition-transform duration-200 ease-out",
        )}
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`,
        }}
      >
        <Image
          src={resolvedSrc}
          alt={alt}
          fill
          unoptimized
          referrerPolicy="no-referrer"
          draggable={false}
          className="object-contain pointer-events-none"
        />
      </div>

      {/* Floating Zoom Toolbar */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1 rounded-full border border-border bg-background/90 px-2 py-1 shadow-md backdrop-blur-md"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={tCommon("zoomOut")}
          disabled={scale <= MIN_ZOOM_SCALE}
          onClick={() => applyScale(stepZoomScale(scale, -ZOOM_STEP))}
        >
          <ZoomOut className="size-3.5" />
        </Button>

        <span className="min-w-11 text-center font-mono text-[11px] font-medium text-foreground tabular-nums">
          {zoomPercent}
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={tCommon("zoomIn")}
          disabled={scale >= MAX_ZOOM_SCALE}
          onClick={() => applyScale(stepZoomScale(scale, ZOOM_STEP))}
        >
          <ZoomIn className="size-3.5" />
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          aria-label={tCommon("zoomReset")}
          disabled={!isZoomed && offset.x === 0 && offset.y === 0}
          onClick={handleReset}
        >
          <RotateCcw className="size-3.5" />
        </Button>
      </div>
    </div>
  );
}

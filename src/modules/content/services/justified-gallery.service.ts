import type { GalleryPortfolioItem } from "../schemas/content-settings.schema";

export interface JustifiedGalleryEntry {
  item: GalleryPortfolioItem;
  aspectRatio: number;
}

export interface JustifiedGalleryRow {
  id: string;
  entries: JustifiedGalleryEntry[];
  rowHeight: number;
  justified: boolean;
}

export interface JustifiedGalleryOptions {
  targetRowHeight?: number;
  gap?: number;
  mobileBreakpoint?: number;
  minCompleteRowFillRatio?: number;
}

const DEFAULT_TARGET_ROW_HEIGHT = 360;
const DEFAULT_GAP = 20;
const DEFAULT_MOBILE_BREAKPOINT = 640;
const DEFAULT_MIN_COMPLETE_ROW_FILL_RATIO = 0.62;
const MIN_SAFE_RATIO = 0.35;
const MAX_SAFE_RATIO = 3.2;

/**
 * Returns an initial width-to-height ratio estimate before browser image
 * dimensions finish loading.
 */
export function resolveInitialGalleryItemRatio(
  aspectRatio: GalleryPortfolioItem["aspectRatio"],
): number {
  if (aspectRatio === "landscape") return 1.5;
  if (aspectRatio === "square") return 1;
  return 0.8;
}

function clampAspectRatio(ratio: number): number {
  if (!Number.isFinite(ratio) || ratio <= 0) {
    return 0.8;
  }
  return Math.min(MAX_SAFE_RATIO, Math.max(MIN_SAFE_RATIO, ratio));
}

function calculateRowHeight(
  entries: JustifiedGalleryEntry[],
  containerWidth: number,
  gap: number,
): number {
  const ratioSum = entries.reduce((sum, entry) => sum + entry.aspectRatio, 0);
  const availableWidth = Math.max(1, containerWidth - gap * Math.max(0, entries.length - 1));
  return availableWidth / Math.max(MIN_SAFE_RATIO, ratioSum);
}

/**
 * Computes balanced justified photo rows so every card in a row shares the
 * card in a row shares the exact same height while preserving each photo's
 * natural aspect ratio without cropping.
 */
export function computeJustifiedGalleryRows(
  items: GalleryPortfolioItem[],
  measuredRatios: Record<string, number>,
  containerWidth: number,
  options: JustifiedGalleryOptions = {},
): JustifiedGalleryRow[] {
  if (items.length === 0) {
    return [];
  }

  const targetRowHeight = options.targetRowHeight ?? DEFAULT_TARGET_ROW_HEIGHT;
  const gap = options.gap ?? DEFAULT_GAP;
  const mobileBreakpoint = options.mobileBreakpoint ?? DEFAULT_MOBILE_BREAKPOINT;
  const minCompleteRowFillRatio =
    options.minCompleteRowFillRatio ?? DEFAULT_MIN_COMPLETE_ROW_FILL_RATIO;

  const entries: JustifiedGalleryEntry[] = items.map((item) => ({
    item,
    aspectRatio: clampAspectRatio(
      measuredRatios[item.id] ?? resolveInitialGalleryItemRatio(item.aspectRatio),
    ),
  }));

  if (containerWidth < mobileBreakpoint) {
    return entries.map((entry) => ({
      id: entry.item.id,
      entries: [entry],
      rowHeight: Math.round(containerWidth / entry.aspectRatio),
      justified: false,
    }));
  }

  const rows: JustifiedGalleryRow[] = [];
  let currentRow: JustifiedGalleryEntry[] = [];

  for (const entry of entries) {
    const nextRow = [...currentRow, entry];
    const nextRatioSum = nextRow.reduce((sum, item) => sum + item.aspectRatio, 0);
    const nextNaturalWidth = nextRatioSum * targetRowHeight + gap * (nextRow.length - 1);

    if (nextNaturalWidth >= containerWidth && currentRow.length > 0) {
      const currentHeight = calculateRowHeight(currentRow, containerWidth, gap);
      const nextHeight = calculateRowHeight(nextRow, containerWidth, gap);

      const useNextRow =
        Math.abs(nextHeight - targetRowHeight) <= Math.abs(currentHeight - targetRowHeight);

      if (useNextRow) {
        rows.push({
          id: nextRow.map((item) => item.item.id).join("-"),
          entries: nextRow,
          rowHeight: Math.round(nextHeight),
          justified: true,
        });
        currentRow = [];
      } else {
        rows.push({
          id: currentRow.map((item) => item.item.id).join("-"),
          entries: currentRow,
          rowHeight: Math.round(currentHeight),
          justified: true,
        });
        currentRow = [entry];
      }
    } else {
      currentRow = nextRow;
    }
  }

  if (currentRow.length > 0) {
    const remainingRatioSum = currentRow.reduce((sum, item) => sum + item.aspectRatio, 0);
    const naturalWidth = remainingRatioSum * targetRowHeight + gap * (currentRow.length - 1);
    const fillRatio = naturalWidth / Math.max(1, containerWidth);

    if (fillRatio >= minCompleteRowFillRatio && currentRow.length > 1) {
      rows.push({
        id: currentRow.map((item) => item.item.id).join("-"),
        entries: currentRow,
        rowHeight: Math.round(calculateRowHeight(currentRow, containerWidth, gap)),
        justified: true,
      });
    } else {
      const cappedHeight = Math.min(
        Math.round(targetRowHeight * 1.15),
        Math.round(containerWidth / Math.max(MIN_SAFE_RATIO, remainingRatioSum)),
      );
      rows.push({
        id: currentRow.map((item) => item.item.id).join("-"),
        entries: currentRow,
        rowHeight: cappedHeight,
        justified: false,
      });
    }
  }

  return rows;
}

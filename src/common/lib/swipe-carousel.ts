export const SWIPE_COMMIT_THRESHOLD_PX = 20;
const EDGE_DAMPING_FACTOR = 0.35;
const MAX_DRAG_OFFSET_PX = 120;

export function clampCarouselIndex(index: number, totalItems: number): number {
  if (totalItems <= 1) {
    return 0;
  }
  return Math.min(totalItems - 1, Math.max(0, index));
}

export interface ResolveSwipeStepParams {
  currentIndex: number;
  totalItems: number;
  deltaX: number;
  deltaY: number;
  thresholdPx?: number;
}

/**
 * Resolves the next carousel index for a single horizontal swipe gesture.
 * Regardless of swipe velocity or distance past the threshold, the carousel
 * advances or retreats by strictly one item at a time.
 */
export function resolveSingleStepSwipeIndex({
  currentIndex,
  totalItems,
  deltaX,
  deltaY,
  thresholdPx = SWIPE_COMMIT_THRESHOLD_PX,
}: ResolveSwipeStepParams): number {
  const safeIndex = clampCarouselIndex(currentIndex, totalItems);
  if (totalItems <= 1) {
    return 0;
  }

  const absX = Math.abs(deltaX);
  const absY = Math.abs(deltaY);

  if (absX < thresholdPx || absX <= absY) {
    return safeIndex;
  }

  if (deltaX < 0) {
    return clampCarouselIndex(safeIndex + 1, totalItems);
  }

  return clampCarouselIndex(safeIndex - 1, totalItems);
}

/**
 * Applies smooth edge resistance and caps visual drag offset while swiping.
 */
export function computeSwipeDragOffset(
  rawDeltaX: number,
  currentIndex: number,
  totalItems: number,
): number {
  const atStart = currentIndex <= 0 && rawDeltaX > 0;
  const atEnd = currentIndex >= totalItems - 1 && rawDeltaX < 0;
  const adjusted = atStart || atEnd ? rawDeltaX * EDGE_DAMPING_FACTOR : rawDeltaX;

  return Math.min(MAX_DRAG_OFFSET_PX, Math.max(-MAX_DRAG_OFFSET_PX, Math.round(adjusted)));
}

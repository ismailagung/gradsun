export const MIN_ZOOM_SCALE = 1;
export const MAX_ZOOM_SCALE = 3;
export const ZOOM_STEP = 0.5;

export interface PanOffset {
  x: number;
  y: number;
}

/** Clamps a zoom factor to `[MIN_ZOOM_SCALE, MAX_ZOOM_SCALE]` cleanly rounded to 2 decimals. */
export function clampZoomScale(scale: number): number {
  const clamped = Math.min(MAX_ZOOM_SCALE, Math.max(MIN_ZOOM_SCALE, scale));
  return Math.round(clamped * 100) / 100;
}

/** Applies a delta increment/decrement to the current zoom factor within bounds. */
export function stepZoomScale(currentScale: number, delta: number): number {
  return clampZoomScale(currentScale + delta);
}

/** Clamps pan coordinates so the scaled image stays bounded within the viewport container. */
export function clampPanOffset(
  offset: PanOffset,
  scale: number,
  containerWidth: number,
  containerHeight: number,
): PanOffset {
  if (scale <= MIN_ZOOM_SCALE || containerWidth <= 0 || containerHeight <= 0) {
    return { x: 0, y: 0 };
  }

  const maxX = ((scale - 1) * containerWidth) / 2;
  const maxY = ((scale - 1) * containerHeight) / 2;

  return {
    x: Math.min(maxX, Math.max(-maxX, offset.x)),
    y: Math.min(maxY, Math.max(-maxY, offset.y)),
  };
}

import { describe, expect, it } from "vitest";
import {
  clampPanOffset,
  clampZoomScale,
  MAX_ZOOM_SCALE,
  MIN_ZOOM_SCALE,
  stepZoomScale,
} from "@/modules/content/services/zoom-stage.service";

describe("zoom-stage.service", () => {
  it("clamps zoom scale cleanly within [MIN_ZOOM_SCALE, MAX_ZOOM_SCALE]", () => {
    expect(clampZoomScale(0.2)).toBe(MIN_ZOOM_SCALE);
    expect(clampZoomScale(1.5)).toBe(1.5);
    expect(clampZoomScale(5)).toBe(MAX_ZOOM_SCALE);
  });

  it("steps zoom scale cleanly with floating-point rounding", () => {
    expect(stepZoomScale(1, 0.5)).toBe(1.5);
    expect(stepZoomScale(1.5, -0.5)).toBe(1);
    expect(stepZoomScale(1, -0.5)).toBe(MIN_ZOOM_SCALE);
    expect(stepZoomScale(2.75, 0.5)).toBe(MAX_ZOOM_SCALE);
  });

  it("resets pan offset to origin when scale is 1 or less", () => {
    expect(clampPanOffset({ x: 120, y: -80 }, 1, 600, 400)).toEqual({ x: 0, y: 0 });
  });

  it("clamps pan offset proportionally to scaled container dimensions", () => {
    // At scale 2x on a 600x400 stage: maxX = 300, maxY = 200
    expect(clampPanOffset({ x: 450, y: -320 }, 2, 600, 400)).toEqual({ x: 300, y: -200 });
    expect(clampPanOffset({ x: -120, y: 90 }, 2, 600, 400)).toEqual({ x: -120, y: 90 });
  });
});

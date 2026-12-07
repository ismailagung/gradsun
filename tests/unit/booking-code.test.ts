import { describe, expect, it, vi } from "vitest";
import {
  formatBookingCode,
  generateUniqueBookingCode,
  normalizeCodeSegment,
} from "@/modules/reservations/services/booking-code.service";

describe("booking-code.service", () => {
  describe("normalizeCodeSegment", () => {
    it("strips hyphens, whitespace, and symbols and converts to uppercase", () => {
      expect(normalizeCodeSegment(" GS- ")).toBe("GS");
      expect(normalizeCodeSegment("sp-1")).toBe("SP1");
      expect(normalizeCodeSegment("grad_02")).toBe("GRAD02");
      expect(normalizeCodeSegment(null)).toBe("");
      expect(normalizeCodeSegment("   ")).toBe("");
    });
  });

  describe("formatBookingCode", () => {
    it("formats web reservation codes as <ROOT>-<PKG>-<YEAR>-<SERIAL>", () => {
      expect(
        formatBookingCode({
          rootPrefix: "GS-",
          packagePrefix: "SP1",
          year: 2026,
          serialDigits: "4821",
          isManual: false,
        }),
      ).toBe("GS-SP1-2026-4821");
    });

    it("formats manual reservation codes as <ROOT>-<PKG>-M-<YEAR>-<SERIAL>", () => {
      expect(
        formatBookingCode({
          rootPrefix: "GS-",
          packagePrefix: "SP1",
          year: 2026,
          serialDigits: "4912",
          isManual: true,
        }),
      ).toBe("GS-SP1-M-2026-4912");
    });

    it("omits package segment cleanly when packagePrefix is null or empty", () => {
      expect(
        formatBookingCode({
          rootPrefix: "GS-",
          packagePrefix: null,
          year: 2026,
          serialDigits: "4821",
          isManual: false,
        }),
      ).toBe("GS-2026-4821");

      expect(
        formatBookingCode({
          rootPrefix: "GRAD",
          packagePrefix: "",
          year: 2026,
          serialDigits: "4912",
          isManual: true,
        }),
      ).toBe("GRAD-M-2026-4912");
    });
  });

  describe("generateUniqueBookingCode", () => {
    it("retries on collision and returns the first unused code", async () => {
      const isCodeTaken = vi.fn().mockResolvedValueOnce(true).mockResolvedValueOnce(false);

      const code = await generateUniqueBookingCode({
        rootPrefix: "GS-",
        packagePrefix: "GP2",
        date: new Date("2026-11-10T00:00:00.000Z"),
        isManual: false,
        isCodeTaken,
      });

      expect(isCodeTaken).toHaveBeenCalledTimes(2);
      expect(code).toMatch(/^GS-GP2-2026-\d{4}$/);
    });

    it("falls back to timestamp suffix after 5 collisions", async () => {
      const isCodeTaken = vi.fn().mockResolvedValue(true);

      const code = await generateUniqueBookingCode({
        rootPrefix: "GS-",
        packagePrefix: "SP1",
        date: new Date("2026-11-10T00:00:00.000Z"),
        isManual: true,
        isCodeTaken,
      });

      expect(isCodeTaken).toHaveBeenCalledTimes(5);
      expect(code).toMatch(/^GS-SP1-M-2026-\d{4}$/);
    });
  });
});

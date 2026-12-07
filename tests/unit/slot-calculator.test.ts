import { describe, expect, it } from "vitest";
import {
  type BlackoutWindow,
  type ConfirmedSession,
  calculateAvailableHours,
  findFirstAvailableStartTime,
  findNextAvailableDateStr,
  generateAvailableSlots,
  isDateBlackedOut,
  isMinuteWithinOperatingHours,
} from "@/modules/reservations/services/slot-calculator.service";

describe("SlotCalculatorService", () => {
  const defaultOperatingHours = {
    startTime: "09:00",
    endTime: "17:00",
  };

  describe("generateAvailableSlots - Core Functionality", () => {
    it("generates discrete slots with default 15-minute turnaround buffer", () => {
      const result = generateAvailableSlots({
        date: "2025-05-17",
        operatingHours: { startTime: "09:00", endTime: "12:00" },
        sessionDurationMinutes: 60,
      });

      // 09:00 - 10:00 (end 10:00, +15m buffer -> next 10:15)
      // 10:15 - 11:15 (end 11:15, +15m buffer -> next 11:30)
      // 11:30 - 12:30 exceeds 12:00 -> not included
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        startTime: "09:00",
        endTime: "10:00",
        isAvailable: true,
      });
      expect(result[1]).toEqual({
        startTime: "10:15",
        endTime: "11:15",
        isAvailable: true,
      });
    });

    it("supports admin-configurable dynamic turnaround buffers (e.g. 5, 20, 30 minutes)", () => {
      // Test 5-minute buffer
      const slots5m = generateAvailableSlots({
        date: "2025-05-17",
        operatingHours: { startTime: "10:00", endTime: "12:00" },
        sessionDurationMinutes: 45,
        turnaroundMinutes: 5,
      });

      // 10:00 - 10:45 (+5m -> 10:50)
      // 10:50 - 11:35 (+5m -> 11:40)
      // 11:40 - 12:25 exceeds 12:00
      expect(slots5m).toHaveLength(2);
      expect(slots5m[0]?.startTime).toBe("10:00");
      expect(slots5m[0]?.endTime).toBe("10:45");
      expect(slots5m[1]?.startTime).toBe("10:50");
      expect(slots5m[1]?.endTime).toBe("11:35");

      // Test 30-minute buffer (e.g. outdoor session mobility)
      const slots30m = generateAvailableSlots({
        date: "2025-05-17",
        operatingHours: { startTime: "13:00", endTime: "16:00" },
        sessionDurationMinutes: 60,
        turnaroundMinutes: 30,
      });

      // 13:00 - 14:00 (+30m -> 14:30)
      // 14:30 - 15:30 (+30m -> 16:00)
      expect(slots30m).toHaveLength(2);
      expect(slots30m[0]?.startTime).toBe("13:00");
      expect(slots30m[0]?.endTime).toBe("14:00");
      expect(slots30m[1]?.startTime).toBe("14:30");
      expect(slots30m[1]?.endTime).toBe("15:30");
    });

    it("filters out slots that conflict with admin-approved confirmed bookings", () => {
      const confirmedBookings: ConfirmedSession[] = [
        {
          startTime: "10:00",
          endTime: "11:00",
        },
      ];

      const result = generateAvailableSlots({
        date: "2025-05-17",
        operatingHours: { startTime: "09:00", endTime: "13:00" },
        sessionDurationMinutes: 60,
        turnaroundMinutes: 0,
        confirmedBookings,
      });

      // Slots: 09:00-10:00 (avail), 10:00-11:00 (conflict), 11:00-12:00 (avail), 12:00-13:00 (avail)
      expect(result).toHaveLength(4);
      expect(result[0]?.isAvailable).toBe(true);
      expect(result[1]?.isAvailable).toBe(false);
      expect(result[1]?.reasonUnavailable).toBe("CONFIRMED_BOOKING");
      expect(result[2]?.isAvailable).toBe(true);
      expect(result[3]?.isAvailable).toBe(true);
    });

    it("marks all slots unavailable when date falls within blackout dates", () => {
      const blackoutDates: BlackoutWindow[] = [
        {
          startDate: "2025-05-17",
          endDate: "2025-05-17",
          reason: "Studio Maintenance",
        },
      ];

      const result = generateAvailableSlots({
        date: "2025-05-17",
        operatingHours: defaultOperatingHours,
        sessionDurationMinutes: 60,
        blackoutDates,
      });

      expect(result.length).toBeGreaterThan(0);
      for (const slot of result) {
        expect(slot.isAvailable).toBe(false);
        expect(slot.reasonUnavailable).toBe("BLACKOUT_DATE");
      }
    });

    it("handles slots exactly matching closing time", () => {
      const result = generateAvailableSlots({
        date: "2025-05-17",
        operatingHours: { startTime: "17:00", endTime: "18:00" },
        sessionDurationMinutes: 60,
        turnaroundMinutes: 10,
      });

      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        startTime: "17:00",
        endTime: "18:00",
        isAvailable: true,
      });
    });
  });

  describe("generateAvailableSlots - Validation & Boundary Conditions", () => {
    it("throws error when session duration is less than or equal to zero", () => {
      expect(() =>
        generateAvailableSlots({
          date: "2025-05-17",
          operatingHours: defaultOperatingHours,
          sessionDurationMinutes: 0,
        }),
      ).toThrow("Session duration must be greater than 0 minutes");

      expect(() =>
        generateAvailableSlots({
          date: "2025-05-17",
          operatingHours: defaultOperatingHours,
          sessionDurationMinutes: -30,
        }),
      ).toThrow("Session duration must be greater than 0 minutes");
    });

    it("throws error when turnaround buffer is negative", () => {
      expect(() =>
        generateAvailableSlots({
          date: "2025-05-17",
          operatingHours: defaultOperatingHours,
          sessionDurationMinutes: 60,
          turnaroundMinutes: -5,
        }),
      ).toThrow("Turnaround minutes cannot be negative");
    });

    it("throws error when operating hours end time is before or equal to start time", () => {
      expect(() =>
        generateAvailableSlots({
          date: "2025-05-17",
          operatingHours: { startTime: "18:00", endTime: "09:00" },
          sessionDurationMinutes: 60,
        }),
      ).toThrow("Operating hours end time must be after start time");
    });

    it("throws error on invalid time string formats", () => {
      expect(() =>
        generateAvailableSlots({
          date: "2025-05-17",
          operatingHours: { startTime: "invalid", endTime: "18:00" },
          sessionDurationMinutes: 60,
        }),
      ).toThrow("Invalid time format: expected HH:mm");
    });
  });

  describe("isDateBlackedOut", () => {
    const blackouts: BlackoutWindow[] = [
      {
        startDate: "2025-12-24",
        endDate: "2025-12-26",
        reason: "Holiday Break",
      },
    ];

    it("returns true when date is within blackout range inclusive", () => {
      expect(isDateBlackedOut("2025-12-24", blackouts)).toBe(true);
      expect(isDateBlackedOut("2025-12-25", blackouts)).toBe(true);
      expect(isDateBlackedOut("2025-12-26", blackouts)).toBe(true);
    });

    it("returns false when date is outside blackout range", () => {
      expect(isDateBlackedOut("2025-12-23", blackouts)).toBe(false);
      expect(isDateBlackedOut("2025-12-27", blackouts)).toBe(false);
    });

    it("returns false when blackout list is empty or undefined", () => {
      expect(isDateBlackedOut("2025-12-25", [])).toBe(false);
      expect(isDateBlackedOut("2025-12-25")).toBe(false);
    });
  });

  describe("findNextAvailableDateStr", () => {
    const blackouts: BlackoutWindow[] = [
      {
        startDate: "2025-12-24",
        endDate: "2025-12-26",
        reason: "Holiday Break",
      },
    ];

    it("returns startDateStr immediately when not blacked out", () => {
      expect(findNextAvailableDateStr("2025-12-23", blackouts)).toBe("2025-12-23");
    });

    it("advances past a blackout range to the next open date", () => {
      expect(findNextAvailableDateStr("2025-12-24", blackouts)).toBe("2025-12-27");
      expect(findNextAvailableDateStr("2025-12-25", blackouts)).toBe("2025-12-27");
    });

    it("falls back to startDateStr when entire lookahead window is blacked out", () => {
      expect(
        findNextAvailableDateStr(
          "2025-12-24",
          [{ startDate: "2025-12-24", endDate: "2025-12-31", reason: "Closed" }],
          3,
        ),
      ).toBe("2025-12-24");
    });
  });

  describe("Operating Hours Boundary & Option B Logic", () => {
    describe("calculateAvailableHours", () => {
      it("excludes closing hour 18:00 and provides hours 08 through 17 under Option B", () => {
        const hours = calculateAvailableHours("08:00", "18:00");
        expect(hours).toContain("08");
        expect(hours).toContain("16");
        expect(hours).toContain("17");
        expect(hours).not.toContain("18");
        expect(hours).not.toContain("19");
        expect(hours[hours.length - 1]).toBe("17");
      });

      it("limits available hours to 20 when closing at 21:00", () => {
        const hours = calculateAvailableHours("09:00", "21:00");
        expect(hours[0]).toBe("09");
        expect(hours[hours.length - 1]).toBe("20");
        expect(hours).not.toContain("21");
      });

      it("includes closing hour 18 when closing time has minutes > 0 (e.g. 18:30)", () => {
        const hours = calculateAvailableHours("08:00", "18:30");
        expect(hours).toContain("18");
        expect(hours[hours.length - 1]).toBe("18");
      });
    });

    describe("isMinuteWithinOperatingHours", () => {
      it("allows client to pick 17:00 through 17:55 when closing time is 18:00 (Option B)", () => {
        expect(isMinuteWithinOperatingHours("17", "00", "08:00", "18:00")).toBe(true);
        expect(isMinuteWithinOperatingHours("17", "30", "08:00", "18:00")).toBe(true);
        expect(isMinuteWithinOperatingHours("17", "55", "08:00", "18:00")).toBe(true);
      });

      it("rejects booking times at or after closing time 18:00", () => {
        expect(isMinuteWithinOperatingHours("18", "00", "08:00", "18:00")).toBe(false);
        expect(isMinuteWithinOperatingHours("18", "05", "08:00", "18:00")).toBe(false);
        expect(isMinuteWithinOperatingHours("18", "55", "08:00", "18:00")).toBe(false);
      });

      it("rejects booking times before opening hours", () => {
        expect(isMinuteWithinOperatingHours("07", "55", "08:00", "18:00")).toBe(false);
        expect(isMinuteWithinOperatingHours("08", "00", "08:00", "18:00")).toBe(true);
      });

      it("handles half-hour opening and closing boundaries accurately", () => {
        expect(isMinuteWithinOperatingHours("08", "25", "08:30", "18:30")).toBe(false);
        expect(isMinuteWithinOperatingHours("08", "30", "08:30", "18:30")).toBe(true);
        expect(isMinuteWithinOperatingHours("18", "25", "08:30", "18:30")).toBe(true);
        expect(isMinuteWithinOperatingHours("18", "30", "08:30", "18:30")).toBe(false);
        expect(isMinuteWithinOperatingHours("18", "55", "08:30", "18:30")).toBe(false);
      });
    });

    describe("findFirstAvailableStartTime", () => {
      it("prefers preferredTime when it is within operating hours and free of conflicts", () => {
        expect(findFirstAvailableStartTime("08:00", "18:00", 60, [], "16:30")).toBe("16:30");
      });

      it("falls back to earliest open slot when preferredTime conflicts or is outside operating hours", () => {
        expect(
          findFirstAvailableStartTime(
            "08:00",
            "18:00",
            60,
            [{ startTime: "16:00", endTime: "17:30" }],
            "16:30",
          ),
        ).toBe("08:00");
        expect(findFirstAvailableStartTime("08:00", "15:00", 60, [], "16:30")).toBe("08:00");
      });
    });
  });
});

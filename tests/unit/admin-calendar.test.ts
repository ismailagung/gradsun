import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  buildCalendarMonthGrid,
  type CalendarBookingItem,
  groupBookingsByDate,
  groupContiguousDatesToRanges,
  isManualBookingCode,
  subtractDatesFromRange,
} from "@/modules/schedules/services/admin-calendar.service";

describe("Admin Calendar Service & Integration (TDD)", () => {
  it("builds a Sunday-first month grid covering all days of October 2026", () => {
    const grid = buildCalendarMonthGrid(2026, 9); // October 2026 (0-indexed)

    expect(grid.length % 7).toBe(0);
    expect(grid[0]?.dateStr).toBe("2026-09-27");
    expect(grid[0]?.isCurrentMonth).toBe(false);

    const octDays = grid.filter((c) => c.isCurrentMonth);
    expect(octDays).toHaveLength(31);
    expect(octDays[0]?.dateStr).toBe("2026-10-01");
    expect(octDays[30]?.dateStr).toBe("2026-10-31");
  });

  it("groups active bookings by date sorted by startTime and excludes CANCELLED bookings", () => {
    const sampleBookings: CalendarBookingItem[] = [
      {
        id: "1",
        code: "GS-2026-1002",
        dateStr: "2026-10-31",
        startTime: "15:00",
        endTime: "16:00",
        clientName: "Client Two",
        clientPhone: "081200000002",
        clientEmail: "two@example.com",
        instagramHandle: "@two",
        campusName: "UI Depok",
        packageId: "pkg-1",
        packageTitle: "Single Package 1",
        status: "CONFIRMED",
        paymentStatus: "DP_PAID",
        grandTotal: 450000,
        isManual: false,
      },
      {
        id: "2",
        code: "GS-M-2026-1001",
        dateStr: "2026-10-31",
        startTime: "09:00",
        endTime: "10:00",
        clientName: "Client One",
        clientPhone: "081200000001",
        clientEmail: null,
        instagramHandle: null,
        campusName: "ITB",
        packageId: "pkg-1",
        packageTitle: "Single Package 1",
        status: "PENDING_CONFIRMATION",
        paymentStatus: "UNPAID",
        grandTotal: 450000,
        isManual: true,
      },
      {
        id: "3",
        code: "GS-2026-1003",
        dateStr: "2026-10-31",
        startTime: "12:00",
        endTime: "13:00",
        clientName: "Cancelled Client",
        clientPhone: "081200000003",
        clientEmail: null,
        instagramHandle: null,
        campusName: null,
        packageId: "pkg-1",
        packageTitle: "Single Package 1",
        status: "CANCELLED",
        paymentStatus: "UNPAID",
        grandTotal: 450000,
        isManual: false,
      },
    ];

    const grouped = groupBookingsByDate(sampleBookings);
    const oct31 = grouped["2026-10-31"] ?? [];

    expect(oct31).toHaveLength(2);
    expect(oct31[0]?.code).toBe("GS-M-2026-1001");
    expect(oct31[1]?.code).toBe("GS-2026-1002");
  });

  it("merges contiguous selected date strings into minimal ranges", () => {
    const ranges = groupContiguousDatesToRanges([
      "2026-10-15",
      "2026-10-10",
      "2026-10-11",
      "2026-10-12",
    ]);

    expect(ranges).toEqual([
      { startDate: "2026-10-10", endDate: "2026-10-12" },
      { startDate: "2026-10-15", endDate: "2026-10-15" },
    ]);
  });

  it("identifies manual booking codes cleanly", () => {
    expect(isManualBookingCode("GS-M-2026-4912")).toBe(true);
    expect(isManualBookingCode("GS-SP1-M-2026-4912")).toBe(true);
    expect(isManualBookingCode("GRAD-M-2026-0001")).toBe(true);
    expect(isManualBookingCode("GS-2026-4912")).toBe(false);
    expect(isManualBookingCode("GS-SP1-2026-4912")).toBe(false);
  });

  it("splits or trims a blackout range cleanly when unlocking partial dates", () => {
    // Unlock middle day Dec 15 from Dec 13-19 -> Dec 13-14 and Dec 16-19
    expect(subtractDatesFromRange("2026-12-13", "2026-12-19", new Set(["2026-12-15"]))).toEqual([
      { startDate: "2026-12-13", endDate: "2026-12-14" },
      { startDate: "2026-12-16", endDate: "2026-12-19" },
    ]);

    // Unlock multiple non-contiguous days Dec 14 and Dec 18-19
    expect(
      subtractDatesFromRange(
        "2026-12-13",
        "2026-12-19",
        new Set(["2026-12-14", "2026-12-18", "2026-12-19"]),
      ),
    ).toEqual([
      { startDate: "2026-12-13", endDate: "2026-12-13" },
      { startDate: "2026-12-15", endDate: "2026-12-17" },
    ]);

    // Unlock entire single-day blackout -> empty array
    expect(subtractDatesFromRange("2026-12-13", "2026-12-13", new Set(["2026-12-13"]))).toEqual([]);
  });

  it("moves blackout management out of General Settings into dedicated /admin/calendar page", () => {
    const calendarPagePath = path.join(process.cwd(), "src/app/admin/calendar/page.tsx");
    const settingsPageSource = fs.readFileSync(
      path.join(process.cwd(), "src/app/admin/settings/page.tsx"),
      "utf-8",
    );
    const settingsManagerSource = fs.readFileSync(
      path.join(process.cwd(), "src/modules/settings/components/general-settings-manager.tsx"),
      "utf-8",
    );

    expect(fs.existsSync(calendarPagePath)).toBe(true);
    expect(settingsPageSource).not.toContain("GetBlackoutDatesUseCase");
    expect(settingsManagerSource).not.toContain("BlackoutDatesPanel");
    expect(settingsManagerSource).not.toContain("tabSchedules");
  });
});

import type { BlackoutDateRecord } from "../use-cases/get-blackout-dates.use-case";

export interface CalendarBookingItem {
  id: string;
  code: string;
  dateStr: string;
  startTime: string;
  endTime: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string | null;
  instagramHandle: string | null;
  campusName: string | null;
  packageId: string;
  packageTitle: string;
  status: string;
  paymentStatus: string;
  grandTotal: number;
  isManual: boolean;
}

export interface CalendarDayCell {
  dateStr: string;
  dayNumber: number;
  dayOfWeek: number;
  isCurrentMonth: boolean;
}

/** Formats a UTC-based Date or year/month/day into YYYY-MM-DD. */
function formatUtcDateParts(year: number, monthIndex: number, day: number): string {
  const d = new Date(Date.UTC(year, monthIndex, day));
  return d.toISOString().slice(0, 10);
}

/** Returns true when a booking code follows the manual off-web reservation prefix pattern. */
export function isManualBookingCode(code: string): boolean {
  return /^[A-Z0-9]+(?:-[A-Z0-9]+)*-M-\d{4}-/i.test(code);
}

/** Builds a Sunday-first month calendar grid (35 or 42 cells) for the given year and 0-indexed month. */
export function buildCalendarMonthGrid(year: number, monthIndex: number): CalendarDayCell[] {
  const firstDayUtc = new Date(Date.UTC(year, monthIndex, 1));
  const startOffset = firstDayUtc.getUTCDay(); // 0 (Sunday) .. 6 (Saturday)
  const daysInMonth = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarDayCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const dayOffset = i - startOffset + 1;
    const cellDate = new Date(Date.UTC(year, monthIndex, dayOffset));
    const dateStr = cellDate.toISOString().slice(0, 10);
    cells.push({
      dateStr,
      dayNumber: cellDate.getUTCDate(),
      dayOfWeek: cellDate.getUTCDay(),
      isCurrentMonth: cellDate.getUTCFullYear() === year && cellDate.getUTCMonth() === monthIndex,
    });
  }
  return cells;
}

/** Groups non-cancelled bookings by YYYY-MM-DD date string sorted chronologically by startTime. */
export function groupBookingsByDate(
  bookings: CalendarBookingItem[],
): Record<string, CalendarBookingItem[]> {
  const grouped: Record<string, CalendarBookingItem[]> = {};
  for (const booking of bookings) {
    if (booking.status === "CANCELLED") continue;
    const list = grouped[booking.dateStr] ?? [];
    list.push(booking);
    grouped[booking.dateStr] = list;
  }

  for (const dateKey of Object.keys(grouped)) {
    grouped[dateKey]?.sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  return grouped;
}

/** Merges sorted YYYY-MM-DD strings into minimal contiguous { startDate, endDate } ranges. */
export function groupContiguousDatesToRanges(
  dateStrings: string[],
): { startDate: string; endDate: string }[] {
  const uniqueSorted = [...new Set(dateStrings)].sort();
  if (uniqueSorted.length === 0) return [];

  const ranges: { startDate: string; endDate: string }[] = [];
  let rangeStart = uniqueSorted[0] as string;
  let prevDate = uniqueSorted[0] as string;

  for (let i = 1; i < uniqueSorted.length; i++) {
    const current = uniqueSorted[i] as string;
    const [py = 1970, pm = 1, pd = 1] = prevDate.split("-").map((v) => Number.parseInt(v, 10));
    const expectedNext = formatUtcDateParts(py, pm - 1, pd + 1);

    if (current === expectedNext) {
      prevDate = current;
    } else {
      ranges.push({ startDate: rangeStart, endDate: prevDate });
      rangeStart = current;
      prevDate = current;
    }
  }
  ranges.push({ startDate: rangeStart, endDate: prevDate });
  return ranges;
}

/** Finds the active blackout record covering a given YYYY-MM-DD date, if any. */
export function findBlackoutForDate(
  dateStr: string,
  blackouts: BlackoutDateRecord[],
): BlackoutDateRecord | undefined {
  return blackouts.find((b) => b.startDate <= dateStr && dateStr <= b.endDate);
}

/** Subtracts a set of YYYY-MM-DD dates from a blackout range, returning minimal remaining contiguous sub-ranges. */
export function subtractDatesFromRange(
  startDate: string,
  endDate: string,
  datesToRemove: Set<string>,
): { startDate: string; endDate: string }[] {
  const [sy = 1970, sm = 1, sd = 1] = startDate.split("-").map((v) => Number.parseInt(v, 10));
  const cursor = new Date(Date.UTC(sy, sm - 1, sd));
  const remainingDates: string[] = [];

  for (let guard = 0; guard < 400; guard++) {
    const currentStr = cursor.toISOString().slice(0, 10);
    if (currentStr > endDate) break;
    if (!datesToRemove.has(currentStr)) {
      remainingDates.push(currentStr);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return groupContiguousDatesToRanges(remainingDates);
}

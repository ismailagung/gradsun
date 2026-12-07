export interface TimeWindow {
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
}

export interface ConfirmedSession {
  startTime: string; // "HH:mm"
  endTime: string; // "HH:mm"
}

export interface BlackoutWindow {
  startDate: string; // "YYYY-MM-DD"
  endDate: string; // "YYYY-MM-DD"
  reason?: string;
}

export interface GenerateSlotsOptions {
  date: string; // "YYYY-MM-DD"
  operatingHours: TimeWindow;
  sessionDurationMinutes: number;
  turnaroundMinutes?: number; // Configurable by admin (e.g. 5, 10, 15, 20, 25, 30)
  confirmedBookings?: ConfirmedSession[];
  blackoutDates?: BlackoutWindow[];
}

export interface TimeSlot {
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  reasonUnavailable?: "CONFIRMED_BOOKING" | "BLACKOUT_DATE" | "EXCEEDS_OPERATING_HOURS";
}

const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Parses a "HH:mm" string into total minutes from midnight. */
export function parseTimeToMinutes(timeStr: string): number {
  const match = TIME_REGEX.exec(timeStr);
  if (!match || match[1] === undefined || match[2] === undefined) {
    throw new Error(`Invalid time format: expected HH:mm, got "${timeStr}"`);
  }
  const hours = Number.parseInt(match[1], 10);
  const minutes = Number.parseInt(match[2], 10);
  return hours * 60 + minutes;
}

/** Formats total minutes from midnight into a zero-padded "HH:mm" string. */
export function formatMinutesToTime(minutesTotal: number): string {
  const hours = Math.floor(minutesTotal / 60);
  const minutes = minutesTotal % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function isDateBlackedOut(dateStr: string, blackoutDates?: BlackoutWindow[]): boolean {
  if (!blackoutDates || blackoutDates.length === 0) return false;
  return blackoutDates.some((b) => b.startDate <= dateStr && dateStr <= b.endDate);
}

/** Finds the earliest YYYY-MM-DD at or after startDateStr that is not covered by a blackout window. */
export function findNextAvailableDateStr(
  startDateStr: string,
  blackoutDates?: BlackoutWindow[],
  maxLookaheadDays = 90,
): string {
  if (!blackoutDates || blackoutDates.length === 0) {
    return startDateStr;
  }

  const [year = 1970, month = 1, day = 1] = startDateStr
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  const cursor = new Date(Date.UTC(year, month - 1, day));

  for (let offset = 0; offset <= maxLookaheadDays; offset++) {
    const candidateStr = cursor.toISOString().slice(0, 10);
    if (!isDateBlackedOut(candidateStr, blackoutDates)) {
      return candidateStr;
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }

  return startDateStr;
}

export function generateAvailableSlots(options: GenerateSlotsOptions): TimeSlot[] {
  const {
    date,
    operatingHours,
    sessionDurationMinutes,
    turnaroundMinutes = 15,
    confirmedBookings = [],
    blackoutDates = [],
  } = options;

  if (sessionDurationMinutes <= 0) {
    throw new Error("Session duration must be greater than 0 minutes");
  }

  if (turnaroundMinutes < 0) {
    throw new Error("Turnaround minutes cannot be negative");
  }

  const openMinutes = parseTimeToMinutes(operatingHours.startTime);
  const closeMinutes = parseTimeToMinutes(operatingHours.endTime);

  if (closeMinutes <= openMinutes) {
    throw new Error("Operating hours end time must be after start time");
  }

  const isBlackedOut = isDateBlackedOut(date, blackoutDates);

  const parsedBookings = confirmedBookings.map((b) => ({
    start: parseTimeToMinutes(b.startTime),
    end: parseTimeToMinutes(b.endTime),
  }));

  const slots: TimeSlot[] = [];
  let currentStartMinutes = openMinutes;

  while (currentStartMinutes + sessionDurationMinutes <= closeMinutes) {
    const currentEndMinutes = currentStartMinutes + sessionDurationMinutes;
    const startTime = formatMinutesToTime(currentStartMinutes);
    const endTime = formatMinutesToTime(currentEndMinutes);

    if (isBlackedOut) {
      slots.push({
        startTime,
        endTime,
        isAvailable: false,
        reasonUnavailable: "BLACKOUT_DATE",
      });
    } else {
      const hasConflict = parsedBookings.some((b) => {
        return Math.max(currentStartMinutes, b.start) < Math.min(currentEndMinutes, b.end);
      });

      if (hasConflict) {
        slots.push({
          startTime,
          endTime,
          isAvailable: false,
          reasonUnavailable: "CONFIRMED_BOOKING",
        });
      } else {
        slots.push({
          startTime,
          endTime,
          isAvailable: true,
        });
      }
    }

    currentStartMinutes = currentEndMinutes + turnaroundMinutes;
  }

  return slots;
}

/**
 * Calculates selectable start hours according to Option B:
 * - If closing time is on the exact hour (e.g. 18:00), the maximum selectable hour
 *   is (closingHour - 1), e.g. 17. This allows clients to pick 17:00 to 17:55.
 * - If closing time has minutes > 0 (e.g. 18:30), closingHour is included in selectable hours,
 *   and minutes at or past closing are disabled.
 */
export function calculateAvailableHours(
  operatingHoursStart = "08:00",
  operatingHoursEnd = "18:00",
): string[] {
  const [startHourStr = "08"] = operatingHoursStart.split(":");
  const [endHourStr = "18", endMinuteStr = "00"] = operatingHoursEnd.split(":");

  const startHourNum = Number.parseInt(startHourStr, 10);
  const endHourNum = Number.parseInt(endHourStr, 10);
  const endMinuteNum = Number.parseInt(endMinuteStr, 10);

  const maxHourNum = endMinuteNum > 0 ? endHourNum : Math.max(startHourNum, endHourNum - 1);

  const hours: string[] = [];
  for (let h = startHourNum; h <= maxHourNum; h++) {
    hours.push(String(h).padStart(2, "0"));
  }
  return hours;
}

/**
 * Checks whether a given hour and minute falls within valid operating hours (Option B).
 */
export function isMinuteWithinOperatingHours(
  hourStr: string,
  minuteStr: string,
  operatingHoursStart = "08:00",
  operatingHoursEnd = "18:00",
): boolean {
  const [startHourStr = "08", startMinuteStr = "00"] = operatingHoursStart.split(":");
  const [endHourStr = "18", endMinuteStr = "00"] = operatingHoursEnd.split(":");

  const hour = Number.parseInt(hourStr, 10);
  const minute = Number.parseInt(minuteStr, 10);
  const startHour = Number.parseInt(startHourStr, 10);
  const startMinute = Number.parseInt(startMinuteStr, 10);
  const endHour = Number.parseInt(endHourStr, 10);
  const endMinute = Number.parseInt(endMinuteStr, 10);

  // Before opening
  if (hour < startHour || (hour === startHour && minute < startMinute)) {
    return false;
  }

  // If closing has no minutes (e.g. 18:00), any minute at or past endHour is outside
  if (endMinute === 0 && hour >= endHour) {
    return false;
  }

  // If closing has minutes (e.g. 18:30), hour > endHour is outside, or hour === endHour and minute >= endMinute
  if (hour > endHour || (hour === endHour && minute >= endMinute)) {
    return false;
  }

  return true;
}

/** Finds preferredTime if valid and free of conflicts, otherwise the earliest open 5-minute start slot. */
export function findFirstAvailableStartTime(
  operatingHoursStart = "08:00",
  operatingHoursEnd = "18:00",
  durationMinutes = 60,
  occupiedSlots: ConfirmedSession[] = [],
  preferredTime = "16:30",
): string {
  const isTimeFree = (timeStr: string): boolean => {
    const [h = "08", m = "00"] = timeStr.split(":");
    if (!isMinuteWithinOperatingHours(h, m, operatingHoursStart, operatingHoursEnd)) {
      return false;
    }
    const startMin = parseTimeToMinutes(timeStr);
    const endMin = startMin + durationMinutes;
    return !occupiedSlots.some((slot) => {
      const sStart = parseTimeToMinutes(slot.startTime);
      const sEnd = parseTimeToMinutes(slot.endTime);
      return Math.max(startMin, sStart) < Math.min(endMin, sEnd);
    });
  };

  if (isTimeFree(preferredTime)) {
    return preferredTime;
  }

  const hours = calculateAvailableHours(operatingHoursStart, operatingHoursEnd);
  const minutes = ["00", "05", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"];

  for (const hr of hours) {
    for (const min of minutes) {
      const candidate = `${hr}:${min}`;
      if (isTimeFree(candidate)) {
        return candidate;
      }
    }
  }

  return operatingHoursStart;
}

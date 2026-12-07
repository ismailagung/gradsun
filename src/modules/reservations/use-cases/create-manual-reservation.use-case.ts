import type { CalendarBookingItem } from "@/modules/schedules/services/admin-calendar.service";
import type { IGeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import type {
  CreateReservationData,
  IReservationRepository,
} from "../repositories/reservation.repository";
import type { CreateManualReservationInput } from "../schemas/create-manual-reservation.schema";
import { calculateInvoicePricing } from "../services/pricing-calculator.service";
import {
  formatMinutesToTime,
  isDateBlackedOut,
  parseTimeToMinutes,
} from "../services/slot-calculator.service";

/** Creates an off-web manual reservation directly from the Admin Calendar monitoring panel. */
export class CreateManualReservationUseCase {
  constructor(
    private readonly repository: IReservationRepository,
    private readonly settingsRepo?: IGeneralSettingsRepository,
  ) {}

  async execute(input: CreateManualReservationInput): Promise<CalendarBookingItem> {
    const pkg = await this.repository.findPackageById(input.packageId);
    if (!pkg?.isActive) {
      throw new Error("Selected package is invalid or inactive");
    }

    const sessionDateObj = new Date(`${input.sessionDate}T00:00:00.000Z`);
    const dateStr = input.sessionDate;

    const [confirmedSessions, blackoutDates] = await Promise.all([
      this.repository.findConfirmedSessions(null, sessionDateObj),
      this.repository.findBlackoutDates(null, sessionDateObj),
    ]);

    if (isDateBlackedOut(dateStr, blackoutDates)) {
      throw new Error("Cannot create booking on a blocked holiday date");
    }

    const startMinutes = parseTimeToMinutes(input.startTime);
    const endMinutes = startMinutes + pkg.durationMinutes;
    const computedEndTime = formatMinutesToTime(endMinutes);

    const hasOverlap = confirmedSessions.some((session) => {
      const sStart = parseTimeToMinutes(session.startTime);
      const sEnd = parseTimeToMinutes(session.endTime);
      return Math.max(startMinutes, sStart) < Math.min(endMinutes, sEnd);
    });
    if (hasOverlap) {
      throw new Error("Requested time slot overlaps with an existing reservation");
    }

    const pricing = calculateInvoicePricing({
      packagePrice: pkg.basePrice,
      packageName: pkg.title,
      addons: [],
    });

    const bookingCode = await this.generateManualCode(sessionDateObj);
    const trimmedIg = input.instagramHandle?.trim() || "";
    const formattedIg = trimmedIg
      ? trimmedIg.startsWith("@")
        ? trimmedIg
        : `@${trimmedIg}`
      : null;

    const createPayload: CreateReservationData = {
      code: bookingCode,
      packageId: pkg.id,
      studioRoomId: null,
      userId: null,
      clientEmail: input.clientEmail?.trim() || null,
      clientName: input.clientName.trim(),
      clientPhone: input.clientPhone.trim(),
      instagramHandle: formattedIg,
      campusName: input.campusName?.trim() || null,
      packagePrice: pricing.packagePrice,
      addonsTotal: pricing.addonsSubtotal,
      grandTotal: pricing.totalAmount,
      status: input.status,
      paymentStatus: input.paymentStatus,
      sessionDate: sessionDateObj,
      startTime: input.startTime,
      endTime: computedEndTime,
      addons: [],
    };

    const created = await this.repository.create(createPayload);

    return {
      id: created.id,
      code: created.code,
      dateStr,
      startTime: created.startTime ?? input.startTime,
      endTime: created.endTime ?? computedEndTime,
      clientName: created.clientName,
      clientPhone: created.clientPhone,
      clientEmail: created.user?.email ?? createPayload.clientEmail ?? null,
      instagramHandle: created.instagramHandle ?? null,
      campusName: created.campusName ?? null,
      packageId: created.packageId,
      packageTitle: created.package?.title ?? pkg.title,
      status: created.status,
      paymentStatus: created.paymentStatus,
      grandTotal: created.grandTotal,
      isManual: true,
    };
  }

  private async generateManualCode(date: Date): Promise<string> {
    const year = date.getUTCFullYear();
    let rawPrefix = "GS-";
    if (this.settingsRepo) {
      try {
        const settings = await this.settingsRepo.getSettings();
        if (settings?.orders?.trackingCodePrefix) {
          rawPrefix = settings.orders.trackingCodePrefix;
        }
      } catch {
        rawPrefix = "GS-";
      }
    }
    const basePrefix = rawPrefix.endsWith("-") ? rawPrefix : `${rawPrefix}-`;
    for (let attempt = 0; attempt < 5; attempt++) {
      const randomDigits = Math.floor(1000 + Math.random() * 9000);
      const code = `${basePrefix}M-${year}-${randomDigits}`;
      const existing = await this.repository.findByCode(code);
      if (!existing) {
        return code;
      }
    }
    return `${basePrefix}M-${year}-${Date.now().toString().slice(-4)}`;
  }
}

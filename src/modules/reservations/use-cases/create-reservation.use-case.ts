import type { IGeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import type {
  CreateReservationData,
  IReservationRepository,
} from "../repositories/reservation.repository";
import type { CreateReservationInput } from "../schemas/create-reservation.schema";
import { generateUniqueBookingCode } from "../services/booking-code.service";
import { calculateInvoicePricing } from "../services/pricing-calculator.service";
import {
  generateAvailableSlots,
  isDateBlackedOut,
  isMinuteWithinOperatingHours,
} from "../services/slot-calculator.service";
import type {
  TelegramBookingAlertPayload,
  TelegramSendResult,
} from "../services/telegram-bot.service";

export type TelegramBookingNotifier = (
  payload: TelegramBookingAlertPayload,
) => Promise<TelegramSendResult | undefined>;

export interface CreateReservationResult {
  id: string;
  code: string;
  redirectUrl: string;
  grandTotal: number;
  status: string;
}

function parseTimeToMinutes(timeStr: string): number {
  const [hoursStr, minutesStr] = timeStr.split(":");
  return Number.parseInt(hoursStr ?? "0", 10) * 60 + Number.parseInt(minutesStr ?? "0", 10);
}

function formatMinutesToTime(minutesTotal: number): string {
  const hours = Math.floor(minutesTotal / 60);
  const minutes = minutesTotal % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export class CreateReservationUseCase {
  constructor(
    private readonly repository: IReservationRepository,
    private readonly settingsRepo?: IGeneralSettingsRepository,
    private readonly telegramNotifier?: TelegramBookingNotifier,
  ) {}

  async execute(input: CreateReservationInput): Promise<CreateReservationResult> {
    const pkg = await this.repository.findPackageById(input.packageId);
    if (!pkg?.isActive) {
      throw new Error("Selected package is invalid or inactive");
    }

    const sessionDateObj = new Date(`${input.sessionDate}T00:00:00.000Z`);
    const dateStr = input.sessionDate.slice(0, 10);

    const [confirmedSessions, blackoutDates] = await Promise.all([
      this.repository.findConfirmedSessions(input.studioRoomId ?? null, sessionDateObj),
      this.repository.findBlackoutDates(input.studioRoomId ?? null, sessionDateObj),
    ]);

    const isBlackedOut = isDateBlackedOut(dateStr, blackoutDates);
    if (isBlackedOut) {
      throw new Error("Requested time slot is unavailable");
    }

    const settings = this.settingsRepo ? await this.settingsRepo.getSettings() : null;
    const opHoursStart = settings?.orders.operatingHoursStart || "08:00";
    const opHoursEnd = settings?.orders.operatingHoursEnd || "18:00";
    const [h = "08", m = "00"] = input.startTime.split(":");
    if (!isMinuteWithinOperatingHours(h, m, opHoursStart, opHoursEnd)) {
      throw new Error("Requested time slot is unavailable");
    }

    const startMinutes = parseTimeToMinutes(input.startTime);
    const endMinutes = startMinutes + pkg.durationMinutes;
    const computedEndTime = formatMinutesToTime(endMinutes);

    const slots = generateAvailableSlots({
      date: dateStr,
      operatingHours: { startTime: "08:00", endTime: "21:00" },
      sessionDurationMinutes: pkg.durationMinutes,
      confirmedBookings: confirmedSessions,
      blackoutDates,
    });

    const matchingSlot = slots.find((s) => s.startTime === input.startTime);
    if (matchingSlot && !matchingSlot.isAvailable) {
      throw new Error("Requested time slot is unavailable");
    }

    const hasOverlap = confirmedSessions.some((session) => {
      const sStart = parseTimeToMinutes(session.startTime);
      const sEnd = parseTimeToMinutes(session.endTime);
      return Math.max(startMinutes, sStart) < Math.min(endMinutes, sEnd);
    });
    if (hasOverlap) {
      throw new Error("Requested time slot is unavailable");
    }

    const pricing = calculateInvoicePricing({
      packagePrice: pkg.basePrice,
      packageName: pkg.title,
      addons: input.addons,
    });

    const bookingCode = await this.generateUniqueCode(sessionDateObj, pkg.codePrefix);

    const formatInstagram = (val?: string | null) => {
      if (!val) return null;
      const trimmed = val.trim();
      if (!trimmed) return null;
      return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
    };

    const createPayload: CreateReservationData = {
      code: bookingCode,
      packageId: pkg.id,
      studioRoomId: input.studioRoomId ?? null,
      userId: input.userId ?? null,
      clientEmail: input.clientEmail?.trim() || null,
      clientName: input.clientName,
      clientPhone: input.clientPhone,
      instagramHandle: formatInstagram(input.instagramHandle),
      campusName: input.campusName ?? null,
      packagePrice: pricing.packagePrice,
      addonsTotal: pricing.addonsSubtotal,
      grandTotal: pricing.totalAmount,
      status: "PENDING_CONFIRMATION",
      paymentStatus: "UNPAID",
      sessionDate: sessionDateObj,
      startTime: input.startTime,
      endTime: computedEndTime,
      addons: pricing.addonsBreakdown.map((a) => ({
        addonName: a.name,
        unitPrice: a.unitPrice,
        quantity: a.quantity,
        subtotal: a.subtotal,
      })),
    };

    const reservation = await this.repository.create(createPayload);

    if (this.telegramNotifier) {
      const dpPercent = settings?.orders.downPaymentPercent ?? 50;
      const dpAmount = Math.round((pricing.packagePrice * dpPercent) / 100);
      try {
        const alertResult = (await this.telegramNotifier({
          code: reservation.code,
          clientName: createPayload.clientName,
          clientPhone: createPayload.clientPhone,
          clientEmail: createPayload.clientEmail,
          instagramHandle: createPayload.instagramHandle,
          campusName: createPayload.campusName,
          packageTitle: pkg.title,
          sessionDate: dateStr,
          startTime: createPayload.startTime,
          endTime: createPayload.endTime,
          grandTotal: reservation.grandTotal,
          dpAmount,
          dpPercent,
        })) as { ok?: boolean; skipped?: boolean; error?: string } | undefined;

        if (alertResult && alertResult.ok === false && !alertResult.skipped) {
          console.error(
            "Failed to send Telegram booking alert:",
            alertResult.error || "Unknown Telegram error",
          );
        }
      } catch (err) {
        console.error("Failed to send Telegram booking alert:", err);
      }
    }

    return {
      id: reservation.id,
      code: reservation.code,
      redirectUrl: `/invoice/${reservation.code}`,
      grandTotal: reservation.grandTotal,
      status: reservation.status,
    };
  }

  private async generateUniqueCode(date: Date, packagePrefix?: string | null): Promise<string> {
    let rootPrefix: string | null = null;
    if (this.settingsRepo) {
      try {
        const settings = await this.settingsRepo.getSettings();
        rootPrefix = settings?.orders?.trackingCodePrefix ?? null;
      } catch {
        rootPrefix = null;
      }
    }

    return generateUniqueBookingCode({
      rootPrefix,
      packagePrefix,
      date,
      isManual: false,
      isCodeTaken: async (code) => Boolean(await this.repository.findByCode(code)),
    });
  }
}

import type { IGeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import type { IReservationRepository } from "../repositories/reservation.repository";
import {
  type SendPaymentProofInput,
  sendPaymentProofSchema,
} from "../schemas/send-payment-proof.schema";
import type {
  TelegramPaymentProofPayload,
  TelegramSendResult,
} from "../services/telegram-bot.service";

export type TelegramProofSender = (
  payload: TelegramPaymentProofPayload,
) => Promise<TelegramSendResult>;

export interface SendPaymentProofResult {
  bookingCode: string;
  sent: boolean;
  messageId?: number;
}

export class SendPaymentProofUseCase {
  constructor(
    private readonly repository: IReservationRepository,
    private readonly settingsRepo: IGeneralSettingsRepository,
    private readonly telegramSender: TelegramProofSender,
  ) {}

  async execute(input: SendPaymentProofInput): Promise<SendPaymentProofResult> {
    const validated = sendPaymentProofSchema.parse(input);

    const reservation = await this.repository.findByCode(validated.bookingCode);
    if (!reservation) {
      throw new Error("Reservation not found");
    }

    if (reservation.status === "CANCELLED") {
      throw new Error("Cannot upload payment proof for a cancelled reservation");
    }

    const settings = await this.settingsRepo.getSettings().catch(() => null);
    const dpPercent = settings?.orders.downPaymentPercent ?? 50;
    const dpAmount = Math.round((reservation.packagePrice * dpPercent) / 100);
    const sessionDateStr = new Date(reservation.sessionDate).toISOString().slice(0, 10);

    const relayResult = await this.telegramSender({
      code: reservation.code,
      clientName: reservation.clientName,
      clientPhone: reservation.clientPhone,
      packageTitle: reservation.package?.title ?? "Commencement Package",
      sessionDate: sessionDateStr,
      startTime: reservation.startTime ?? "",
      endTime: reservation.endTime ?? "",
      dpAmount,
      fileName: validated.fileName,
      mimeType: validated.mimeType,
      fileBytes: validated.fileBytes,
    });

    if (!relayResult.ok) {
      throw new Error(relayResult.error || "Failed to relay payment proof to Telegram");
    }

    return {
      bookingCode: reservation.code,
      sent: true,
      messageId: relayResult.messageId,
    };
  }
}

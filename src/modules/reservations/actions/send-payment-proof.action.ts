"use server";

import { createSafeActionClient } from "next-safe-action";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { ReservationRepository } from "../repositories/reservation.repository";
import { sendPaymentProofFormSchema } from "../schemas/send-payment-proof.schema";
import { sendTelegramPaymentProof } from "../services/telegram-bot.service";
import { SendPaymentProofUseCase } from "../use-cases/send-payment-proof.use-case";

const actionClient = createSafeActionClient();

export const sendPaymentProofToTelegramAction = actionClient
  .schema(sendPaymentProofFormSchema)
  .action(async ({ parsedInput }) => {
    const bookingCode = String(parsedInput.get("bookingCode") ?? "").trim();
    const file = parsedInput.get("file") as File;
    const fileBytes = new Uint8Array(await file.arrayBuffer());

    const repository = new ReservationRepository();
    const settingsRepo = new GeneralSettingsRepository();
    const useCase = new SendPaymentProofUseCase(repository, settingsRepo, sendTelegramPaymentProof);

    return await useCase.execute({
      bookingCode,
      fileName: file.name || "payment-proof.jpg",
      mimeType: file.type,
      fileSize: file.size,
      fileBytes,
    });
  });

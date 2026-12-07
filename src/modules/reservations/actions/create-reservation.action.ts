"use server";

import { createSafeActionClient } from "next-safe-action";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { ReservationRepository } from "../repositories/reservation.repository";
import { createReservationSchema } from "../schemas/create-reservation.schema";
import { sendTelegramBookingAlert } from "../services/telegram-bot.service";
import { CreateReservationUseCase } from "../use-cases/create-reservation.use-case";

const actionClient = createSafeActionClient();

export const createReservationAction = actionClient
  .schema(createReservationSchema)
  .action(async ({ parsedInput }) => {
    const repository = new ReservationRepository();
    const settingsRepo = new GeneralSettingsRepository();
    const useCase = new CreateReservationUseCase(
      repository,
      settingsRepo,
      sendTelegramBookingAlert,
    );
    return await useCase.execute(parsedInput);
  });

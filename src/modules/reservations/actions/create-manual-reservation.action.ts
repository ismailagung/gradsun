"use server";

import { createSafeActionClient } from "next-safe-action";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { ReservationRepository } from "../repositories/reservation.repository";
import { createManualReservationSchema } from "../schemas/create-manual-reservation.schema";
import { CreateManualReservationUseCase } from "../use-cases/create-manual-reservation.use-case";

const actionClient = createSafeActionClient();

export const createManualReservationAction = actionClient
  .schema(createManualReservationSchema)
  .action(async ({ parsedInput }) => {
    const reservationRepo = new ReservationRepository();
    const settingsRepo = new GeneralSettingsRepository();
    const useCase = new CreateManualReservationUseCase(reservationRepo, settingsRepo);
    return await useCase.execute(parsedInput);
  });

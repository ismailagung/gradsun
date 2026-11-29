"use server";

import { createSafeActionClient } from "next-safe-action";
import { ReservationRepository } from "../repositories/reservation.repository";
import { updateReservationStatusSchema } from "../schemas/update-reservation-status.schema";
import { UpdateReservationStatusUseCase } from "../use-cases/update-reservation-status.use-case";

const actionClient = createSafeActionClient();

export const updateReservationStatusAction = actionClient
  .schema(updateReservationStatusSchema)
  .action(async ({ parsedInput }) => {
    const repository = new ReservationRepository();
    const useCase = new UpdateReservationStatusUseCase(repository);
    return await useCase.execute(parsedInput);
  });

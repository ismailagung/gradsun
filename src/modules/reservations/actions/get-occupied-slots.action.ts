"use server";

import { createSafeActionClient } from "next-safe-action";
import { ReservationRepository } from "../repositories/reservation.repository";
import { getOccupiedSlotsSchema } from "../schemas/get-occupied-slots.schema";
import { GetOccupiedSlotsUseCase } from "../use-cases/get-occupied-slots.use-case";

const actionClient = createSafeActionClient();

export const getOccupiedSlotsAction = actionClient
  .schema(getOccupiedSlotsSchema)
  .action(async ({ parsedInput }) => {
    const repository = new ReservationRepository();
    const useCase = new GetOccupiedSlotsUseCase(repository);
    return await useCase.execute(parsedInput);
  });

"use server";

import { createSafeActionClient } from "next-safe-action";
import { BlackoutDateRepository } from "../repositories/blackout-date.repository";
import { unlockBlackoutDatesSchema } from "../schemas/unlock-blackout-dates.schema";
import { UnlockBlackoutDatesUseCase } from "../use-cases/unlock-blackout-dates.use-case";

const actionClient = createSafeActionClient();

export const unlockBlackoutDatesAction = actionClient
  .schema(unlockBlackoutDatesSchema)
  .action(async ({ parsedInput }) => {
    const repository = new BlackoutDateRepository();
    const useCase = new UnlockBlackoutDatesUseCase(repository);
    return await useCase.execute(parsedInput);
  });

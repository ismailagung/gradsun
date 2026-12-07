"use server";

import { createSafeActionClient } from "next-safe-action";
import { BlackoutDateRepository } from "../repositories/blackout-date.repository";
import { deleteBlackoutDateSchema } from "../schemas/delete-blackout-date.schema";
import { DeleteBlackoutDateUseCase } from "../use-cases/delete-blackout-date.use-case";

const actionClient = createSafeActionClient();

export const deleteBlackoutDateAction = actionClient
  .schema(deleteBlackoutDateSchema)
  .action(async ({ parsedInput }) => {
    const repository = new BlackoutDateRepository();
    const useCase = new DeleteBlackoutDateUseCase(repository);
    await useCase.execute(parsedInput);
    return { deletedId: parsedInput.id };
  });

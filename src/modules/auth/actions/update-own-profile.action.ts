"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { AuthRepository } from "../repositories/auth.repository";
import { updateOwnProfileSchema } from "../schemas/update-own-profile.schema";
import { getAuthenticatedStaffContext } from "../services/session-context.service";
import { UpdateOwnProfileUseCase } from "../use-cases/update-own-profile.use-case";

const actionClient = createSafeActionClient({
  handleServerError(error) {
    return error instanceof Error ? error.message : "Failed to update display name";
  },
});

export const updateOwnProfileAction = actionClient
  .schema(updateOwnProfileSchema)
  .action(async ({ parsedInput }) => {
    const context = await getAuthenticatedStaffContext();
    if (!context) {
      throw new Error("Unauthorized: active staff session required");
    }

    const repository = new AuthRepository();
    const useCase = new UpdateOwnProfileUseCase(repository);

    const result = await useCase.execute({
      actorId: context.userId,
      name: parsedInput.name,
    });

    revalidatePath("/admin", "layout");
    revalidatePath("/admin/password");

    return result;
  });

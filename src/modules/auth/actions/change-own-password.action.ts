"use server";

import { hashPassword, verifyPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { AuthRepository } from "../repositories/auth.repository";
import { changeOwnPasswordSchema } from "../schemas/password-management.schema";
import { getAuthenticatedStaffContext } from "../services/session-context.service";
import { ChangeOwnPasswordUseCase } from "../use-cases/change-own-password.use-case";

const actionClient = createSafeActionClient({
  handleServerError(error) {
    return error instanceof Error ? error.message : "Failed to update password";
  },
});

export const changeOwnPasswordAction = actionClient
  .schema(changeOwnPasswordSchema)
  .action(async ({ parsedInput }) => {
    const context = await getAuthenticatedStaffContext();
    if (!context) {
      throw new Error("Unauthorized: active staff session required");
    }

    const repository = new AuthRepository();
    const useCase = new ChangeOwnPasswordUseCase(repository, {
      verifyPassword,
      hashPassword,
    });

    const result = await useCase.execute({
      actorId: context.userId,
      currentPassword: parsedInput.currentPassword,
      newPassword: parsedInput.newPassword,
      confirmPassword: parsedInput.confirmPassword,
    });

    revalidatePath("/admin/password");

    return result;
  });

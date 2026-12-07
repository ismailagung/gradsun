"use server";

import { hashPassword } from "better-auth/crypto";
import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { AuthRepository } from "../repositories/auth.repository";
import { resetAdminPasswordSchema } from "../schemas/password-management.schema";
import { getAuthenticatedStaffContext } from "../services/session-context.service";
import { ResetAdminPasswordUseCase } from "../use-cases/reset-admin-password.use-case";

const actionClient = createSafeActionClient({
  handleServerError(error) {
    return error instanceof Error ? error.message : "Failed to reset admin password";
  },
});

export const resetAdminPasswordAction = actionClient
  .schema(resetAdminPasswordSchema)
  .action(async ({ parsedInput }) => {
    const context = await getAuthenticatedStaffContext();
    if (!context) {
      throw new Error("Unauthorized: active staff session required");
    }

    const repository = new AuthRepository();
    const useCase = new ResetAdminPasswordUseCase(repository, {
      hashPassword,
    });

    const result = await useCase.execute({
      actorId: context.userId,
      targetUserId: parsedInput.targetUserId,
      newPassword: parsedInput.newPassword,
      confirmPassword: parsedInput.confirmPassword,
    });

    revalidatePath("/admin/password");

    return result;
  });

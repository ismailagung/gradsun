import { hasPermission, PERMISSIONS } from "@/infrastructure/auth/permissions";
import type { IAuthRepository } from "../repositories/auth.repository";
import { resetAdminPasswordSchema } from "../schemas/password-management.schema";

export interface ResetPasswordCryptoDeps {
  hashPassword: (password: string) => Promise<string>;
}

export interface ExecuteResetAdminPasswordParams {
  actorId: string;
  targetUserId: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * Allows superadmin recovery accounts to reset an admin account password
 * when the admin is locked out, while protecting superadmin credentials from reset.
 */
export class ResetAdminPasswordUseCase {
  constructor(
    private readonly authRepo: IAuthRepository,
    private readonly crypto: ResetPasswordCryptoDeps,
  ) {}

  async execute(
    params: ExecuteResetAdminPasswordParams,
  ): Promise<{ updatedUserId: string; targetEmail: string }> {
    const validated = resetAdminPasswordSchema.parse({
      targetUserId: params.targetUserId,
      newPassword: params.newPassword,
      confirmPassword: params.confirmPassword,
    });

    const actor = await this.authRepo.findUserWithCredentialsById(params.actorId);
    if (!actor || !hasPermission(actor.permissions, PERMISSIONS.CAN_RESET_ADMIN_PASSWORD)) {
      throw new Error("Unauthorized: missing permission to reset admin password");
    }

    const target = await this.authRepo.findUserWithCredentialsById(validated.targetUserId);
    if (!target) {
      throw new Error("Target admin account was not found");
    }

    if (
      hasPermission(target.permissions, PERMISSIONS.CAN_RESET_ADMIN_PASSWORD) ||
      !hasPermission(target.permissions, PERMISSIONS.CAN_CHANGE_OWN_PASSWORD)
    ) {
      throw new Error("Protected recovery account password cannot be reset");
    }

    const nextHash = await this.crypto.hashPassword(validated.newPassword);
    await this.authRepo.updateCredentialPassword(target.id, nextHash);
    await this.authRepo.revokeUserSessions(target.id);

    return {
      updatedUserId: target.id,
      targetEmail: target.email,
    };
  }
}

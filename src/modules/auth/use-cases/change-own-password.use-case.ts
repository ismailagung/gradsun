import { hasPermission, PERMISSIONS } from "@/infrastructure/auth/permissions";
import type { IAuthRepository } from "../repositories/auth.repository";
import { changeOwnPasswordSchema } from "../schemas/password-management.schema";

export interface PasswordCryptoDeps {
  verifyPassword: (params: { hash: string; password: string }) => Promise<boolean>;
  hashPassword: (password: string) => Promise<string>;
}

export interface ExecuteChangeOwnPasswordParams {
  actorId: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * Allows standard admin accounts to rotate their own credential password
 * while strictly blocking edits on protected superadmin recovery accounts.
 */
export class ChangeOwnPasswordUseCase {
  constructor(
    private readonly authRepo: IAuthRepository,
    private readonly crypto: PasswordCryptoDeps,
  ) {}

  async execute(params: ExecuteChangeOwnPasswordParams): Promise<{ updatedUserId: string }> {
    const validated = changeOwnPasswordSchema.parse({
      currentPassword: params.currentPassword,
      newPassword: params.newPassword,
      confirmPassword: params.confirmPassword,
    });

    const actor = await this.authRepo.findUserWithCredentialsById(params.actorId);
    if (!actor) {
      throw new Error("Authenticated user account was not found");
    }

    // Superadmin recovery accounts hold CAN_RESET_ADMIN_PASSWORD and must stay immutable.
    if (
      hasPermission(actor.permissions, PERMISSIONS.CAN_RESET_ADMIN_PASSWORD) ||
      !hasPermission(actor.permissions, PERMISSIONS.CAN_CHANGE_OWN_PASSWORD)
    ) {
      throw new Error("Protected recovery account password cannot be changed");
    }

    if (!actor.passwordHash) {
      throw new Error("Credential password record was not found for this account");
    }

    const isCurrentValid = await this.crypto.verifyPassword({
      hash: actor.passwordHash,
      password: validated.currentPassword,
    });

    if (!isCurrentValid) {
      throw new Error("Current password is incorrect");
    }

    const nextHash = await this.crypto.hashPassword(validated.newPassword);
    await this.authRepo.updateCredentialPassword(actor.id, nextHash);

    return { updatedUserId: actor.id };
  }
}

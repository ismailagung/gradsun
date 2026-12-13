import { ADMIN_PORTAL_PERMISSIONS, hasAnyPermission } from "@/infrastructure/auth/permissions";
import type { IAuthRepository } from "../repositories/auth.repository";
import { updateOwnProfileSchema } from "../schemas/update-own-profile.schema";

export interface ExecuteUpdateOwnProfileParams {
  actorId: string;
  name: string;
}

/**
 * Allows any authenticated admin or superadmin staff member to customize their own display name.
 */
export class UpdateOwnProfileUseCase {
  constructor(private readonly authRepo: IAuthRepository) {}

  async execute(
    params: ExecuteUpdateOwnProfileParams,
  ): Promise<{ updatedUserId: string; name: string }> {
    const validated = updateOwnProfileSchema.parse({
      name: params.name,
    });

    const actor = await this.authRepo.findUserWithCredentialsById(params.actorId);
    if (!actor) {
      throw new Error("Authenticated user account was not found");
    }

    if (!hasAnyPermission(actor.permissions, ADMIN_PORTAL_PERMISSIONS)) {
      throw new Error("Unauthorized: staff account permission required");
    }

    await this.authRepo.updateUserName(actor.id, validated.name);

    return {
      updatedUserId: actor.id,
      name: validated.name,
    };
  }
}

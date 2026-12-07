import "server-only";

import { headers } from "next/headers";
import { auth } from "@/infrastructure/auth/auth-server";
import { ADMIN_PORTAL_PERMISSIONS, hasAnyPermission } from "@/infrastructure/auth/permissions";
import { AuthRepository } from "../repositories/auth.repository";

export interface AuthenticatedStaffContext {
  userId: string;
  email: string;
  name: string;
  permissions: string[];
}

/**
 * Resolves the verified Better Auth server session and checks portal RBAC permissions.
 */
export async function getAuthenticatedStaffContext(): Promise<AuthenticatedStaffContext | null> {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user?.id) {
    return null;
  }

  const repo = new AuthRepository();
  const account = await repo.findUserWithCredentialsById(session.user.id);
  if (!account) {
    return null;
  }

  if (!hasAnyPermission(account.permissions, ADMIN_PORTAL_PERMISSIONS)) {
    return null;
  }

  return {
    userId: account.id,
    email: account.email,
    name: account.name || account.email,
    permissions: account.permissions,
  };
}

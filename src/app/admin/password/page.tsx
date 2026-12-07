import { redirect } from "next/navigation";
import { hasPermission, PERMISSIONS } from "@/infrastructure/auth/permissions";
import { PasswordManagementForm } from "@/modules/auth/components/password-management-form";
import { AuthRepository } from "@/modules/auth/repositories/auth.repository";
import { getAuthenticatedStaffContext } from "@/modules/auth/services/session-context.service";

export const dynamic = "force-dynamic";

export default async function AdminPasswordPage() {
  const staff = await getAuthenticatedStaffContext();
  if (!staff) {
    redirect("/login");
  }

  const canChangeOwnPassword = hasPermission(
    staff.permissions,
    PERMISSIONS.CAN_CHANGE_OWN_PASSWORD,
  );
  const canResetAdminPassword = hasPermission(
    staff.permissions,
    PERMISSIONS.CAN_RESET_ADMIN_PASSWORD,
  );

  const authRepo = new AuthRepository();
  const resettableAdmins = canResetAdminPassword ? await authRepo.listResettableAdminUsers() : [];

  return (
    <PasswordManagementForm
      currentUser={{
        userId: staff.userId,
        email: staff.email,
        name: staff.name,
      }}
      canChangeOwnPassword={canChangeOwnPassword}
      canResetAdminPassword={canResetAdminPassword}
      resettableAdmins={resettableAdmins}
    />
  );
}

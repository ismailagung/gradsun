import { redirect } from "next/navigation";
import type * as React from "react";
import { AdminShell } from "@/common/components/admin-shell";
import { getAuthenticatedStaffContext } from "@/modules/auth/services/session-context.service";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const staff = await getAuthenticatedStaffContext();

  if (!staff) {
    redirect("/login");
  }

  return (
    <AdminShell
      currentUser={{
        name: staff.name,
        email: staff.email,
      }}
    >
      {children}
    </AdminShell>
  );
}

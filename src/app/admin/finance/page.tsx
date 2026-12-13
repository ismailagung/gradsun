import { redirect } from "next/navigation";
import { hasAnyPermission, STAFF_OPERATIONAL_PERMISSIONS } from "@/infrastructure/auth/permissions";
import { getAuthenticatedStaffContext } from "@/modules/auth/services/session-context.service";
import { FinanceRecapManager } from "@/modules/finance/components/finance-recap-manager";
import { FinanceRepository } from "@/modules/finance/repositories/finance.repository";
import { GetFinancialRecapUseCase } from "@/modules/finance/use-cases/get-financial-recap.use-case";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "@/modules/settings/use-cases/get-general-settings.use-case";

export const dynamic = "force-dynamic";

function toLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default async function AdminFinancePage() {
  const staff = await getAuthenticatedStaffContext();
  if (!staff || !hasAnyPermission(staff.permissions, STAFF_OPERATIONAL_PERMISSIONS)) {
    redirect("/login");
  }

  const now = new Date();
  const startDate = toLocalYmd(new Date(now.getFullYear(), now.getMonth(), 1));
  const endDate = toLocalYmd(new Date(now.getFullYear(), now.getMonth() + 1, 0));

  const financeRepo = new FinanceRepository();
  const financeUseCase = new GetFinancialRecapUseCase(financeRepo);
  const settingsRepo = new GeneralSettingsRepository();
  const settingsUseCase = new GetGeneralSettingsUseCase(settingsRepo);

  const [initialRecap, settings] = await Promise.all([
    financeUseCase.execute({
      startDate,
      endDate,
      dateBasis: "sessionDate",
      paymentFilter: "ALL",
    }),
    settingsUseCase.execute(),
  ]);

  return (
    <FinanceRecapManager
      initialRecap={initialRecap}
      brandName={settings.branding.brandName || "Gradsun Studio"}
      logoUrl={settings.branding.logoUrl || "/gradsun-no-bg.png"}
    />
  );
}

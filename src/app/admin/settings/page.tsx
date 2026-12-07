import { BlackoutDateRepository } from "@/modules/schedules/repositories/blackout-date.repository";
import { GetBlackoutDatesUseCase } from "@/modules/schedules/use-cases/get-blackout-dates.use-case";
import { GeneralSettingsManager } from "@/modules/settings/components/general-settings-manager";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "@/modules/settings/use-cases/get-general-settings.use-case";

export const dynamic = "force-dynamic";

export default async function AdminGeneralSettingsPage() {
  const repository = new GeneralSettingsRepository();
  const useCase = new GetGeneralSettingsUseCase(repository);
  const settings = await useCase.execute();

  const blackoutRepo = new BlackoutDateRepository();
  const getBlackoutDatesUseCase = new GetBlackoutDatesUseCase(blackoutRepo);
  const blackoutDates = await getBlackoutDatesUseCase.execute();

  return <GeneralSettingsManager initialSettings={settings} initialBlackoutDates={blackoutDates} />;
}

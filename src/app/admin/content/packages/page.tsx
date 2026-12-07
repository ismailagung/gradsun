import { CmsPackagesEditor } from "@/modules/content/components/cms-packages-editor";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { syncPackageCardsWithMaster } from "@/modules/content/services/package-showcase.service";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { PackageRepository } from "@/modules/packages/repositories/package.repository";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";

export const dynamic = "force-dynamic";

export default async function AdminContentPackagesPage() {
  const contentRepository = new ContentRepository();
  const packageRepository = new PackageRepository();
  const settingsRepository = new GeneralSettingsRepository();

  const [content, packages, generalSettings] = await Promise.all([
    new GetContentSettingsUseCase(contentRepository).execute(),
    packageRepository.findAll(),
    settingsRepository.getSettings(),
  ]);

  const syncedInitialCards = syncPackageCardsWithMaster(content.packages.cards, packages);

  return (
    <CmsPackagesEditor
      initialContent={content.packages}
      syncedInitialCards={syncedInitialCards}
      availablePackages={packages}
      generalSettings={generalSettings}
    />
  );
}

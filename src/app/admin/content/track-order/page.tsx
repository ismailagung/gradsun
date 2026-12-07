import { CmsTrackEditor } from "@/modules/content/components/cms-track-editor";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";

export const dynamic = "force-dynamic";

export default async function AdminContentTrackOrderPage() {
  const contentRepository = new ContentRepository();
  const settingsRepository = new GeneralSettingsRepository();

  const [content, generalSettings] = await Promise.all([
    new GetContentSettingsUseCase(contentRepository).execute(),
    settingsRepository.getSettings(),
  ]);

  return <CmsTrackEditor initialContent={content.trackOrder} generalSettings={generalSettings} />;
}

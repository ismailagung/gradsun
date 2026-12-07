import { CmsGalleryEditor } from "@/modules/content/components/cms-gallery-editor";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";

export const dynamic = "force-dynamic";

export default async function AdminContentGalleryPage() {
  const contentRepository = new ContentRepository();
  const settingsRepository = new GeneralSettingsRepository();

  const [content, generalSettings] = await Promise.all([
    new GetContentSettingsUseCase(contentRepository).execute(),
    settingsRepository.getSettings(),
  ]);

  return <CmsGalleryEditor initialContent={content.gallery} generalSettings={generalSettings} />;
}

import { CmsHomeEditor } from "@/modules/content/components/cms-home-editor";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { resolvePackageShowcaseCards } from "@/modules/content/services/package-showcase.service";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { PackageRepository } from "@/modules/packages/repositories/package.repository";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { TestimonialRepository } from "@/modules/testimonials/repositories/testimonial.repository";
import { GetApprovedTestimonialsUseCase } from "@/modules/testimonials/use-cases/get-approved-testimonials.use-case";

export const dynamic = "force-dynamic";

export default async function AdminContentHomePage() {
  const contentRepository = new ContentRepository();
  const packageRepository = new PackageRepository();
  const testimonialRepository = new TestimonialRepository();
  const settingsRepository = new GeneralSettingsRepository();

  const [content, activePackages, approvedTestimonials, generalSettings] = await Promise.all([
    new GetContentSettingsUseCase(contentRepository).execute(),
    packageRepository.findActivePackages(),
    new GetApprovedTestimonialsUseCase(testimonialRepository).execute(),
    settingsRepository.getSettings(),
  ]);

  const showcaseCards = resolvePackageShowcaseCards(content.packages.cards, activePackages);

  return (
    <CmsHomeEditor
      initialContent={content.home}
      recentGalleryItems={content.gallery.items}
      showcaseCards={showcaseCards}
      approvedTestimonials={approvedTestimonials}
      generalSettings={generalSettings}
    />
  );
}

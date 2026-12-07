import { Filter, Sparkles } from "lucide-react";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/common/components/ui/button";
import { GalleryJustifiedShowcase } from "@/modules/content/components/gallery-justified-showcase";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { DEFAULT_GALLERY_ITEMS } from "@/modules/content/schemas/content-settings.schema";

export const dynamic = "force-dynamic";

export default async function GalleryPage() {
  const tNav = await getTranslations("nav");
  const tPort = await getTranslations("portfolioPage");

  const contentRepo = new ContentRepository();
  const settings = await contentRepo.getContentSettings();

  const galleryTitle = settings.gallery?.title || tPort("headerTitle");
  const gallerySubtitle = settings.gallery?.subtitle || tPort("headerSubtitle");
  const galleryItems =
    settings.gallery?.items && settings.gallery.items.length > 0
      ? settings.gallery.items
      : DEFAULT_GALLERY_ITEMS;

  return (
    <div className="flex flex-col flex-1 bg-background text-foreground">
      {/* Main Gallery Content */}
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 sm:gap-6 pb-6 sm:pb-8 border-b border-border">
          <div className="flex flex-col gap-2 max-w-2xl">
            {settings.gallery?.tag && (
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                {settings.gallery.tag}
              </span>
            )}
            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-foreground tracking-tight">
              {galleryTitle}
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground mt-1">{gallerySubtitle}</p>
          </div>

          <div className="flex items-center gap-2 w-full md:w-auto">
            <Button
              size="default"
              asChild
              className="w-full sm:w-auto h-11 sm:h-8 rounded-full shadow-xs"
            >
              <Link href="/packages">
                <Sparkles className="size-3.5" />
                <span>{tNav("bookSession")}</span>
              </Link>
            </Button>
          </div>
        </div>

        {/* Filter Navigation Chips */}
        <div className="py-5 sm:py-8 flex flex-wrap items-center gap-2">
          <Button variant="default" size="default" className="rounded-full px-4 text-xs shadow-xs">
            <Filter className="size-3" />
            <span>{tPort("filterAll")}</span>
          </Button>
          <Button
            variant="outline"
            size="default"
            className="rounded-full px-4 text-xs border-border"
          >
            <span>{tPort("filterSolo")}</span>
          </Button>
          <Button
            variant="outline"
            size="default"
            className="rounded-full px-4 text-xs border-border"
          >
            <span>{tPort("filterCohort")}</span>
          </Button>
          <Button
            variant="outline"
            size="default"
            className="rounded-full px-4 text-xs border-border"
          >
            <span>{tPort("filterGolden")}</span>
          </Button>
          <Button
            variant="outline"
            size="default"
            className="rounded-full px-4 text-xs border-border"
          >
            <span>{tPort("filterStudio")}</span>
          </Button>
        </div>

        {/* Gallery Justified Showcase (Equal-Height Rows, Natural Photo Aspect Ratio) */}
        <GalleryJustifiedShowcase items={galleryItems} />
      </main>
    </div>
  );
}

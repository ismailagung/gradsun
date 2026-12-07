import { ArrowRight, Heart, Quote, Sparkles, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent } from "@/common/components/ui/card";
import { ImageLightboxTrigger } from "@/modules/content/components/image-lightbox-trigger";
import { PackageShowcaseCard } from "@/modules/content/components/package-showcase-card";
import { ContentRepository } from "@/modules/content/repositories/content.repository";
import { parseHeroHeadlineSegments } from "@/modules/content/services/hero-headline.service";
import { resolvePackageShowcaseCards } from "@/modules/content/services/package-showcase.service";
import { GetContentSettingsUseCase } from "@/modules/content/use-cases/get-content-settings.use-case";
import { PackageRepository } from "@/modules/packages/repositories/package.repository";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { GetGeneralSettingsUseCase } from "@/modules/settings/use-cases/get-general-settings.use-case";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const contentRepo = new ContentRepository();
  const getContentUseCase = new GetContentSettingsUseCase(contentRepo);
  const settings = await getContentUseCase.execute();
  const homeContent = settings.home;

  const packageRepo = new PackageRepository();
  const activePackages = await packageRepo.findActivePackages();

  const settingsRepo = new GeneralSettingsRepository();
  const getGeneralSettings = new GetGeneralSettingsUseCase(settingsRepo);
  const generalSettings = await getGeneralSettings.execute();

  const tHero = await getTranslations("hero");
  const tPortfolio = await getTranslations("landingPortfolio");
  const tPkg = await getTranslations("packagesSummary");
  const tTesti = await getTranslations("testimonials");
  const tMani = await getTranslations("manifesto");

  const resolvedPackages = resolvePackageShowcaseCards(
    settings.packages?.cards ?? [],
    activePackages,
    generalSettings.orders.downPaymentPercent,
    [tPkg("pkg1Feat1"), tPkg("pkg1Feat2"), tPkg("pkg1Feat3")],
  ).slice(0, 4);

  const showcaseCards =
    resolvedPackages.length > 0
      ? resolvedPackages.map((pkg) => ({
          key: pkg.cardId,
          href: `/packages?package=${encodeURIComponent(pkg.id)}`,
          thumbnailUrl: pkg.thumbnailUrl,
          imageAlt: pkg.title,
          title: pkg.title,
          description: pkg.description,
          price: pkg.price,
          scope: tPkg("cardScopeLabel", { count: pkg.editQuota }),
          features: pkg.features,
          duration: tPkg("cardDurationLabel", { minutes: pkg.durationMinutes }),
        }))
      : [1, 2, 3, 4].map((num) => ({
          key: `fallback-pkg-${num}`,
          href: "/packages",
          thumbnailUrl: "/logo-bg.jpg",
          imageAlt: tPkg(`pkg${num}ImageAlt` as "pkg1ImageAlt"),
          title: tPkg(`pkg${num}Title` as "pkg1Title"),
          description: null,
          price: tPkg(`pkg${num}Price` as "pkg1Price"),
          scope: tPkg(`pkg${num}Scope` as "pkg1Scope"),
          features: [
            tPkg(`pkg${num}Feat1` as "pkg1Feat1"),
            tPkg(`pkg${num}Feat2` as "pkg1Feat2"),
            tPkg(`pkg${num}Feat3` as "pkg1Feat3"),
          ],
          duration: tPkg(`pkg${num}Duration` as "pkg1Duration"),
        }));

  return (
    <div className="flex flex-col flex-1 bg-background text-foreground">
      {/* MAIN CONTENT BODY */}
      <main className="flex-1 flex flex-col">
        {/* HERO SECTION */}
        <section className="relative px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:py-20 overflow-hidden bg-background">
          <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column (7 cols) */}
            <div className="lg:col-span-7 flex flex-col items-start gap-6">
              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.1] text-foreground">
                {parseHeroHeadlineSegments(homeContent.hero.headline || tHero("headline")).map(
                  (segment) => (
                    <span
                      key={segment.key}
                      className={segment.highlighted ? "italic text-primary" : undefined}
                    >
                      {segment.text}
                    </span>
                  ),
                )}
              </h1>

              <p className="text-base sm:text-lg text-muted-foreground max-w-xl leading-relaxed">
                {homeContent.hero.subtitle || tHero("subtitle")}
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2 w-full sm:w-auto">
                <Button size="lg" asChild className="gap-2 rounded-xl shadow-sm text-sm">
                  <Link href="/packages">
                    <Sparkles className="size-4" />
                    <span>{homeContent.hero.primaryCta || tHero("primaryCta")}</span>
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  className="gap-2 rounded-xl text-sm border-border"
                >
                  <Link href="/gallery">
                    <span>{homeContent.hero.secondaryCta || tHero("secondaryCta")}</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>

            {/* Right Column (5 cols) — Arched Hero Showcase */}
            <div className="lg:col-span-5 relative flex justify-center items-center">
              <div className="relative w-full max-w-sm sm:max-w-md">
                {/* Main Arched Frame */}
                <ImageLightboxTrigger
                  src={homeContent.hero.heroImageUrl || "/logo-bg.jpg"}
                  alt={tHero("imageAlt")}
                  title={tHero("imageAlt")}
                  className="rounded-t-[10rem] rounded-b-3xl overflow-hidden border border-border bg-card shadow-xl aspect-[3/4]"
                >
                  <Image
                    src={homeContent.hero.heroImageUrl || "/logo-bg.jpg"}
                    alt={tHero("imageAlt")}
                    fill
                    unoptimized
                    referrerPolicy="no-referrer"
                    className="object-cover"
                    priority
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent pointer-events-none" />
                </ImageLightboxTrigger>

                {/* Floating Polaroid Offset Card */}
                <div className="absolute -bottom-6 -left-6 sm:-left-8 w-44 sm:w-52 p-2.5 rounded-2xl bg-white border-2 border-border shadow-2xl rotate-[-3deg] transition-transform duration-300 hover:rotate-0">
                  <ImageLightboxTrigger
                    src={homeContent.hero.polaroidImageUrl || "/logo-bg.jpg"}
                    alt={tHero("imageAlt")}
                    title={homeContent.hero.badgeTitle || tHero("badgeTitle")}
                    compact
                    className="w-full aspect-[4/3] rounded-xl overflow-hidden bg-muted border border-border/40"
                  >
                    <Image
                      src={homeContent.hero.polaroidImageUrl || "/logo-bg.jpg"}
                      alt={tHero("imageAlt")}
                      fill
                      unoptimized
                      referrerPolicy="no-referrer"
                      className="object-cover"
                    />
                  </ImageLightboxTrigger>
                  <div className="pt-2 px-1 flex items-center justify-between">
                    <span className="text-[11px] font-medium text-muted-foreground italic">
                      {homeContent.hero.badgeTitle || tHero("badgeTitle")}
                    </span>
                    <Heart className="size-3 text-muted-foreground stroke-[1.5]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RECENT GALLERY SHOWCASE */}
        <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 border-t border-border bg-secondary/20 w-full">
          <div className="max-w-7xl mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
              <div className="flex flex-col gap-2 max-w-xl">
                <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                  {homeContent.gallerySection?.tag || tPortfolio("tag")}
                </span>
                <h2 className="font-serif text-3xl sm:text-4xl text-foreground tracking-tight">
                  {homeContent.gallerySection?.title || tPortfolio("title")}
                </h2>
              </div>
              <p className="text-sm text-muted-foreground max-w-md">
                {homeContent.gallerySection?.subtitle || tPortfolio("subtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Portfolio Card 1 */}
              <Card className="group border-border bg-card p-3 rounded-3xl shadow-xs hover:shadow-lg transition-all">
                <ImageLightboxTrigger
                  src="/logo-bg.jpg"
                  alt={tPortfolio("item1Alt")}
                  title={tPortfolio("item1Title")}
                  subtitle={tPortfolio("item1Desc")}
                  className="aspect-[4/5] w-full rounded-2xl overflow-hidden bg-muted mb-3"
                >
                  <Image
                    src="/logo-bg.jpg"
                    alt={tPortfolio("item1Alt")}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </ImageLightboxTrigger>
                <CardContent className="p-2 flex flex-col gap-1.5">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {tPortfolio("item1Title")}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tPortfolio("item1Desc")}
                  </p>
                </CardContent>
              </Card>

              {/* Portfolio Card 2 */}
              <Card className="group border-border bg-card p-3 rounded-3xl shadow-xs hover:shadow-lg transition-all lg:translate-y-4">
                <ImageLightboxTrigger
                  src="/logo-bg.jpg"
                  alt={tPortfolio("item2Alt")}
                  title={tPortfolio("item2Title")}
                  subtitle={tPortfolio("item2Desc")}
                  className="aspect-[4/5] w-full rounded-2xl overflow-hidden bg-muted mb-3"
                >
                  <Image
                    src="/logo-bg.jpg"
                    alt={tPortfolio("item2Alt")}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </ImageLightboxTrigger>
                <CardContent className="p-2 flex flex-col gap-1.5">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {tPortfolio("item2Title")}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tPortfolio("item2Desc")}
                  </p>
                </CardContent>
              </Card>

              {/* Portfolio Card 3 */}
              <Card className="group border-border bg-card p-3 rounded-3xl shadow-xs hover:shadow-lg transition-all">
                <ImageLightboxTrigger
                  src="/logo-bg.jpg"
                  alt={tPortfolio("item3Alt")}
                  title={tPortfolio("item3Title")}
                  subtitle={tPortfolio("item3Desc")}
                  className="aspect-[4/5] w-full rounded-2xl overflow-hidden bg-muted mb-3"
                >
                  <Image
                    src="/logo-bg.jpg"
                    alt={tPortfolio("item3Alt")}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </ImageLightboxTrigger>
                <CardContent className="p-2 flex flex-col gap-1.5">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {tPortfolio("item3Title")}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tPortfolio("item3Desc")}
                  </p>
                </CardContent>
              </Card>

              {/* Portfolio Card 4 */}
              <Card className="group border-border bg-card p-3 rounded-3xl shadow-xs hover:shadow-lg transition-all lg:translate-y-4">
                <ImageLightboxTrigger
                  src="/logo-bg.jpg"
                  alt={tPortfolio("item4Alt")}
                  title={tPortfolio("item4Title")}
                  subtitle={tPortfolio("item4Desc")}
                  className="aspect-[4/5] w-full rounded-2xl overflow-hidden bg-muted mb-3"
                >
                  <Image
                    src="/logo-bg.jpg"
                    alt={tPortfolio("item4Alt")}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </ImageLightboxTrigger>
                <CardContent className="p-2 flex flex-col gap-1.5">
                  <h3 className="font-serif text-base sm:text-lg font-bold text-foreground group-hover:text-primary transition-colors">
                    {tPortfolio("item4Title")}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {tPortfolio("item4Desc")}
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CURATED PACKAGE TIERS (4 ARCHED CARDS) */}
        <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="flex flex-col gap-2 max-w-xl">
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                {homeContent.packagesSection?.tag || tPkg("tag")}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-foreground tracking-tight">
                {homeContent.packagesSection?.title || tPkg("title")}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              {homeContent.packagesSection?.subtitle || tPkg("subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {showcaseCards.map((card, index) => (
              <PackageShowcaseCard
                key={card.key}
                title={card.title}
                description={card.description}
                price={card.price}
                scope={card.scope}
                duration={card.duration}
                thumbnailUrl={card.thumbnailUrl}
                imageAlt={card.imageAlt}
                features={card.features}
                href={card.href}
                ctaLabel={tPkg("viewDetails")}
                stagger={index % 2 === 1}
              />
            ))}
          </div>
        </section>

        {/* 4. WALL OF LOVE / TESTIMONIALS */}
        <section className="py-16 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="flex flex-col gap-2 max-w-xl">
              <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                {homeContent.testimonialsSection?.tag || tTesti("tag")}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-foreground tracking-tight">
                {homeContent.testimonialsSection?.title || tTesti("title")}
              </h2>
            </div>
            <p className="text-sm text-muted-foreground max-w-md">
              {homeContent.testimonialsSection?.subtitle || tTesti("subtitle")}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Testimonial 1 */}
            <Card className="border-border bg-card p-6 rounded-2xl shadow-xs flex flex-col justify-between gap-6 relative">
              <Quote className="size-8 text-primary/20 absolute top-6 right-6" />
              <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 text-primary">
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed italic">
                  {tTesti("t1Quote")}
                </p>
              </CardContent>
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="size-10 rounded-full bg-secondary flex items-center justify-center font-serif text-sm font-semibold text-primary">
                  {tTesti("t1Initials")}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground font-serif">
                    {tTesti("t1Author")}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{tTesti("t1Role")}</span>
                    <span className="size-1 rounded-full bg-muted-foreground/60" />
                    <span>{tTesti("t1Year")}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Testimonial 2 */}
            <Card className="border-border bg-card p-6 rounded-2xl shadow-xs flex flex-col justify-between gap-6 relative">
              <Quote className="size-8 text-primary/20 absolute top-6 right-6" />
              <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 text-primary">
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed italic">
                  {tTesti("t2Quote")}
                </p>
              </CardContent>
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="size-10 rounded-full bg-secondary flex items-center justify-center font-serif text-sm font-semibold text-primary">
                  {tTesti("t2Initials")}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground font-serif">
                    {tTesti("t2Author")}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{tTesti("t2Role")}</span>
                    <span className="size-1 rounded-full bg-muted-foreground/60" />
                    <span>{tTesti("t2Year")}</span>
                  </div>
                </div>
              </div>
            </Card>

            {/* Testimonial 3 */}
            <Card className="border-border bg-card p-6 rounded-2xl shadow-xs flex flex-col justify-between gap-6 relative">
              <Quote className="size-8 text-primary/20 absolute top-6 right-6" />
              <CardContent className="p-0 flex flex-col gap-4">
                <div className="flex items-center gap-1 text-primary">
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                  <Star className="size-4 fill-primary" />
                </div>
                <p className="text-sm text-foreground/90 leading-relaxed italic">
                  {tTesti("t3Quote")}
                </p>
              </CardContent>
              <div className="flex items-center gap-3 pt-4 border-t border-border">
                <div className="size-10 rounded-full bg-secondary flex items-center justify-center font-serif text-sm font-semibold text-primary">
                  {tTesti("t3Initials")}
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-foreground font-serif">
                    {tTesti("t3Author")}
                  </span>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <span>{tTesti("t3Role")}</span>
                    <span className="size-1 rounded-full bg-muted-foreground/60" />
                    <span>{tTesti("t3Year")}</span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* 6. MASTER BOOKING MANIFESTO BANNER */}
        <section className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
          <div className="relative rounded-3xl overflow-hidden border border-border bg-foreground text-background p-8 sm:p-14 shadow-xl">
            <div className="relative z-10 max-w-2xl flex flex-col gap-4">
              <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-tight">
                {homeContent.manifesto.title || tMani("title")}
              </h2>
              <p className="text-sm sm:text-base text-background/80 leading-relaxed max-w-xl">
                {homeContent.manifesto.subtitle || tMani("subtitle")}
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-4">
                <Button
                  size="lg"
                  asChild
                  className="gap-2 rounded-xl text-sm shadow-md bg-background text-foreground hover:bg-background/90 font-medium"
                >
                  <Link href="/packages">
                    <span>{homeContent.manifesto.primaryCta || tMani("primaryCta")}</span>
                    <ArrowRight className="size-4" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="lg"
                  asChild
                  className="gap-2 rounded-xl text-sm border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
                >
                  <Link href="/packages">
                    <span>{homeContent.manifesto.secondaryCta || tMani("secondaryCta")}</span>
                  </Link>
                </Button>
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

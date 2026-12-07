"use client";

import { ArrowRight, Heart, Loader2, Quote, RotateCcw, Save, Sparkles } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";
import type { TestimonialRecord } from "@/modules/testimonials/repositories/testimonial.repository";
import { updateHomeContentAction } from "../actions/update-home-content.action";
import {
  DEFAULT_HOME_CONTENT,
  type GalleryPortfolioItem,
  type HomeCms,
} from "../schemas/content-settings.schema";
import { resolveRecentGalleryHighlights } from "../services/gallery-highlights.service";
import {
  parseHeroHeadlineSegments,
  stripHeadlineHighlightMarkers,
} from "../services/hero-headline.service";
import type { ResolvedPackageCard } from "../services/package-showcase.service";
import { ImageUploaderField } from "./image-uploader-field";
import { LivePreviewFrame } from "./live-preview-frame";
import { PackageShowcaseCard } from "./package-showcase-card";

type SectionKey =
  | "hero"
  | "gallerySection"
  | "packagesSection"
  | "testimonialsSection"
  | "manifesto";

interface CmsHomeEditorProps {
  initialContent: HomeCms;
  recentGalleryItems?: GalleryPortfolioItem[];
  showcaseCards?: ResolvedPackageCard[];
  approvedTestimonials?: TestimonialRecord[];
  generalSettings?: GeneralSettings;
}

export function CmsHomeEditor({
  initialContent,
  recentGalleryItems,
  showcaseCards = [],
  approvedTestimonials = [],
  generalSettings,
}: CmsHomeEditorProps) {
  const tCms = useTranslations("adminCms");
  const tPkgSummary = useTranslations("packagesSummary");
  const previewGalleryHighlights = resolveRecentGalleryHighlights(recentGalleryItems);

  const previewPackages =
    showcaseCards.length > 0
      ? showcaseCards.map((pkg) => ({
          id: pkg.cardId,
          title: pkg.title,
          description: pkg.description,
          price: pkg.price,
          scope: tPkgSummary("cardScopeLabel", { count: pkg.editQuota }),
          duration: tPkgSummary("cardDurationLabel", { minutes: pkg.durationMinutes }),
          thumbnailUrl: pkg.thumbnailUrl,
          features: pkg.features,
        }))
      : [1, 2, 3, 4].map((num) => ({
          id: `fallback-pkg-${num}`,
          title: tPkgSummary(`pkg${num}Title` as "pkg1Title"),
          description: null,
          price: tPkgSummary(`pkg${num}Price` as "pkg1Price"),
          scope: tPkgSummary(`pkg${num}Scope` as "pkg1Scope"),
          duration: tPkgSummary(`pkg${num}Duration` as "pkg1Duration"),
          thumbnailUrl: "/logo-bg.jpg",
          features: [
            tPkgSummary(`pkg${num}Feat1` as "pkg1Feat1"),
            tPkgSummary(`pkg${num}Feat2` as "pkg1Feat2"),
            tPkgSummary(`pkg${num}Feat3` as "pkg1Feat3"),
          ],
        }));

  const currentYear = String(new Date().getFullYear());
  const fallbackPreviewTestimonials = [
    {
      id: "preview-testi-1",
      authorName: tCms("sampleTesti1Author"),
      university: tCms("sampleTesti1University"),
      comment: tCms("sampleTesti1Quote"),
      graduationYear: currentYear,
    },
    {
      id: "preview-testi-2",
      authorName: tCms("sampleTesti2Author"),
      university: tCms("sampleTesti2University"),
      comment: tCms("sampleTesti2Quote"),
      graduationYear: currentYear,
    },
    {
      id: "preview-testi-3",
      authorName: tCms("sampleTesti3Author"),
      university: tCms("sampleTesti3University"),
      comment: tCms("sampleTesti3Quote"),
      graduationYear: currentYear,
    },
  ];

  const previewTestimonials =
    approvedTestimonials.length > 0
      ? approvedTestimonials.slice(0, 6).map((item) => ({
          id: item.id,
          authorName: item.authorName,
          university: item.university,
          comment: item.comment,
          graduationYear: String(new Date(item.approvedAt ?? item.createdAt).getFullYear()),
        }))
      : fallbackPreviewTestimonials;

  const [content, setContent] = useState<HomeCms>(initialContent);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [isSaving, setIsSaving] = useState(false);

  const [savingSection, setSavingSection] = useState<SectionKey | null>(null);
  const [savedSection, setSavedSection] = useState<SectionKey | null>(null);
  const [resetConfirmSection, setResetConfirmSection] = useState<SectionKey | null>(null);

  const isMobile = device === "mobile";

  const handleHeroChange = (field: keyof HomeCms["hero"], value: string) => {
    setContent((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        [field]: value,
      },
    }));
  };

  const handleSectionChange = (
    section: "gallerySection" | "packagesSection" | "testimonialsSection",
    field: "tag" | "title" | "subtitle",
    value: string,
  ) => {
    setContent((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value,
      },
    }));
  };

  const handleManifestoChange = (field: keyof HomeCms["manifesto"], value: string) => {
    setContent((prev) => ({
      ...prev,
      manifesto: {
        ...prev.manifesto,
        [field]: value,
      },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await updateHomeContentAction(content);
      if (res?.data) {
        toast.success(tCms("savedSuccess"));
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSection = async (section: SectionKey) => {
    setSavingSection(section);
    try {
      const res = await updateHomeContentAction(content);
      if (res?.data) {
        setSavedSection(section);
        toast.success(tCms("sectionSavedSuccess"));
        setTimeout(() => setSavedSection((prev) => (prev === section ? null : prev)), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setSavingSection(null);
    }
  };

  const handleConfirmReset = async () => {
    if (!resetConfirmSection) return;
    const targetSection = resetConfirmSection;
    const updatedContent = {
      ...content,
      [targetSection]: JSON.parse(JSON.stringify(DEFAULT_HOME_CONTENT[targetSection])),
    };
    setContent(updatedContent);
    setResetConfirmSection(null);
    try {
      setSavingSection(targetSection);
      const res = await updateHomeContentAction(updatedContent);
      if (res?.data) {
        setSavedSection(targetSection);
        toast.success(tCms("sectionSavedSuccess"));
        setTimeout(() => setSavedSection((prev) => (prev === targetSection ? null : prev)), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setSavingSection(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* CMS Header & Actions Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tCms("homeTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tCms("homeDesc")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            className="h-8 gap-1.5 text-xs"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>{isSaving ? tCms("btnSaving") : tCms("btnSave")}</span>
          </Button>
        </div>
      </div>

      {/* Main Split Grid: Editor (Left 5 cols) & Live Preview (Right 7 cols) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-5 space-y-4">
          {/* 1. HERO SECTION & MEDIA */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">{tCms("sectionHero")}</CardTitle>
              <CardDescription className="text-xs">{tCms("homeDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelHeroHeadline")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  placeholder={tCms("placeholderHeroHeadline")}
                  value={content.hero.headline}
                  onChange={(e) => handleHeroChange("headline", e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">{tCms("hintHeroHeadline")}</p>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.hero.subtitle}
                  onChange={(e) => handleHeroChange("subtitle", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    {tCms("labelPrimaryCta")}
                  </Label>
                  <Input
                    className="h-8 text-xs"
                    value={content.hero.primaryCta}
                    onChange={(e) => handleHeroChange("primaryCta", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    {tCms("labelSecondaryCta")}
                  </Label>
                  <Input
                    className="h-8 text-xs"
                    value={content.hero.secondaryCta}
                    onChange={(e) => handleHeroChange("secondaryCta", e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelPolaroidNote")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.hero.badgeTitle}
                  onChange={(e) => handleHeroChange("badgeTitle", e.target.value)}
                />
              </div>

              <div className="space-y-3">
                <ImageUploaderField
                  label={tCms("labelHeroImage")}
                  value={content.hero.heroImageUrl}
                  onChange={(url) => handleHeroChange("heroImageUrl", url)}
                  folder="hero"
                />
                <ImageUploaderField
                  label={tCms("labelPolaroidImage")}
                  value={content.hero.polaroidImageUrl}
                  onChange={(url) => handleHeroChange("polaroidImageUrl", url)}
                  folder="hero"
                />
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("hero")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetHero")}</span>
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {savedSection === "hero" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "hero"}
                  onClick={() => handleSaveSection("hero")}
                >
                  {savingSection === "hero" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>{savingSection === "hero" ? tCms("btnSaving") : tCms("btnSaveHero")}</span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* 2. RECENT GALLERY SECTION COPY */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">{tCms("sectionGallery")}</CardTitle>
              <CardDescription className="text-xs">
                {tCms("noticeGalleryPlaceholder")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTag")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.gallerySection.tag}
                  onChange={(e) => handleSectionChange("gallerySection", "tag", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.gallerySection.title}
                  onChange={(e) => handleSectionChange("gallerySection", "title", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.gallerySection.subtitle}
                  onChange={(e) =>
                    handleSectionChange("gallerySection", "subtitle", e.target.value)
                  }
                />
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("gallerySection")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetGallery")}</span>
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {savedSection === "gallerySection" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "gallerySection"}
                  onClick={() => handleSaveSection("gallerySection")}
                >
                  {savingSection === "gallerySection" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>
                    {savingSection === "gallerySection"
                      ? tCms("btnSaving")
                      : tCms("btnSaveGallery")}
                  </span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* 3. CURATED PACKAGES SECTION COPY */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">{tCms("sectionPackages")}</CardTitle>
              <CardDescription className="text-xs">
                {tCms("noticePackagesPlaceholder")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTag")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.packagesSection.tag}
                  onChange={(e) => handleSectionChange("packagesSection", "tag", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.packagesSection.title}
                  onChange={(e) => handleSectionChange("packagesSection", "title", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.packagesSection.subtitle}
                  onChange={(e) =>
                    handleSectionChange("packagesSection", "subtitle", e.target.value)
                  }
                />
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("packagesSection")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetPackages")}</span>
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {savedSection === "packagesSection" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "packagesSection"}
                  onClick={() => handleSaveSection("packagesSection")}
                >
                  {savingSection === "packagesSection" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>
                    {savingSection === "packagesSection"
                      ? tCms("btnSaving")
                      : tCms("btnSavePackages")}
                  </span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* 4. TESTIMONIALS SECTION COPY */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">{tCms("sectionTestimonials")}</CardTitle>
              <CardDescription className="text-xs">
                {tCms("noticeTestimonialsPlaceholder")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTag")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.testimonialsSection.tag}
                  onChange={(e) =>
                    handleSectionChange("testimonialsSection", "tag", e.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionTitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.testimonialsSection.title}
                  onChange={(e) =>
                    handleSectionChange("testimonialsSection", "title", e.target.value)
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSectionSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.testimonialsSection.subtitle}
                  onChange={(e) =>
                    handleSectionChange("testimonialsSection", "subtitle", e.target.value)
                  }
                />
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("testimonialsSection")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetTestimonials")}</span>
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {savedSection === "testimonialsSection" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "testimonialsSection"}
                  onClick={() => handleSaveSection("testimonialsSection")}
                >
                  {savingSection === "testimonialsSection" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>
                    {savingSection === "testimonialsSection"
                      ? tCms("btnSaving")
                      : tCms("btnSaveTestimonials")}
                  </span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* 5. MANIFESTO BANNER COPY */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">{tCms("sectionManifesto")}</CardTitle>
              <CardDescription className="text-xs">
                {tCms("labelManifestoSubtitle")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelManifestoTitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.manifesto.title}
                  onChange={(e) => handleManifestoChange("title", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelManifestoSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.manifesto.subtitle}
                  onChange={(e) => handleManifestoChange("subtitle", e.target.value)}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    {tCms("labelPrimaryCta")}
                  </Label>
                  <Input
                    className="h-8 text-xs"
                    value={content.manifesto.primaryCta}
                    onChange={(e) => handleManifestoChange("primaryCta", e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-foreground">
                    {tCms("labelSecondaryCta")}
                  </Label>
                  <Input
                    className="h-8 text-xs"
                    value={content.manifesto.secondaryCta}
                    onChange={(e) => handleManifestoChange("secondaryCta", e.target.value)}
                  />
                </div>
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/20">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                onClick={() => setResetConfirmSection("manifesto")}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetManifesto")}</span>
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {savedSection === "manifesto" && (
                  <span className="text-[11px] text-emerald-600 font-medium">
                    {tCms("sectionSavedSuccess")}
                  </span>
                )}
                <Button
                  type="button"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  disabled={savingSection === "manifesto"}
                  onClick={() => handleSaveSection("manifesto")}
                >
                  {savingSection === "manifesto" ? (
                    <Loader2 className="size-3 animate-spin" />
                  ) : (
                    <Save className="size-3" />
                  )}
                  <span>
                    {savingSection === "manifesto" ? tCms("btnSaving") : tCms("btnSaveManifesto")}
                  </span>
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>

        {/* Right Column: Full 1-Page Live Preview */}
        <div className="lg:col-span-7 sticky top-6">
          <LivePreviewFrame
            url="gradsun.studio/"
            device={device}
            onDeviceChange={setDevice}
            activeNav="home"
            branding={generalSettings?.branding}
            footer={generalSettings?.footer}
          >
            {/* 1. HERO SECTION LIVE PREVIEW */}
            <section className="px-4 sm:px-6 py-6 sm:py-8 bg-background">
              <div
                className={`grid gap-6 items-center ${
                  isMobile ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-12"
                }`}
              >
                <div
                  className={`flex flex-col items-start gap-3 ${
                    isMobile ? "w-full" : "sm:col-span-7"
                  }`}
                >
                  <h1 className="font-serif text-2xl sm:text-3xl tracking-tight leading-[1.1] text-foreground">
                    {parseHeroHeadlineSegments(content.hero.headline).map((segment) => (
                      <span
                        key={segment.key}
                        className={segment.highlighted ? "italic text-primary" : undefined}
                      >
                        {segment.text}
                      </span>
                    ))}
                  </h1>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                    {content.hero.subtitle}
                  </p>

                  <div
                    className={`flex gap-2 pt-1 w-full ${
                      isMobile ? "flex-col" : "flex-row flex-wrap items-center"
                    }`}
                  >
                    <Button size="sm" className="gap-1.5 rounded-xl text-xs h-8 shadow-xs">
                      <Sparkles className="size-3.5" />
                      <span>{content.hero.primaryCta}</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5 rounded-xl text-xs h-8 border-border"
                    >
                      <span>{content.hero.secondaryCta}</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                  </div>
                </div>

                <div
                  className={`relative flex justify-center items-center ${
                    isMobile ? "w-full pt-2" : "sm:col-span-5"
                  }`}
                >
                  <div className="relative w-full max-w-[200px] sm:max-w-[220px]">
                    <div className="relative rounded-t-[6rem] rounded-b-3xl overflow-hidden border border-border bg-card shadow-xl aspect-[3/4]">
                      <Image
                        src={content.hero.heroImageUrl || "/logo-bg.jpg"}
                        alt={
                          stripHeadlineHighlightMarkers(content.hero.headline) ||
                          tCms("previewNavBrand")
                        }
                        fill
                        unoptimized
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-foreground/60 via-transparent to-transparent pointer-events-none" />
                    </div>

                    <div className="absolute -bottom-3 -left-2 sm:-left-5 w-28 sm:w-36 p-2 rounded-2xl bg-white border-2 border-border shadow-2xl rotate-[-3deg] transition-transform duration-300 hover:rotate-0">
                      <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden bg-muted border border-border/40">
                        <Image
                          src={content.hero.polaroidImageUrl || "/logo-bg.jpg"}
                          alt={content.hero.badgeTitle}
                          fill
                          unoptimized
                          referrerPolicy="no-referrer"
                          className="object-cover"
                        />
                      </div>
                      <div className="pt-1.5 px-0.5 flex items-center justify-between text-black">
                        <span className="text-[9px] font-medium italic truncate max-w-[80px] sm:max-w-[100px] text-zinc-700">
                          {content.hero.badgeTitle}
                        </span>
                        <Heart className="size-2.5 text-zinc-500 stroke-[1.5]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 2. RECENT GALLERY SHOWCASE (Single Horizontal Row matching LoopingGalleryShowcase) */}
            <section className="px-4 sm:px-6 py-6 sm:py-8 border-t border-border bg-secondary/20 space-y-5">
              <div
                className={`flex justify-between gap-3 ${
                  isMobile ? "flex-col" : "flex-col sm:flex-row sm:items-end"
                }`}
              >
                <div className="flex flex-col gap-1 max-w-sm">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                    {content.gallerySection.tag}
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl text-foreground tracking-tight">
                    {content.gallerySection.title}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground max-w-xs">
                  {content.gallerySection.subtitle}
                </p>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
                {previewGalleryHighlights.map((item) => (
                  <Card
                    key={item.id}
                    className={`shrink-0 snap-start border-border bg-card p-2.5 rounded-3xl shadow-xs ${
                      isMobile ? "w-[74%]" : "w-[32%]"
                    }`}
                  >
                    <div className="relative aspect-[4/5] w-full rounded-2xl overflow-hidden bg-muted mb-2.5">
                      <Image
                        src={item.imageUrl || "/logo-bg.jpg"}
                        alt={item.title}
                        fill
                        unoptimized
                        referrerPolicy="no-referrer"
                        className="object-cover"
                      />
                    </div>
                    <CardContent className="p-1.5 flex flex-col gap-1">
                      <div className="flex items-start justify-between gap-1.5">
                        <h3 className="font-serif text-xs font-bold text-foreground line-clamp-1">
                          {item.title}
                        </h3>
                        {item.category ? (
                          <Badge variant="secondary" className="shrink-0 text-[9px] font-medium">
                            {item.category}
                          </Badge>
                        ) : null}
                      </div>
                      {item.description ? (
                        <p className="text-[10px] text-muted-foreground leading-relaxed line-clamp-2">
                          {item.description}
                        </p>
                      ) : null}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>

            {/* 3. CURATED PACKAGE TIERS (Shared Arched PackageShowcaseCard) */}
            <section className="px-4 sm:px-6 py-6 sm:py-8 space-y-5">
              <div
                className={`flex justify-between gap-3 ${
                  isMobile ? "flex-col" : "flex-col sm:flex-row sm:items-end"
                }`}
              >
                <div className="flex flex-col gap-1 max-w-sm">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                    {content.packagesSection.tag}
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl text-foreground tracking-tight">
                    {content.packagesSection.title}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground max-w-xs">
                  {content.packagesSection.subtitle}
                </p>
              </div>

              <div
                className={
                  isMobile
                    ? "flex gap-3 overflow-x-auto pb-2 snap-x"
                    : "grid grid-cols-2 lg:grid-cols-4 gap-3"
                }
              >
                {previewPackages.map((pkg, index) => (
                  <div
                    key={pkg.id}
                    className={isMobile ? "w-[82%] shrink-0 snap-start" : "min-w-0"}
                  >
                    <PackageShowcaseCard
                      title={pkg.title}
                      description={pkg.description}
                      price={pkg.price}
                      scope={pkg.scope}
                      duration={pkg.duration}
                      thumbnailUrl={pkg.thumbnailUrl}
                      imageAlt={pkg.title}
                      features={pkg.features}
                      ctaLabel={tPkgSummary("viewDetails")}
                      stagger={!isMobile && index % 2 === 1}
                    />
                  </div>
                ))}
              </div>
            </section>

            {/* 4. WALL OF LOVE / TESTIMONIALS (Max 2 Rows matching HomeTestimonialsSection) */}
            <section className="px-4 sm:px-6 py-6 sm:py-8 border-t border-border bg-secondary/15 space-y-5">
              <div
                className={`flex justify-between gap-3 ${
                  isMobile ? "flex-col" : "flex-col sm:flex-row sm:items-end"
                }`}
              >
                <div className="flex flex-col gap-1 max-w-sm">
                  <span className="text-[10px] font-semibold uppercase tracking-widest text-primary">
                    {content.testimonialsSection.tag}
                  </span>
                  <h2 className="font-serif text-lg sm:text-xl text-foreground tracking-tight">
                    {content.testimonialsSection.title}
                  </h2>
                </div>
                <p className="text-xs text-muted-foreground max-w-xs">
                  {content.testimonialsSection.subtitle}
                </p>
              </div>

              <div
                className={`grid gap-3 ${isMobile ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-3"}`}
              >
                {(isMobile ? previewTestimonials.slice(0, 2) : previewTestimonials.slice(0, 6)).map(
                  (item) => (
                    <Card
                      key={item.id}
                      className="h-full border-border bg-card p-4 rounded-2xl shadow-xs flex flex-col justify-between gap-3 relative"
                    >
                      <Quote className="size-6 text-primary/20 absolute top-4 right-4" />
                      <p className="text-xs pr-7 text-foreground/90 italic leading-relaxed line-clamp-4">
                        {item.comment}
                      </p>
                      <div className="pt-2.5 border-t border-border flex flex-col gap-0.5 min-w-0">
                        <span className="text-xs font-semibold text-foreground font-serif truncate">
                          {item.authorName}
                        </span>
                        <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground">
                          <span className="truncate">{item.university}</span>
                          <span className="size-1 rounded-full bg-muted-foreground/60 shrink-0" />
                          <span>{item.graduationYear}</span>
                        </div>
                      </div>
                    </Card>
                  ),
                )}
              </div>
            </section>

            {/* 5. MANIFESTO BANNER LIVE PREVIEW (Authentic Dark Theme) */}
            <section className="px-4 sm:px-6 py-6 sm:py-8">
              <div className="relative rounded-3xl overflow-hidden border border-border bg-foreground text-background p-6 sm:p-8 shadow-xl">
                <div className="relative z-10 max-w-xl space-y-3">
                  <h2 className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-background leading-snug">
                    {content.manifesto.title}
                  </h2>
                  <p className="text-xs sm:text-sm text-background/80 leading-relaxed max-w-md">
                    {content.manifesto.subtitle}
                  </p>
                  <div
                    className={`flex gap-2 pt-2 ${
                      isMobile ? "flex-col" : "flex-row flex-wrap items-center"
                    }`}
                  >
                    <Button
                      size="sm"
                      className="text-xs h-8 gap-1.5 rounded-xl shadow-xs bg-background text-foreground hover:bg-background/90 font-medium"
                    >
                      <span>{content.manifesto.primaryCta}</span>
                      <ArrowRight className="size-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-8 rounded-xl border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
                    >
                      <span>{content.manifesto.secondaryCta}</span>
                    </Button>
                  </div>
                </div>
              </div>
            </section>
          </LivePreviewFrame>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      <Dialog
        open={resetConfirmSection !== null}
        onOpenChange={(open) => !open && setResetConfirmSection(null)}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="font-serif text-lg">{tCms("dialogResetTitle")}</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {tCms("dialogResetDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setResetConfirmSection(null)}
            >
              <span>{tCms("btnCancel")}</span>
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 text-xs"
              onClick={handleConfirmReset}
            >
              <RotateCcw className="size-3 mr-1" />
              <span>{tCms("btnConfirmReset")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

"use client";

import { cn } from "cn";
import {
  ArrowDown,
  ArrowUp,
  Calendar as CalendarIcon,
  Check,
  Clock,
  GripVertical,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";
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
import type { PackageWithAddons } from "@/modules/packages/repositories/package.repository";
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";
import { updatePackagesContentAction } from "../actions/update-packages-content.action";
import {
  DEFAULT_PACKAGES_CONTENT,
  type PackageCardPresentation,
  type PackagesCms,
} from "../schemas/content-settings.schema";
import {
  buildCardsSavePayload,
  buildIntroSavePayload,
  formatIdrPrice,
  hasCardsChanges,
  hasIntroChanges,
  normalizeCardOrders,
  syncPackageCardsWithMaster,
} from "../services/package-showcase.service";
import { reorderListItems } from "../services/reorder-list.service";
import { ImageUploaderField } from "./image-uploader-field";
import { LivePreviewFrame } from "./live-preview-frame";
import { PackageShowcaseCard } from "./package-showcase-card";

interface CmsPackagesEditorProps {
  initialContent: PackagesCms;
  syncedInitialCards?: PackageCardPresentation[];
  availablePackages: PackageWithAddons[];
  generalSettings?: GeneralSettings;
}

export function CmsPackagesEditor({
  initialContent,
  syncedInitialCards,
  availablePackages,
  generalSettings,
}: CmsPackagesEditorProps) {
  const tCms = useTranslations("adminCms");
  const tPackages = useTranslations("adminPackages");
  const tPkgSummary = useTranslations("packagesSummary");
  const tPkgPage = useTranslations("packagesPage");

  const initialResolvedContent: PackagesCms = {
    ...initialContent,
    cards: syncedInitialCards ?? initialContent.cards,
  };

  const [persistedContent, setPersistedContent] = useState<PackagesCms>(initialResolvedContent);
  const [content, setContent] = useState<PackagesCms>(initialResolvedContent);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [previewSelectedPkgId, setPreviewSelectedPkgId] = useState<string>(
    initialResolvedContent.cards[0]?.packageId ?? availablePackages[0]?.id ?? "",
  );

  // Section 1: Intro state
  const [savingIntro, setSavingIntro] = useState(false);
  const [savedIntro, setSavedIntro] = useState(false);
  const [isResetIntroDialogOpen, setIsResetIntroDialogOpen] = useState(false);

  // Section 2: Presentation Cards state
  const [savingCards, setSavingCards] = useState(false);
  const [savedCards, setSavedCards] = useState(false);
  const [isResetCardsDialogOpen, setIsResetCardsDialogOpen] = useState(false);

  const isIntroDirty = hasIntroChanges(content, persistedContent);
  const isCardsDirty = hasCardsChanges(content, persistedContent);

  // Card Edit Modal Dialog & Drag State
  const [isCardDialogOpen, setIsCardDialogOpen] = useState(false);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);
  const [draggedCardId, setDraggedCardId] = useState<string | null>(null);
  const [dragOverCardId, setDragOverCardId] = useState<string | null>(null);

  // Card Form State
  const [cardPackageId, setCardPackageId] = useState("");
  const [cardThumbnailUrl, setCardThumbnailUrl] = useState("/logo-bg.jpg");
  const [cardFeatures, setCardFeatures] = useState<string[]>([]);
  const [cardOrder, setCardOrder] = useState(0);

  const isMobile = device === "mobile";

  // Section 1 Handlers
  const handleIntroChange = (field: keyof Omit<PackagesCms, "cards">, value: string) => {
    setContent((prev) => ({
      ...prev,
      [field]: value,
    }));
    setSavedIntro(false);
  };

  const handleSaveIntro = async () => {
    setSavingIntro(true);
    try {
      const payload = buildIntroSavePayload(content, persistedContent);
      const res = await updatePackagesContentAction(payload);
      if (res?.data) {
        const saved = res.data;
        setPersistedContent((prev) => ({
          ...prev,
          title: saved.title,
          subtitle: saved.subtitle,
        }));
        setContent((prev) => ({
          ...prev,
          title: saved.title,
          subtitle: saved.subtitle,
        }));
        setSavedIntro(true);
        toast.success(tCms("saveSuccess"));
        setTimeout(() => setSavedIntro(false), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setSavingIntro(false);
    }
  };

  const handleResetIntro = () => {
    setContent((prev) => ({
      ...prev,
      title: DEFAULT_PACKAGES_CONTENT.title,
      subtitle: DEFAULT_PACKAGES_CONTENT.subtitle,
    }));
    setIsResetIntroDialogOpen(false);
    setSavedIntro(false);
  };

  // Section 2 Handlers
  const handleSaveCards = async () => {
    setSavingCards(true);
    try {
      const payload = buildCardsSavePayload(content, persistedContent);
      const res = await updatePackagesContentAction(payload);
      if (res?.data) {
        const saved = res.data;
        setPersistedContent((prev) => ({
          ...prev,
          cards: saved.cards,
        }));
        setContent((prev) => ({
          ...prev,
          cards: saved.cards,
        }));
        setSavedCards(true);
        toast.success(tCms("saveSuccess"));
        setTimeout(() => setSavedCards(false), 3000);
      } else {
        toast.error(res?.serverError || tCms("saveError"));
      }
    } catch {
      toast.error(tCms("saveError"));
    } finally {
      setSavingCards(false);
    }
  };

  const handleResetCards = () => {
    setContent((prev) => ({
      ...prev,
      cards: syncPackageCardsWithMaster([], availablePackages),
    }));
    setIsResetCardsDialogOpen(false);
    setSavedCards(false);
  };

  // Card Edit Handler
  const openEditCardDialog = (card: PackageCardPresentation) => {
    setEditingCardId(card.id);
    setCardPackageId(card.packageId);
    setCardThumbnailUrl(card.thumbnailUrl);
    setCardFeatures(
      card.customFeatures && card.customFeatures.length > 0 ? card.customFeatures : [""],
    );
    setCardOrder(card.order);
    setIsCardDialogOpen(true);
  };

  const handleAddFeatureBullet = () => {
    setCardFeatures((prev) => [...prev, ""]);
  };

  const handleFeatureChange = (index: number, val: string) => {
    setCardFeatures((prev) => {
      const next = [...prev];
      next[index] = val;
      return next;
    });
  };

  const handleRemoveFeature = (index: number) => {
    setCardFeatures((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveCardModal = () => {
    if (!editingCardId || !cardPackageId) return;

    const cleanFeatures = cardFeatures.filter((f) => f.trim().length > 0);

    setContent((prev) => ({
      ...prev,
      cards: normalizeCardOrders(
        prev.cards.map((c) =>
          c.id === editingCardId
            ? {
                ...c,
                packageId: cardPackageId,
                thumbnailUrl: cardThumbnailUrl,
                customFeatures: cleanFeatures,
                order: cardOrder,
              }
            : c,
        ),
      ),
    }));

    setSavedCards(false);
    setIsCardDialogOpen(false);
  };

  const handleMoveCard = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    setContent((prev) => ({
      ...prev,
      cards: reorderListItems(prev.cards, index, targetIndex),
    }));
    setSavedCards(false);
  };

  const handleDropCard = (targetCardId: string) => {
    if (!draggedCardId || draggedCardId === targetCardId) {
      setDraggedCardId(null);
      setDragOverCardId(null);
      return;
    }

    setContent((prev) => {
      const fromIndex = prev.cards.findIndex((c) => c.id === draggedCardId);
      const toIndex = prev.cards.findIndex((c) => c.id === targetCardId);
      return {
        ...prev,
        cards: reorderListItems(prev.cards, fromIndex, toIndex),
      };
    });
    setDraggedCardId(null);
    setDragOverCardId(null);
    setSavedCards(false);
  };

  const findLinkedPackage = (pkgId: string) => {
    return availablePackages.find((p) => p.id === pkgId || p.slug === pkgId);
  };

  const getFeaturePlaceholder = (index: number) => {
    if (index === 0) return tCms("placeholderFeature1");
    if (index === 1) return tCms("placeholderFeature2");
    if (index === 2) return tCms("placeholderFeature3");
    return tCms("placeholderFeature");
  };

  const selectedPkgDetails = availablePackages.find(
    (p) => p.id === cardPackageId || p.slug === cardPackageId,
  );

  return (
    <div className="space-y-6">
      {/* CMS Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tCms("packagesTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tCms("packagesDesc")}</p>
        </div>
      </div>

      {/* Main Split Grid: Editor (Left) & Live Preview (Right) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-6 space-y-6">
          {/* SECTION 1: Headline, Narrative & Weather Guarantee Vow */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <CardTitle className="font-serif text-base font-semibold">
                    {tCms("sectionPackagesIntro")}
                  </CardTitle>
                  <CardDescription className="text-xs">{tCms("packagesDesc")}</CardDescription>
                </div>
                {isIntroDirty ? (
                  <Badge
                    variant="outline"
                    className="border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] shrink-0"
                  >
                    {tCms("unsavedChangesBadge")}
                  </Badge>
                ) : null}
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-1.5">
                <Label htmlFor="intro-title" className="text-xs font-medium">
                  {tCms("labelPackagesHeading")}
                </Label>
                <Input
                  id="intro-title"
                  value={content.title}
                  onChange={(e) => handleIntroChange("title", e.target.value)}
                  className="h-8 text-xs font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="intro-subtitle" className="text-xs font-medium">
                  {tCms("labelPackagesSubtitle")}
                </Label>
                <Input
                  id="intro-subtitle"
                  value={content.subtitle}
                  onChange={(e) => handleIntroChange("subtitle", e.target.value)}
                  className="h-8 text-xs font-sans"
                />
              </div>
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/10">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setIsResetIntroDialogOpen(true)}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetPackagesIntro")}</span>
              </Button>

              <div className="flex items-center gap-2">
                {savedIntro && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs"
                  >
                    <Check className="size-3" />
                    <span>{tCms("sectionSavedSuccess")}</span>
                  </Badge>
                )}
                <Button
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={handleSaveIntro}
                  disabled={savingIntro}
                >
                  {savingIntro ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Save className="size-3.5" />
                  )}
                  <span>{savingIntro ? tCms("btnSaving") : tCms("btnSavePackagesIntro")}</span>
                </Button>
              </div>
            </CardFooter>
          </Card>

          {/* SECTION 2: Storefront Showcase Cards (Visual Presentation) */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <CardTitle className="font-serif text-base font-semibold">
                      {tCms("sectionPackagesCards")}
                    </CardTitle>
                    {isCardsDirty ? (
                      <Badge
                        variant="outline"
                        className="border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400 text-[10px] shrink-0"
                      >
                        {tCms("unsavedChangesBadge")}
                      </Badge>
                    ) : null}
                  </div>
                  <CardDescription className="text-xs">{tCms("autoSyncNotice")}</CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="text-[10px] font-medium shrink-0 self-start sm:self-auto"
                >
                  {tCms("autoSyncBadge")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 pt-4">
              {content.cards.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  {tCms("noPackageCards")}
                </div>
              ) : (
                <ul className="space-y-2">
                  {content.cards.map((card, index) => {
                    const linkedPkg = findLinkedPackage(card.packageId);
                    const isDragged = draggedCardId === card.id;
                    const isDropTarget =
                      dragOverCardId === card.id && draggedCardId !== null && !isDragged;

                    return (
                      <li
                        key={card.id}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.effectAllowed = "move";
                          e.dataTransfer.setData("text/plain", card.id);
                          setDraggedCardId(card.id);
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                          if (dragOverCardId !== card.id) {
                            setDragOverCardId(card.id);
                          }
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          handleDropCard(card.id);
                        }}
                        onDragEnd={() => {
                          setDraggedCardId(null);
                          setDragOverCardId(null);
                        }}
                        className={cn(
                          "flex items-center justify-between gap-3 p-3 border rounded-xl bg-card hover:bg-muted/20 transition-colors shadow-2xs cursor-grab active:cursor-grabbing",
                          isDragged && "opacity-50 bg-muted/40",
                          isDropTarget && "border-primary/50 bg-primary/5 ring-1 ring-primary/30",
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GripVertical className="size-3.5 text-muted-foreground shrink-0" />
                          {/* Card order badge */}
                          <span className="text-[11px] font-mono font-medium text-muted-foreground w-5 text-center shrink-0">
                            {tCms("cardOrderNumber", { order: index + 1 })}
                          </span>

                          {/* Arched Thumbnail Preview */}
                          <div className="relative w-10 h-14 rounded-t-xl rounded-b-xs overflow-hidden bg-muted border shrink-0">
                            <Image
                              src={card.thumbnailUrl}
                              alt={linkedPkg?.title || card.packageId}
                              fill
                              unoptimized
                              referrerPolicy="no-referrer"
                              className="object-cover"
                            />
                          </div>

                          {/* Card Details */}
                          <div className="flex flex-col min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-medium text-xs text-foreground truncate">
                                {linkedPkg ? linkedPkg.title : tCms("unlinkedPackageWarning")}
                              </span>
                              {linkedPkg && !linkedPkg.isActive ? (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] px-1.5 py-0 font-medium border-amber-500/50 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                                >
                                  {tCms("inactivePackageBadge")}
                                </Badge>
                              ) : null}
                            </div>
                            <span className="text-[11px] text-muted-foreground font-mono">
                              {`${linkedPkg ? formatIdrPrice(linkedPkg.basePrice) : "-"} • ${tCms("cardHighlightsCount", { count: card.customFeatures.length })}`}
                            </span>
                          </div>
                        </div>

                        {/* Controls */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => handleMoveCard(index, "up")}
                            disabled={index === 0}
                            aria-label={tCms("btnMoveUp")}
                          >
                            <ArrowUp className="size-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0"
                            onClick={() => handleMoveCard(index, "down")}
                            disabled={index === content.cards.length - 1}
                            aria-label={tCms("btnMoveDown")}
                          >
                            <ArrowDown className="size-3" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 text-xs px-2 gap-1"
                            onClick={() => openEditCardDialog(card)}
                          >
                            <span>{tCms("btnEditCard")}</span>
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
            <CardFooter className="flex items-center justify-between border-t pt-3 bg-muted/10">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1.5"
                onClick={() => setIsResetCardsDialogOpen(true)}
              >
                <RotateCcw className="size-3" />
                <span>{tCms("btnResetPackagesCards")}</span>
              </Button>

              <div className="flex items-center gap-2">
                {savedCards && (
                  <Badge
                    variant="outline"
                    className="gap-1 border-emerald-500/50 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs"
                  >
                    <Check className="size-3" />
                    <span>{tCms("sectionSavedSuccess")}</span>
                  </Badge>
                )}
                <Button
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={handleSaveCards}
                  disabled={savingCards}
                >
                  {savingCards ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <Save className="size-3.5" />
                  )}
                  <span>{savingCards ? tCms("btnSaving") : tCms("btnSavePackagesCards")}</span>
                </Button>
              </div>
            </CardFooter>
          </Card>
        </div>

        {/* Right Column: Live Storefront Preview */}
        <div className="lg:col-span-6 sticky top-20">
          <LivePreviewFrame
            url="gradsun.studio/packages"
            device={device}
            onDeviceChange={setDevice}
            activeNav="packages"
            branding={generalSettings?.branding}
            footer={generalSettings?.footer}
          >
            <div className="p-4 sm:p-6 space-y-6">
              {/* Page Header matching /packages */}
              <div className="pb-5 border-b border-border">
                <div className="flex flex-col gap-1.5 max-w-xl">
                  <h1 className="font-serif text-2xl sm:text-3xl text-foreground tracking-tight">
                    {content.title}
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    {content.subtitle}
                  </p>
                </div>
              </div>

              {/* Main Booking Stepper Split matching PackagesBookingFlow */}
              <div
                className={`grid gap-5 items-start ${
                  isMobile ? "grid-cols-1" : "grid-cols-1 lg:grid-cols-12"
                }`}
              >
                <div className={isMobile ? "space-y-5" : "lg:col-span-8 space-y-5"}>
                  {/* Step 1: Package Cards Grid (2-col desktop, 1-col mobile) */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-serif shrink-0">
                        {"1"}
                      </span>
                      <h2 className="font-serif text-base sm:text-lg font-semibold text-foreground">
                        {tPkgPage("step1Title")}
                      </h2>
                    </div>

                    <div
                      className={`grid gap-4 ${
                        isMobile ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"
                      }`}
                    >
                      {content.cards.map((card) => {
                        const linkedPkg = findLinkedPackage(card.packageId);
                        const isInactivePkg = Boolean(linkedPkg && !linkedPkg.isActive);
                        const isSelected = previewSelectedPkgId === card.packageId;
                        return (
                          <PackageShowcaseCard
                            key={card.id}
                            title={linkedPkg ? linkedPkg.title : tCms("unlinkedPackageWarning")}
                            description={linkedPkg?.description}
                            price={linkedPkg ? formatIdrPrice(linkedPkg.basePrice) : "-"}
                            scope={
                              linkedPkg
                                ? tPkgSummary("cardScopeLabel", { count: linkedPkg.editQuota })
                                : "-"
                            }
                            duration={
                              linkedPkg
                                ? tPkgSummary("cardDurationLabel", {
                                    minutes: linkedPkg.durationMinutes,
                                  })
                                : "-"
                            }
                            thumbnailUrl={card.thumbnailUrl}
                            imageAlt={linkedPkg?.title || card.packageId}
                            features={card.customFeatures}
                            selected={isSelected}
                            onSelect={() => setPreviewSelectedPkgId(card.packageId)}
                            ctaLabel={tPkgSummary("selectPackageCta")}
                            selectedLabel={tPkgPage("selectedBadge")}
                            inactiveLabel={
                              isInactivePkg ? tCms("hiddenOnStorefrontBadge") : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Schedule & Operating Hours Preview matching PackagesBookingFlow */}
                  <div className="space-y-3 pt-4 border-t border-border">
                    <div className="flex items-center gap-2">
                      <span className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-serif shrink-0">
                        {"2"}
                      </span>
                      <h2 className="font-serif text-base sm:text-lg font-semibold text-foreground">
                        {tPkgPage("step2Title")}
                      </h2>
                    </div>

                    <div className="rounded-2xl border border-border bg-card p-3.5 shadow-xs space-y-2.5">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 text-xs font-serif font-semibold">
                          <CalendarIcon className="size-3.5 text-primary" />
                          <span>{tPkgPage("selectedDateTitle")}</span>
                        </div>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          <Clock className="size-3 mr-1" />
                          <span>
                            {tPkgPage("operatingHoursBadge", {
                              start: generalSettings?.orders.operatingHoursStart || "08:00",
                              end: generalSettings?.orders.operatingHoursEnd || "18:00",
                            })}
                          </span>
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {tPkgPage("selectedDateSubtitle")}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Right Sticky Reservation Summary Card matching PackagesBookingFlow */}
                <div className={isMobile ? "" : "lg:col-span-4"}>
                  {(() => {
                    const activePkg =
                      findLinkedPackage(previewSelectedPkgId) ??
                      findLinkedPackage(content.cards[0]?.packageId ?? "") ??
                      availablePackages[0];
                    const dpPercent = generalSettings?.orders.downPaymentPercent ?? 30;
                    const basePrice = activePkg?.basePrice ?? 450000;
                    const dpAmount = Math.round((basePrice * dpPercent) / 100);
                    return (
                      <Card className="border-border bg-card rounded-2xl p-4 shadow-xs space-y-3">
                        <h3 className="font-serif text-sm font-bold text-foreground border-b border-border/60 pb-2">
                          {tPkgPage("orderSummaryTitle")}
                        </h3>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-muted-foreground">
                              {tPkgPage("basePriceLabel")}
                            </span>
                            <span className="font-mono font-semibold text-foreground">
                              {formatIdrPrice(basePrice)}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 text-primary font-semibold">
                            <span>{tPkgPage("dpAmountLabel", { percent: dpPercent })}</span>
                            <span className="font-mono">{formatIdrPrice(dpAmount)}</span>
                          </div>
                        </div>
                        <Button type="button" size="sm" className="w-full h-8 rounded-xl text-xs">
                          <span>{tPkgPage("bookNowCta")}</span>
                        </Button>
                      </Card>
                    );
                  })()}
                </div>
              </div>
            </div>
          </LivePreviewFrame>
        </div>
      </div>

      {/* Add / Edit Presentation Card Dialog */}
      <Dialog open={isCardDialogOpen} onOpenChange={setIsCardDialogOpen}>
        <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-x-hidden overflow-y-auto">
          <DialogHeader className="pb-3 border-b">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <Sparkles className="size-4" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="font-serif text-lg font-semibold text-foreground">
                  {tCms("dialogEditCardTitle")}
                </DialogTitle>
                <DialogDescription className="text-xs font-sans text-muted-foreground mt-0.5">
                  {tCms("dialogCardDesc")}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-4 py-3">
            {/* Linked Master Package (Read-only, auto-synced 1:1) */}
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{tCms("labelSelectPackage")}</Label>
              {selectedPkgDetails ? (
                <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-xs text-foreground">
                      {selectedPkgDetails.title}
                    </span>
                    <Badge variant="outline" className="font-mono text-[11px]">
                      {formatIdrPrice(selectedPkgDetails.basePrice)}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-2 font-normal text-muted-foreground border-border bg-background"
                    >
                      {`${selectedPkgDetails.durationMinutes} ${tPackages("minutesSuffix")}`}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="text-[10px] py-0 px-2 font-normal text-muted-foreground border-border bg-background"
                    >
                      {`${selectedPkgDetails.editQuota} ${tPackages("photosSuffix")}`}
                    </Badge>
                  </div>
                </div>
              ) : null}

              {selectedPkgDetails && !selectedPkgDetails.isActive ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  {tCms("inactivePackageWarning")}
                </p>
              ) : null}
            </div>

            {/* Arched Thumbnail Photo via ImageUploaderField */}
            <ImageUploaderField
              label={tCms("labelCardThumbnail")}
              value={cardThumbnailUrl}
              onChange={setCardThumbnailUrl}
              folder="packages"
              aspectRatio="arch"
            />

            {/* Custom Features Bullets */}
            <div className="space-y-2 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-medium">{tCms("labelCardFeatures")}</Label>
                  <p className="text-[11px] text-muted-foreground">{tCms("hintCardFeatures")}</p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs gap-1"
                  onClick={handleAddFeatureBullet}
                >
                  <Plus className="size-3" />
                  <span>{tCms("btnAddFeatureBullet")}</span>
                </Button>
              </div>

              <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                {cardFeatures.map((feat, idx) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: form inputs
                  <div key={idx} className="flex items-center gap-2">
                    <span className="text-[11px] font-mono text-muted-foreground w-4 text-right">
                      {tCms("bulletNumber", { num: idx + 1 })}
                    </span>
                    <Input
                      value={feat}
                      onChange={(e) => handleFeatureChange(idx, e.target.value)}
                      placeholder={getFeaturePlaceholder(idx)}
                      className="h-8 text-xs font-sans flex-1"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleRemoveFeature(idx)}
                      aria-label={tCms("btnRemoveBullet")}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-2 pt-3 border-t">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setIsCardDialogOpen(false)}
            >
              {tPackages("btnCancel")}
            </Button>
            <Button size="sm" className="h-8 text-xs gap-1.5" onClick={handleSaveCardModal}>
              <Check className="size-3.5" />
              <span>{tPackages("btnSave")}</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Section 1 Confirmation Dialog */}
      <Dialog open={isResetIntroDialogOpen} onOpenChange={setIsResetIntroDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {tCms("dialogResetPackagesIntroTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs font-sans">
              {tCms("dialogResetPackagesIntroDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setIsResetIntroDialogOpen(false)}
            >
              {tCms("btnCancel")}
            </Button>
            <Button size="sm" className="h-8 text-xs" onClick={handleResetIntro}>
              {tCms("btnConfirmReset")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Section 2 Confirmation Dialog */}
      <Dialog open={isResetCardsDialogOpen} onOpenChange={setIsResetCardsDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">
              {tCms("dialogResetPackagesCardsTitle")}
            </DialogTitle>
            <DialogDescription className="text-xs font-sans">
              {tCms("dialogResetPackagesCardsDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setIsResetCardsDialogOpen(false)}
            >
              {tCms("btnCancel")}
            </Button>
            <Button size="sm" className="h-8 text-xs" onClick={handleResetCards}>
              {tCms("btnConfirmReset")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

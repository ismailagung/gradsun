"use client";

import {
  Calendar,
  Camera,
  Check,
  Clock,
  FileText,
  Laptop,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Palette,
  Percent,
  QrCode,
  Receipt,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Video,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/common/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/common/components/ui/tabs";
import { Textarea } from "@/common/components/ui/textarea";
import { ImageUploaderField } from "@/modules/content/components/image-uploader-field";
import {
  StorefrontFooterPreview,
  StorefrontHeaderPreview,
} from "@/modules/content/components/live-preview-frame";
import { normalizeCodeSegment } from "@/modules/reservations/services/booking-code.service";
import { updateGeneralSettingsAction } from "../actions/update-general-settings.action";
import { DEFAULT_GENERAL_SETTINGS, type GeneralSettings } from "../schemas/general-settings.schema";
import { formatFooterCopyright } from "../services/footer-copyright.service";

interface GeneralSettingsManagerProps {
  initialSettings: GeneralSettings;
}

const AUTHENTIC_PACKAGES = [
  { name: "Single Package 1", price: 450000 },
  { name: "Single Package 2", price: 550000 },
  { name: "Group Package 1", price: 750000 },
  { name: "Group Package 2", price: 950000 },
];

function sanitizeSettings(initial?: Partial<GeneralSettings> | null): GeneralSettings {
  return {
    branding: {
      brandName: initial?.branding?.brandName ?? DEFAULT_GENERAL_SETTINGS.branding.brandName,
      brandTagline:
        initial?.branding?.brandTagline ?? DEFAULT_GENERAL_SETTINGS.branding.brandTagline,
      logoUrl: initial?.branding?.logoUrl ?? DEFAULT_GENERAL_SETTINGS.branding.logoUrl,
      showBrandText:
        initial?.branding?.showBrandText ?? DEFAULT_GENERAL_SETTINGS.branding.showBrandText,
    },
    footer: {
      description: initial?.footer?.description ?? DEFAULT_GENERAL_SETTINGS.footer.description,
      ownerName: initial?.footer?.ownerName ?? DEFAULT_GENERAL_SETTINGS.footer.ownerName,
      whatsappUrl: initial?.footer?.whatsappUrl ?? DEFAULT_GENERAL_SETTINGS.footer.whatsappUrl,
      whatsappNumber:
        initial?.footer?.whatsappNumber ?? DEFAULT_GENERAL_SETTINGS.footer.whatsappNumber,
      showWhatsapp: initial?.footer?.showWhatsapp ?? DEFAULT_GENERAL_SETTINGS.footer.showWhatsapp,
      instagramUrl: initial?.footer?.instagramUrl ?? DEFAULT_GENERAL_SETTINGS.footer.instagramUrl,
      instagramHandle:
        initial?.footer?.instagramHandle ?? DEFAULT_GENERAL_SETTINGS.footer.instagramHandle,
      showInstagram:
        initial?.footer?.showInstagram ?? DEFAULT_GENERAL_SETTINGS.footer.showInstagram,
      tiktokUrl: initial?.footer?.tiktokUrl ?? DEFAULT_GENERAL_SETTINGS.footer.tiktokUrl,
      tiktokHandle: initial?.footer?.tiktokHandle ?? DEFAULT_GENERAL_SETTINGS.footer.tiktokHandle,
      showTiktok: initial?.footer?.showTiktok ?? DEFAULT_GENERAL_SETTINGS.footer.showTiktok,
      youtubeUrl: initial?.footer?.youtubeUrl ?? DEFAULT_GENERAL_SETTINGS.footer.youtubeUrl,
      youtubeHandle:
        initial?.footer?.youtubeHandle ?? DEFAULT_GENERAL_SETTINGS.footer.youtubeHandle,
      showYoutube: initial?.footer?.showYoutube ?? DEFAULT_GENERAL_SETTINGS.footer.showYoutube,
      email: initial?.footer?.email ?? DEFAULT_GENERAL_SETTINGS.footer.email,
      showEmail: initial?.footer?.showEmail ?? DEFAULT_GENERAL_SETTINGS.footer.showEmail,
      basecampAddress:
        initial?.footer?.basecampAddress ?? DEFAULT_GENERAL_SETTINGS.footer.basecampAddress,
      showBasecamp: initial?.footer?.showBasecamp ?? DEFAULT_GENERAL_SETTINGS.footer.showBasecamp,
      copyrightText:
        initial?.footer?.copyrightText ?? DEFAULT_GENERAL_SETTINGS.footer.copyrightText,
      termsOfService:
        initial?.footer?.termsOfService ?? DEFAULT_GENERAL_SETTINGS.footer.termsOfService,
    },
    orders: {
      downPaymentPercent:
        initial?.orders?.downPaymentPercent ?? DEFAULT_GENERAL_SETTINGS.orders.downPaymentPercent,
      trackingCodePrefix:
        initial?.orders?.trackingCodePrefix ?? DEFAULT_GENERAL_SETTINGS.orders.trackingCodePrefix,
      paymentDueHours:
        initial?.orders?.paymentDueHours ?? DEFAULT_GENERAL_SETTINGS.orders.paymentDueHours,
      operatingHoursStart:
        initial?.orders?.operatingHoursStart ?? DEFAULT_GENERAL_SETTINGS.orders.operatingHoursStart,
      operatingHoursEnd:
        initial?.orders?.operatingHoursEnd ?? DEFAULT_GENERAL_SETTINGS.orders.operatingHoursEnd,
      bankTransferInstructions:
        initial?.orders?.bankTransferInstructions ??
        DEFAULT_GENERAL_SETTINGS.orders.bankTransferInstructions,
      qrisImageUrl: initial?.orders?.qrisImageUrl ?? DEFAULT_GENERAL_SETTINGS.orders.qrisImageUrl,
      showQris: initial?.orders?.showQris ?? DEFAULT_GENERAL_SETTINGS.orders.showQris,
      termsAndConditions:
        initial?.orders?.termsAndConditions ?? DEFAULT_GENERAL_SETTINGS.orders.termsAndConditions,
    },
  };
}

export function GeneralSettingsManager({ initialSettings }: GeneralSettingsManagerProps) {
  const t = useTranslations("adminSettings");
  const [savedSettings, setSavedSettings] = useState<GeneralSettings>(() =>
    sanitizeSettings(initialSettings),
  );
  const [settings, setSettings] = useState<GeneralSettings>(() =>
    sanitizeSettings(initialSettings),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isResetDialogOpen, setIsResetDialogOpen] = useState(false);
  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleBrandingChange = <K extends keyof GeneralSettings["branding"]>(
    field: K,
    value: GeneralSettings["branding"][K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      branding: { ...prev.branding, [field]: value },
    }));
  };

  const handleFooterChange = <K extends keyof GeneralSettings["footer"]>(
    field: K,
    value: GeneralSettings["footer"][K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      footer: { ...prev.footer, [field]: value },
    }));
  };

  const handleOrdersChange = <K extends keyof GeneralSettings["orders"]>(
    field: K,
    value: GeneralSettings["orders"][K],
  ) => {
    setSettings((prev) => ({
      ...prev,
      orders: { ...prev.orders, [field]: value },
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const result = await updateGeneralSettingsAction(settings);
      if (result?.data) {
        const nextSettings = sanitizeSettings(result.data);
        setSettings(nextSettings);
        setSavedSettings(nextSettings);
        toast.success(t("saveSuccess"));
      } else {
        toast.error(result?.serverError || t("saveError"));
      }
    } catch {
      toast.error(t("saveError"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmReset = () => {
    setSettings(JSON.parse(JSON.stringify(DEFAULT_GENERAL_SETTINGS)));
    setIsResetDialogOpen(false);
  };

  const handleDiscard = () => {
    setSettings(savedSettings);
  };

  const currentDp = settings.orders.downPaymentPercent;
  const samplePrice = 1000000;
  const sampleDp = Math.round((samplePrice * currentDp) / 100);
  const sampleRem = samplePrice - sampleDp;

  return (
    <div className="space-y-6">
      {/* Top Header Action Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{t("subtitle")}</p>
        </div>

        <div className="flex w-full sm:w-auto items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-11 flex-1 sm:h-8 sm:flex-none gap-1.5 text-xs"
            onClick={() => setIsResetDialogOpen(true)}
            disabled={isSaving}
          >
            <RotateCcw className="size-3.5" />
            <span>{t("btnReset")}</span>
          </Button>

          <Button
            type="button"
            size="sm"
            className="h-11 flex-1 sm:h-8 sm:flex-none gap-1.5 text-xs shadow-xs"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <Loader2 className="size-3.5 animate-spin" />
            ) : (
              <Save className="size-3.5" />
            )}
            <span>{isSaving ? t("btnSaving") : t("btnSave")}</span>
          </Button>
        </div>
      </div>

      {/* Grouped Tabs */}
      <Tabs defaultValue="branding" className="w-full space-y-6">
        <TabsList className="grid w-full grid-cols-2 h-auto! sm:inline-flex sm:w-fit sm:h-9! gap-1 p-1 bg-muted/60 border border-border rounded-lg">
          <TabsTrigger
            value="branding"
            className="gap-2 text-xs font-medium px-3 sm:px-4 h-9 sm:h-7 transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold data-[state=active]:shadow-xs data-[state=active]:border data-[state=active]:border-border/60 [&[data-state=active]>svg]:text-primary"
          >
            <Palette className="size-3.5" />
            <span>{t("tabBranding")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="contact"
            className="gap-2 text-xs font-medium px-3 sm:px-4 h-9 sm:h-7 transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold data-[state=active]:shadow-xs data-[state=active]:border data-[state=active]:border-border/60 [&[data-state=active]>svg]:text-primary"
          >
            <MessageCircle className="size-3.5" />
            <span>{t("tabContact")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="footer"
            className="gap-2 text-xs font-medium px-3 sm:px-4 h-9 sm:h-7 transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold data-[state=active]:shadow-xs data-[state=active]:border data-[state=active]:border-border/60 [&[data-state=active]>svg]:text-primary"
          >
            <FileText className="size-3.5" />
            <span>{t("tabFooter")}</span>
          </TabsTrigger>
          <TabsTrigger
            value="orders"
            className="gap-2 text-xs font-medium px-3 sm:px-4 h-9 sm:h-7 transition-all data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:font-semibold data-[state=active]:shadow-xs data-[state=active]:border data-[state=active]:border-border/60 [&[data-state=active]>svg]:text-primary"
          >
            <Receipt className="size-3.5" />
            <span>{t("tabOrders")}</span>
          </TabsTrigger>
        </TabsList>

        {/* ============================================================== */}
        {/* TAB 1: BRANDING & IDENTITY */}
        {/* ============================================================== */}
        <TabsContent value="branding" className="space-y-6">
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Sparkles className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t("sectionBrandingTitle")}
                  </CardTitle>
                  <CardDescription className="text-xs">{t("sectionBrandingDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                <div className="space-y-4">
                  <ImageUploaderField
                    label={t("labelLogo")}
                    value={settings.branding.logoUrl ?? ""}
                    onChange={(url) => handleBrandingChange("logoUrl", url)}
                    folder="general"
                    aspectRatio="square"
                  />

                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20">
                    <div>
                      <Label className="text-xs font-medium">{t("labelShowBrandText")}</Label>
                    </div>
                    <Button
                      type="button"
                      variant={settings.branding.showBrandText ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs px-3"
                      onClick={() =>
                        handleBrandingChange("showBrandText", !settings.branding.showBrandText)
                      }
                    >
                      {settings.branding.showBrandText ? <Check className="size-3 mr-1" /> : null}
                      <span>
                        {settings.branding.showBrandText ? t("statusActive") : t("statusHidden")}
                      </span>
                    </Button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="brand-name" className="text-xs font-medium">
                      {t("labelBrandName")}
                    </Label>
                    <Input
                      id="brand-name"
                      className="h-8 text-xs font-sans"
                      value={settings.branding.brandName ?? ""}
                      onChange={(e) => handleBrandingChange("brandName", e.target.value)}
                      placeholder={t("placeholderBrandName")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="brand-tagline" className="text-xs font-medium">
                      {t("labelBrandTagline")}
                    </Label>
                    <Input
                      id="brand-tagline"
                      className="h-8 text-xs font-sans"
                      value={settings.branding.brandTagline ?? ""}
                      onChange={(e) => handleBrandingChange("brandTagline", e.target.value)}
                      placeholder={t("placeholderBrandTagline")}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Full-Width Header Preview */}
          <Card className="bg-card shadow-xs border-border">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Laptop className="size-4 text-muted-foreground" />
                <div>
                  <CardTitle className="text-sm font-semibold">{t("previewNavbarTitle")}</CardTitle>
                  <CardDescription className="text-xs">{t("previewNavbarDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="rounded-xl border border-border bg-background overflow-hidden shadow-xs">
                <StorefrontHeaderPreview branding={settings.branding} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================== */}
        {/* TAB 2: CONTACT & SOCIALS (SINGLE SOURCE OF TRUTH) */}
        {/* ============================================================== */}
        <TabsContent value="contact" className="space-y-6">
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <MessageCircle className="size-4 text-emerald-500" />
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t("sectionContactTitle")}
                  </CardTitle>
                  <CardDescription className="text-xs">{t("sectionContactDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-6">
              <div className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground flex items-start gap-2">
                <Sparkles className="size-3.5 text-primary shrink-0 mt-0.5" />
                <span>{t("hintSocialToggles")}</span>
              </div>

              {/* 1. WhatsApp Official Section */}
              <div className="p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <MessageCircle className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                    <span className="text-xs font-semibold text-foreground">
                      {t("labelWhatsappNumber")}
                    </span>
                    <Badge
                      variant="outline"
                      className="text-[10px] text-emerald-700 dark:text-emerald-300 border-emerald-500/30 bg-emerald-500/10"
                    >
                      {"Official Studio WhatsApp"}
                    </Badge>
                  </div>
                  <Button
                    type="button"
                    variant={settings.footer.showWhatsapp ? "default" : "outline"}
                    size="sm"
                    className="h-9 sm:h-7 text-xs px-3 shrink-0"
                    onClick={() =>
                      handleFooterChange("showWhatsapp", !settings.footer.showWhatsapp)
                    }
                  >
                    {settings.footer.showWhatsapp ? <Check className="size-3 mr-1" /> : null}
                    <span>
                      {settings.footer.showWhatsapp ? t("statusActive") : t("statusHidden")}
                    </span>
                  </Button>
                </div>

                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {t("hintWhatsappOfficial")}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  <div className="space-y-1.5">
                    <Label htmlFor="wa-number" className="text-xs font-medium">
                      {t("labelWhatsappNumber")}
                    </Label>
                    <Input
                      id="wa-number"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.whatsappNumber ?? ""}
                      onChange={(e) => {
                        const num = e.target.value.replace(/\D/g, "");
                        handleFooterChange("whatsappNumber", num);
                        handleFooterChange("whatsappUrl", `https://wa.me/${num}`);
                      }}
                      placeholder={t("placeholderWhatsappNumber")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="wa-url" className="text-xs font-medium">
                      {t("labelWhatsappUrl")}
                    </Label>
                    <Input
                      id="wa-url"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.whatsappUrl ?? ""}
                      onChange={(e) => handleFooterChange("whatsappUrl", e.target.value)}
                      placeholder={t("placeholderWhatsappUrl")}
                    />
                  </div>
                </div>
              </div>

              {/* 2. Instagram Profile */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Camera className="size-4 text-pink-500" />
                    <span className="text-xs font-semibold text-foreground">
                      {t("channelToggleInstagram")}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant={settings.footer.showInstagram ? "default" : "outline"}
                    size="sm"
                    className="h-7 text-xs px-3"
                    onClick={() =>
                      handleFooterChange("showInstagram", !settings.footer.showInstagram)
                    }
                  >
                    {settings.footer.showInstagram ? <Check className="size-3 mr-1" /> : null}
                    <span>
                      {settings.footer.showInstagram ? t("statusActive") : t("statusHidden")}
                    </span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="ig-handle" className="text-xs font-medium">
                      {t("labelInstagramHandle")}
                    </Label>
                    <Input
                      id="ig-handle"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.instagramHandle ?? ""}
                      onChange={(e) => handleFooterChange("instagramHandle", e.target.value)}
                      placeholder={t("placeholderInstagramHandle")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="ig-url" className="text-xs font-medium">
                      {t("labelInstagramUrl")}
                    </Label>
                    <Input
                      id="ig-url"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.instagramUrl ?? ""}
                      onChange={(e) => handleFooterChange("instagramUrl", e.target.value)}
                      placeholder={t("placeholderInstagramUrl")}
                    />
                  </div>
                </div>
              </div>

              {/* 3. TikTok Profile */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Music2 className="size-4 text-primary" />
                    <span className="text-xs font-semibold text-foreground">
                      {t("channelToggleTiktok")}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant={settings.footer.showTiktok ? "default" : "outline"}
                    size="sm"
                    className="h-7 text-xs px-3"
                    onClick={() => handleFooterChange("showTiktok", !settings.footer.showTiktok)}
                  >
                    {settings.footer.showTiktok ? <Check className="size-3 mr-1" /> : null}
                    <span>
                      {settings.footer.showTiktok ? t("statusActive") : t("statusHidden")}
                    </span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="tiktok-handle" className="text-xs font-medium">
                      {t("labelTiktokHandle")}
                    </Label>
                    <Input
                      id="tiktok-handle"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.tiktokHandle ?? ""}
                      onChange={(e) => handleFooterChange("tiktokHandle", e.target.value)}
                      placeholder={t("placeholderTiktokHandle")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="tiktok-url" className="text-xs font-medium">
                      {t("labelTiktokUrl")}
                    </Label>
                    <Input
                      id="tiktok-url"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.tiktokUrl ?? ""}
                      onChange={(e) => handleFooterChange("tiktokUrl", e.target.value)}
                      placeholder={t("placeholderTiktokUrl")}
                    />
                  </div>
                </div>
              </div>

              {/* 4. YouTube Channel */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Video className="size-4 text-red-500" />
                    <span className="text-xs font-semibold text-foreground">
                      {t("channelToggleYoutube")}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant={settings.footer.showYoutube ? "default" : "outline"}
                    size="sm"
                    className="h-7 text-xs px-3"
                    onClick={() => handleFooterChange("showYoutube", !settings.footer.showYoutube)}
                  >
                    {settings.footer.showYoutube ? <Check className="size-3 mr-1" /> : null}
                    <span>
                      {settings.footer.showYoutube ? t("statusActive") : t("statusHidden")}
                    </span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-handle" className="text-xs font-medium">
                      {t("labelYoutubeHandle")}
                    </Label>
                    <Input
                      id="yt-handle"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.youtubeHandle ?? ""}
                      onChange={(e) => handleFooterChange("youtubeHandle", e.target.value)}
                      placeholder={t("placeholderYoutubeHandle")}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="yt-url" className="text-xs font-medium">
                      {t("labelYoutubeUrl")}
                    </Label>
                    <Input
                      id="yt-url"
                      className="h-8 text-xs font-mono"
                      value={settings.footer.youtubeUrl ?? ""}
                      onChange={(e) => handleFooterChange("youtubeUrl", e.target.value)}
                      placeholder={t("placeholderYoutubeUrl")}
                    />
                  </div>
                </div>
              </div>

              {/* 5. Email & 6. Basecamp */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Official Email */}
                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="size-4 text-primary" />
                      <span className="text-xs font-semibold text-foreground">
                        {t("channelToggleEmail")}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant={settings.footer.showEmail ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs px-3"
                      onClick={() => handleFooterChange("showEmail", !settings.footer.showEmail)}
                    >
                      {settings.footer.showEmail ? <Check className="size-3 mr-1" /> : null}
                      <span>
                        {settings.footer.showEmail ? t("statusActive") : t("statusHidden")}
                      </span>
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="studio-email" className="text-xs font-medium">
                      {t("labelEmail")}
                    </Label>
                    <Input
                      id="studio-email"
                      type="email"
                      className="h-8 text-xs font-sans"
                      value={settings.footer.email ?? ""}
                      onChange={(e) => handleFooterChange("email", e.target.value)}
                      placeholder={t("placeholderEmail")}
                    />
                  </div>
                </div>

                {/* Studio Basecamp */}
                <div className="p-4 rounded-xl border border-border bg-card space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4 text-amber-500" />
                      <span className="text-xs font-semibold text-foreground">
                        {t("channelToggleBasecamp")}
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant={settings.footer.showBasecamp ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs px-3"
                      onClick={() =>
                        handleFooterChange("showBasecamp", !settings.footer.showBasecamp)
                      }
                    >
                      {settings.footer.showBasecamp ? <Check className="size-3 mr-1" /> : null}
                      <span>
                        {settings.footer.showBasecamp ? t("statusActive") : t("statusHidden")}
                      </span>
                    </Button>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="basecamp-addr" className="text-xs font-medium">
                      {t("labelBasecamp")}
                    </Label>
                    <Input
                      id="basecamp-addr"
                      className="h-8 text-xs font-sans"
                      value={settings.footer.basecampAddress ?? ""}
                      onChange={(e) => handleFooterChange("basecampAddress", e.target.value)}
                      placeholder={t("placeholderBasecamp")}
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================== */}
        {/* TAB 3: FOOTER & LEGAL POLICIES */}
        {/* ============================================================== */}
        <TabsContent value="footer" className="space-y-6">
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <FileText className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">{t("sectionFooterTitle")}</CardTitle>
                  <CardDescription className="text-xs">{t("sectionFooterDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-4">
              {/* Studio Owner & Copyright */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="owner-name" className="text-xs font-medium">
                    {t("labelOwnerName")}
                  </Label>
                  <Input
                    id="owner-name"
                    className="h-8 text-xs font-sans"
                    value={settings.footer.ownerName ?? ""}
                    onChange={(e) => handleFooterChange("ownerName", e.target.value)}
                    placeholder={t("placeholderOwnerName")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="copyright-text" className="text-xs font-medium">
                    {t("labelCopyright")}
                  </Label>
                  <Input
                    id="copyright-text"
                    className="h-8 text-xs font-sans"
                    value={settings.footer.copyrightText ?? ""}
                    onChange={(e) => handleFooterChange("copyrightText", e.target.value)}
                    placeholder={t("placeholderCopyright")}
                  />
                  <p className="text-[11px] text-muted-foreground">
                    {t("hintCopyrightPreview", {
                      preview: formatFooterCopyright({
                        year: new Date().getFullYear(),
                        brandName: settings.branding.brandName,
                        copyrightText: settings.footer.copyrightText,
                        fallbackNotice: t("placeholderCopyright"),
                      }),
                    })}
                  </p>
                </div>
              </div>

              {/* Editorial Description */}
              <div className="space-y-1.5">
                <Label htmlFor="footer-desc" className="text-xs font-medium">
                  {t("labelFooterDesc")}
                </Label>
                <Input
                  id="footer-desc"
                  className="h-8 text-xs font-sans"
                  value={settings.footer.description ?? ""}
                  onChange={(e) => handleFooterChange("description", e.target.value)}
                  placeholder={t("placeholderFooterDesc")}
                />
              </div>
            </CardContent>
          </Card>

          {/* Website Terms of Service Card */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">
                    {t("cardWebsiteTermsTitle")}
                  </CardTitle>
                  <CardDescription className="text-xs">{t("cardWebsiteTermsDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              <Label htmlFor="website-terms" className="text-xs font-medium">
                {t("labelTermsOfService")}
              </Label>
              <Textarea
                id="website-terms"
                className="min-h-[140px] text-xs font-sans leading-relaxed resize-y"
                value={settings.footer.termsOfService ?? ""}
                onChange={(e) => handleFooterChange("termsOfService", e.target.value)}
                placeholder={t("placeholderTermsOfService")}
              />
              <p className="text-[11px] text-muted-foreground">{t("hintTermsOfService")}</p>
            </CardContent>
          </Card>

          {/* Full-Width Live Footer Preview matching SiteFooter */}
          <Card className="bg-card shadow-xs border-border">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Laptop className="size-4 text-muted-foreground" />
                <div>
                  <CardTitle className="text-sm font-semibold">{t("previewFooterTitle")}</CardTitle>
                  <CardDescription className="text-xs">{t("previewFooterDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="rounded-xl border border-border bg-background overflow-hidden shadow-xs">
                <StorefrontFooterPreview footer={settings.footer} branding={settings.branding} />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* ============================================================== */}
        {/* TAB 4: ORDERS & PAYMENT METHODS */}
        {/* ============================================================== */}
        <TabsContent value="orders" className="space-y-6">
          {/* Card 1: Down Payment & Live Simulation */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Percent className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">{t("sectionOrdersTitle")}</CardTitle>
                  <CardDescription className="text-xs">{t("sectionOrdersDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-6">
              {/* DP Setting */}
              <div className="space-y-3 p-4 rounded-lg border border-border bg-muted/20">
                <div className="flex items-center justify-between">
                  <Label
                    htmlFor="dp-percent"
                    className="text-xs font-semibold flex items-center gap-1.5"
                  >
                    <span>{t("labelDownPayment")}</span>
                  </Label>
                  <Badge className="font-mono text-xs px-2.5 py-0.5">
                    {settings.orders.downPaymentPercent}
                    {t("percentSymbol")}
                  </Badge>
                </div>

                <p className="text-xs text-muted-foreground">{t("hintDownPayment")}</p>

                <div className="flex items-center gap-3 pt-1">
                  <Input
                    id="dp-percent"
                    type="number"
                    min={10}
                    max={100}
                    className="h-8 text-xs font-mono w-24"
                    value={settings.orders.downPaymentPercent}
                    onChange={(e) => {
                      const val = Number.parseInt(e.target.value, 10);
                      if (!Number.isNaN(val)) {
                        handleOrdersChange("downPaymentPercent", Math.min(100, Math.max(10, val)));
                      }
                    }}
                  />
                  <div className="flex items-center gap-2 flex-wrap">
                    {[20, 30, 50, 100].map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        variant={
                          settings.orders.downPaymentPercent === preset ? "default" : "outline"
                        }
                        size="sm"
                        className="h-8 text-xs px-3 rounded-full"
                        onClick={() => handleOrdersChange("downPaymentPercent", preset)}
                      >
                        {preset}
                        {t("percentSymbol")}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Dynamic Simulation Table across FULL width */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="size-4 text-emerald-500" />
                  <div>
                    <h3 className="text-xs font-semibold">{t("simulationTitle")}</h3>
                    <p className="text-[11px] text-muted-foreground">{t("simulationDesc")}</p>
                  </div>
                </div>

                <div className="md:hidden space-y-2">
                  {AUTHENTIC_PACKAGES.map((pkg) => {
                    const dp = Math.round((pkg.price * currentDp) / 100);
                    const rem = pkg.price - dp;
                    return (
                      <div
                        key={pkg.name}
                        className="rounded-lg border border-border bg-background/60 p-3 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium font-serif">{pkg.name}</span>
                          <span className="text-xs font-mono text-muted-foreground">
                            {formatPrice(pkg.price)}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2 text-xs">
                          <div>
                            <p className="text-[10px] text-muted-foreground">
                              {t("colDeposit", { percent: currentDp })}
                            </p>
                            <p className="font-mono font-bold text-primary">{formatPrice(dp)}</p>
                          </div>
                          <div className="text-right">
                            <p className="text-[10px] text-muted-foreground">{t("colRemaining")}</p>
                            <p className="font-mono text-muted-foreground">{formatPrice(rem)}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block rounded-lg border border-border overflow-hidden">
                  <Table>
                    <TableHeader className="bg-muted/40">
                      <TableRow>
                        <TableHead className="text-xs">{t("colPackage")}</TableHead>
                        <TableHead className="text-xs text-right">{t("colBasePrice")}</TableHead>
                        <TableHead className="text-xs text-right font-semibold text-primary">
                          {t("colDeposit", { percent: currentDp })}
                        </TableHead>
                        <TableHead className="text-xs text-right">{t("colRemaining")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {AUTHENTIC_PACKAGES.map((pkg) => {
                        const dp = Math.round((pkg.price * currentDp) / 100);
                        const rem = pkg.price - dp;
                        return (
                          <TableRow key={pkg.name}>
                            <TableCell className="text-xs font-medium font-serif">
                              {pkg.name}
                            </TableCell>
                            <TableCell className="text-xs font-mono text-right text-muted-foreground">
                              {formatPrice(pkg.price)}
                            </TableCell>
                            <TableCell className="text-xs font-mono text-right font-bold text-primary">
                              {formatPrice(dp)}
                            </TableCell>
                            <TableCell className="text-xs font-mono text-right text-muted-foreground">
                              {formatPrice(rem)}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>

                <div className="rounded-md bg-muted/40 p-3 text-xs text-muted-foreground flex items-start gap-2">
                  <Sparkles className="size-3.5 text-primary shrink-0 mt-0.5" />
                  <span>
                    {t("simExampleNote", {
                      dpSim: formatPrice(sampleDp),
                      remSim: formatPrice(sampleRem),
                    })}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 2: Tracking Prefix & Operating Hours */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <Receipt className="size-4 text-primary" />
                <CardTitle className="text-sm font-semibold">{t("cardRulesTitle")}</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Prefix & Payment Due */}
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <Label htmlFor="tracking-prefix" className="text-xs font-medium">
                        {t("labelPrefix")}
                      </Label>
                      <Badge variant="outline" className="text-[10px] font-mono py-0">
                        {`${t("previewPrefixLabel")} ${normalizeCodeSegment(settings.orders.trackingCodePrefix) || "GS"}-${t("previewSampleNumber")}`}
                      </Badge>
                    </div>
                    <Input
                      id="tracking-prefix"
                      className="h-8 text-xs font-mono"
                      value={settings.orders.trackingCodePrefix ?? ""}
                      onChange={(e) =>
                        handleOrdersChange("trackingCodePrefix", e.target.value.toUpperCase())
                      }
                      placeholder={t("placeholderPrefix")}
                    />
                    <p className="text-[11px] text-muted-foreground">{t("hintPrefix")}</p>
                  </div>

                  <div className="space-y-1.5">
                    <Label
                      htmlFor="payment-due"
                      className="text-xs font-medium flex items-center gap-1.5"
                    >
                      <Clock className="size-3 text-muted-foreground" />
                      <span>{t("labelPaymentDue")}</span>
                    </Label>
                    <Input
                      id="payment-due"
                      type="number"
                      min={1}
                      max={168}
                      className="h-8 text-xs font-mono w-32"
                      value={settings.orders.paymentDueHours ?? 24}
                      onChange={(e) => {
                        const val = Number.parseInt(e.target.value, 10);
                        if (!Number.isNaN(val)) {
                          handleOrdersChange("paymentDueHours", Math.max(1, val));
                        }
                      }}
                    />
                    <p className="text-[11px] text-muted-foreground">{t("hintPaymentDue")}</p>
                  </div>
                </div>

                {/* Operating Hours */}
                <div className="space-y-3 p-4 rounded-lg border border-border bg-muted/20">
                  <Label className="text-xs font-medium flex items-center gap-1.5">
                    <Calendar className="size-3 text-primary" />
                    <span>{t("labelOperatingHours")}</span>
                  </Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label htmlFor="start-hour" className="text-[11px] text-muted-foreground">
                        {t("labelStartHour")}
                      </Label>
                      <Input
                        id="start-hour"
                        className="h-8 text-xs font-mono"
                        value={settings.orders.operatingHoursStart ?? ""}
                        onChange={(e) => handleOrdersChange("operatingHoursStart", e.target.value)}
                        placeholder={t("placeholderTimeStart")}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="end-hour" className="text-[11px] text-muted-foreground">
                        {t("labelEndHour")}
                      </Label>
                      <Input
                        id="end-hour"
                        className="h-8 text-xs font-mono"
                        value={settings.orders.operatingHoursEnd ?? ""}
                        onChange={(e) => handleOrdersChange("operatingHoursEnd", e.target.value)}
                        placeholder={t("placeholderTimeEnd")}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 3: Bank Transfer Instructions & QRIS Mode */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <QrCode className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">{t("cardPaymentTitle")}</CardTitle>
                  <CardDescription className="text-xs">{t("cardPaymentDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
                {/* Left: Custom Bank Transfer Text */}
                <div className="space-y-2">
                  <Label htmlFor="bank-instructions" className="text-xs font-medium">
                    {t("labelBankInstructions")}
                  </Label>
                  <Textarea
                    id="bank-instructions"
                    className="min-h-[140px] text-xs font-mono resize-y"
                    value={settings.orders.bankTransferInstructions ?? ""}
                    onChange={(e) => handleOrdersChange("bankTransferInstructions", e.target.value)}
                    placeholder={t("placeholderBankInstructions")}
                  />
                  <p className="text-[11px] text-muted-foreground">{t("hintBankInstructions")}</p>
                </div>

                {/* Right: QRIS Upload and Toggle */}
                <div className="space-y-4">
                  <ImageUploaderField
                    label={t("labelQrisUpload")}
                    value={settings.orders.qrisImageUrl ?? ""}
                    onChange={(url) => handleOrdersChange("qrisImageUrl", url)}
                    folder="general"
                    aspectRatio="square"
                  />

                  <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/20">
                    <div>
                      <Label className="text-xs font-medium">{t("labelShowQris")}</Label>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        {t("hintShowQris")}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant={settings.orders.showQris ? "default" : "outline"}
                      size="sm"
                      className="h-7 text-xs px-3"
                      onClick={() => handleOrdersChange("showQris", !settings.orders.showQris)}
                    >
                      {settings.orders.showQris ? <Check className="size-3 mr-1" /> : null}
                      <span>
                        {settings.orders.showQris ? t("statusActive") : t("statusHidden")}
                      </span>
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Card 4: Booking & Cancellation Policy */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-4 text-primary" />
                <div>
                  <CardTitle className="text-sm font-semibold">{t("cardTermsTitle")}</CardTitle>
                  <CardDescription className="text-xs">{t("cardTermsDesc")}</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              <Label htmlFor="terms-conditions" className="text-xs font-medium">
                {t("labelTermsAndConditions")}
              </Label>
              <Textarea
                id="terms-conditions"
                className="min-h-[140px] text-xs font-sans leading-relaxed resize-y"
                value={settings.orders.termsAndConditions ?? ""}
                onChange={(e) => handleOrdersChange("termsAndConditions", e.target.value)}
                placeholder={t("placeholderTermsAndConditions")}
              />
              <p className="text-[11px] text-muted-foreground">{t("hintTermsAndConditions")}</p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Sticky Save Bar when there are unsaved changes */}
      {isDirty ? (
        <div className="fixed inset-x-3 bottom-24 z-30 md:inset-x-auto md:right-8 md:bottom-5 print:hidden">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-3.5 py-2.5 shadow-xl backdrop-blur-md">
            <span className="text-xs font-medium text-foreground truncate">
              {t("unsavedChanges")}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 sm:h-8 text-xs"
                onClick={handleDiscard}
                disabled={isSaving}
              >
                {t("btnDiscard")}
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-9 sm:h-8 gap-1.5 text-xs shadow-xs"
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <Loader2 className="size-3.5 animate-spin" />
                ) : (
                  <Save className="size-3.5" />
                )}
                <span>{isSaving ? t("btnSaving") : t("btnSave")}</span>
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Confirmation Reset Dialog */}
      <Dialog open={isResetDialogOpen} onOpenChange={setIsResetDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">{t("dialogResetTitle")}</DialogTitle>
            <DialogDescription className="text-xs font-sans">
              {t("dialogResetDesc")}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setIsResetDialogOpen(false)}
            >
              {t("btnCancelReset")}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="h-8 text-xs"
              onClick={handleConfirmReset}
            >
              {t("btnConfirmReset")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

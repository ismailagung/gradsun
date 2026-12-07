"use client";

import { Info, Mail, MessageCircle, RotateCcw, Save, Search, ShieldCheck } from "lucide-react";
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
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";
import type { TrackOrderCms } from "../schemas/content-settings.schema";
import { LivePreviewFrame } from "./live-preview-frame";

interface CmsTrackEditorProps {
  initialContent: TrackOrderCms;
  generalSettings?: GeneralSettings;
}

export function CmsTrackEditor({ initialContent, generalSettings }: CmsTrackEditorProps) {
  const tCms = useTranslations("adminCms");
  const tTrack = useTranslations("trackOrderPage");

  const [content, setContent] = useState<TrackOrderCms>(initialContent);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const isMobile = device === "mobile";

  const handleChange = (field: keyof TrackOrderCms, value: string) => {
    setContent((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSave = () => {
    toast.success(tCms("savedSuccess"));
  };

  const handleReset = () => {
    setContent(initialContent);
  };

  return (
    <div className="space-y-6">
      {/* CMS Header & Actions Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tCms("trackOrderTitle")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tCms("trackOrderDesc")}</p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" onClick={handleReset}>
            <RotateCcw className="size-3.5" />
            <span>{tCms("btnReset")}</span>
          </Button>

          <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={handleSave}>
            <Save className="size-3.5" />
            <span>{tCms("btnSave")}</span>
          </Button>
        </div>
      </div>

      {/* Main Split Grid: Editor (Left) & Live Preview (Right) */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-6 space-y-4">
          {/* Operational Separation Notice Card */}
          <Card className="border-primary/30 bg-primary/5 shadow-xs">
            <CardContent className="p-3.5 flex items-start gap-3">
              <Info className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-semibold text-foreground">{tCms("dataNoticeOperational")}</p>
                <p className="text-muted-foreground leading-relaxed">
                  {tCms("trackOrderDataNotice")}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-card shadow-xs">
            <CardHeader>
              <CardTitle className="text-base font-semibold">{tCms("trackOrderTitle")}</CardTitle>
              <CardDescription className="text-xs">{tCms("trackOrderDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelTrackTag")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.tag}
                  onChange={(e) => handleChange("tag", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelTrackHeading")}
                </Label>
                <Input
                  className="h-8 text-xs font-serif font-medium text-base"
                  value={content.title}
                  onChange={(e) => handleChange("title", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelTrackSubtitle")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.subtitle}
                  onChange={(e) => handleChange("subtitle", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSearchPlaceholder")}
                </Label>
                <Input
                  className="h-8 text-xs font-mono"
                  value={content.searchPlaceholder}
                  onChange={(e) => handleChange("searchPlaceholder", e.target.value)}
                />
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-foreground">
                  {tCms("labelSupportNote")}
                </Label>
                <Input
                  className="h-8 text-xs"
                  value={content.supportNote}
                  onChange={(e) => handleChange("supportNote", e.target.value)}
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Live Preview matching /track-order */}
        <div className="lg:col-span-6 sticky top-20">
          <LivePreviewFrame
            url="gradsun.studio/track-order"
            device={device}
            onDeviceChange={setDevice}
            activeNav="track"
            branding={generalSettings?.branding}
            footer={generalSettings?.footer}
          >
            <div className="p-4 sm:p-6 space-y-6">
              {/* Centered Page Header matching /track-order */}
              <div className="flex flex-col items-center text-center gap-2.5">
                <Badge
                  variant="secondary"
                  className="gap-2 px-3.5 py-1 text-xs font-normal border border-border"
                >
                  <span>{content.tag}</span>
                </Badge>

                <h1 className="font-serif text-2xl sm:text-3xl text-foreground tracking-tight">
                  {content.title}
                </h1>

                <p className="text-xs sm:text-sm text-muted-foreground max-w-md leading-relaxed">
                  {content.subtitle}
                </p>
              </div>

              {/* 2-Field Search Input Card matching OrderTrackerView */}
              <Card className="border-border bg-card p-4 sm:p-5 rounded-3xl shadow-xs">
                <CardContent className="p-0 flex flex-col gap-4">
                  <div className="flex flex-col gap-1">
                    <h2 className="text-xs font-semibold text-foreground uppercase tracking-wider font-serif">
                      {tTrack("searchBoxTitle")}
                    </h2>
                    <p className="text-[11px] text-muted-foreground">{tTrack("searchBoxHint")}</p>
                  </div>

                  <div
                    className={`grid gap-3 ${
                      isMobile ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2"
                    }`}
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-serif font-medium text-foreground">
                        {tTrack("bookingCodeLabel")}
                      </span>
                      <div className="relative">
                        <Search className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          className="pl-8 h-9 font-mono text-xs"
                          readOnly
                          placeholder={content.searchPlaceholder}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-xs font-serif font-medium text-foreground">
                        {tTrack("emailInputLabel")}
                      </span>
                      <div className="relative">
                        <Mail className="size-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                        <Input
                          className="pl-8 h-9 font-mono text-xs"
                          readOnly
                          placeholder={tTrack("emailInputPlaceholder")}
                        />
                      </div>
                    </div>
                  </div>

                  <div
                    className={`flex items-center justify-between gap-2 pt-1 ${
                      isMobile ? "flex-col items-stretch" : "flex-col sm:flex-row"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <ShieldCheck className="size-3.5 text-primary shrink-0" />
                      <span>{tTrack("securityNotice")}</span>
                    </div>
                    <Button size="sm" className="h-8 px-4 rounded-lg text-xs shrink-0">
                      <span>{tTrack("searchCta")}</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Support Notice */}
              <div className="p-3 rounded-2xl border border-border bg-muted/20 flex items-center justify-between gap-2">
                <p className="text-[11px] text-muted-foreground">{content.supportNote}</p>
                <Button variant="outline" size="sm" className="h-8 text-xs gap-1 shrink-0">
                  <MessageCircle className="size-3.5 text-emerald-500" />
                  <span>{tCms("btnWhatsApp")}</span>
                </Button>
              </div>
            </div>
          </LivePreviewFrame>
        </div>
      </div>
    </div>
  );
}

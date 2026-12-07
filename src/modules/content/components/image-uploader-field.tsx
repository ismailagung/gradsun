"use client";

import { Check, Image as ImageIcon, Loader2, RefreshCw, Upload } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { Label } from "@/common/components/ui/label";
import { uploadCmsAssetAction } from "../actions/upload-cms-asset.action";
import {
  isGoogleDriveFolderUrl,
  isGoogleDriveImageUrl,
  isValidImagePreviewSrc,
  normalizeCmsImageUrl,
} from "../services/image-url.service";
import { ImageLightboxTrigger } from "./image-lightbox-trigger";

interface ImageUploaderFieldProps {
  label: string;
  value: string;
  onChange: (url: string) => void;
  folder?: "hero" | "gallery" | "packages" | "manifesto" | "general";
  description?: string;
  aspectRatio?: "square" | "arch" | "landscape";
}

const MAX_CLIENT_DIMENSION = 1920;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read image"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("FileReader error"));
    reader.readAsDataURL(file);
  });
}

/** Resizes and compresses large images to WebP/JPEG client-side before invoking Server Actions. */
async function compressImageFile(
  file: File,
): Promise<{ base64Data: string; contentType: string; fileName: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new window.Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Image decode failed"));
      element.src = objectUrl;
    });

    const scale = Math.min(1, MAX_CLIENT_DIMENSION / Math.max(img.width, img.height));
    const targetWidth = Math.max(1, Math.round(img.width * scale));
    const targetHeight = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      const raw = await readFileAsDataUrl(file);
      return { base64Data: raw, contentType: file.type, fileName: file.name };
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    let dataUrl = canvas.toDataURL("image/webp", 0.85);
    let outType = "image/webp";
    let outName = file.name.replace(/\.[^.]+$/, ".webp");

    if (!dataUrl.startsWith("data:image/webp")) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.85);
      outType = "image/jpeg";
      outName = file.name.replace(/\.[^.]+$/, ".jpg");
    }

    return { base64Data: dataUrl, contentType: outType, fileName: outName };
  } catch {
    const raw = await readFileAsDataUrl(file);
    return { base64Data: raw, contentType: file.type, fileName: file.name };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ImageUploaderField({
  label,
  value,
  onChange,
  folder = "hero",
  description,
  aspectRatio = "square",
}: ImageUploaderFieldProps) {
  const tCms = useTranslations("adminCms");
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  const [uploadError, setUploadError] = React.useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = React.useState(false);
  const [showDirectUrl, setShowDirectUrl] = React.useState(false);
  const [failedSrc, setFailedSrc] = React.useState<string | null>(null);

  const previewError = Boolean(value) && failedSrc === value;

  const handleDirectUrlPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text");
    if (!pasted) return;
    const normalized = normalizeCmsImageUrl(pasted);
    if (normalized !== pasted.trim() || pasted !== pasted.trim()) {
      e.preventDefault();
      setFailedSrc(null);
      onChange(normalized);
    }
  };

  const handleDirectUrlBlur = () => {
    const normalized = normalizeCmsImageUrl(value ?? "");
    if (normalized !== (value ?? "")) {
      setFailedSrc(null);
      onChange(normalized);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      const msg = tCms("msgInvalidFileType");
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      const msg = tCms("msgFileTooLarge");
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    setUploadError(null);
    setIsUploading(true);

    try {
      const compressed = await compressImageFile(file);
      const res = await uploadCmsAssetAction({
        folder,
        fileName: compressed.fileName,
        contentType: compressed.contentType,
        base64Data: compressed.base64Data,
      });

      if (res?.data?.publicUrl) {
        onChange(res.data.publicUrl);
        setUploadSuccess(true);
        toast.success(tCms("msgUploadSuccess"));
        setTimeout(() => setUploadSuccess(false), 3000);
      } else {
        const msg = res?.serverError || tCms("msgUploadError");
        setUploadError(msg);
        toast.error(msg);
      }
    } catch {
      const msg = tCms("msgUploadError");
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const isGoogleDriveUrl = isGoogleDriveImageUrl(value);
  const isFolderUrl = isGoogleDriveFolderUrl(value);
  const isSupabaseStorage =
    !isGoogleDriveUrl && (value.includes("supabase.co") || value.includes("storage"));
  const canRenderPreview = !previewError && !isFolderUrl && isValidImagePreviewSrc(value);
  const previewSrc = normalizeCmsImageUrl(value);

  return (
    <div className="space-y-2 rounded-lg border border-border p-3 bg-muted/20">
      <div className="flex items-center justify-between gap-2">
        <Label className="text-xs font-medium text-foreground">{label}</Label>
        {isGoogleDriveUrl ? (
          <Badge
            variant="outline"
            className="text-[10px] py-0 px-1.5 text-emerald-600 border-emerald-500/30"
          >
            {tCms("hintGoogleDriveUrl")}
          </Badge>
        ) : isSupabaseStorage ? (
          <Badge
            variant="outline"
            className="text-[10px] py-0 px-1.5 text-primary border-primary/30"
          >
            {tCms("hintStorageUpload")}
          </Badge>
        ) : null}
      </div>

      {description ? <p className="text-[11px] text-muted-foreground">{description}</p> : null}

      <div className="flex items-center gap-3">
        {/* Thumbnail Preview */}
        {canRenderPreview ? (
          <ImageLightboxTrigger
            src={previewSrc}
            alt={label}
            title={label}
            subtitle={description}
            compact
            className={`shrink-0 overflow-hidden border border-border bg-muted flex items-center justify-center ${
              aspectRatio === "arch"
                ? "w-16 h-22 rounded-t-2xl rounded-b-sm shadow-2xs"
                : aspectRatio === "landscape"
                  ? "w-24 h-16 rounded-md shadow-2xs"
                  : "size-16 rounded-md shadow-2xs"
            }`}
          >
            <Image
              src={previewSrc}
              alt={label}
              fill
              unoptimized
              referrerPolicy="no-referrer"
              className="object-cover"
              onError={() => setFailedSrc(value)}
            />
          </ImageLightboxTrigger>
        ) : (
          <div
            className={`relative shrink-0 overflow-hidden border border-border bg-muted flex items-center justify-center ${
              aspectRatio === "arch"
                ? "w-16 h-22 rounded-t-2xl rounded-b-sm shadow-2xs"
                : aspectRatio === "landscape"
                  ? "w-24 h-16 rounded-md shadow-2xs"
                  : "size-16 rounded-md shadow-2xs"
            }`}
          >
            <ImageIcon className="size-6 text-muted-foreground" />
          </div>
        )}

        {/* Controls */}
        <div className="flex-1 space-y-1.5 min-w-0">
          <Input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif"
            className="hidden"
            onChange={handleFileSelect}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8 text-xs gap-1.5"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {isUploading ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  <span>{tCms("btnUploading")}</span>
                </>
              ) : value ? (
                <>
                  <RefreshCw className="size-3.5" />
                  <span>{tCms("btnChangeImage")}</span>
                </>
              ) : (
                <>
                  <Upload className="size-3.5" />
                  <span>{tCms("btnUploadImage")}</span>
                </>
              )}
            </Button>

            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setShowDirectUrl(!showDirectUrl)}
            >
              <span>{tCms("labelOrPasteUrl")}</span>
            </Button>
          </div>

          {uploadSuccess ? (
            <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium">
              <Check className="size-3" />
              <span>{tCms("msgUploadSuccess")}</span>
            </div>
          ) : null}

          {uploadError ? (
            <p className="text-[11px] text-destructive font-medium">{uploadError}</p>
          ) : null}
        </div>
      </div>

      {showDirectUrl ? (
        <div className="pt-2 border-t border-border/50 space-y-1.5">
          <Input
            className="h-8 text-xs font-mono"
            placeholder={tCms("placeholderDirectImageUrl")}
            value={value ?? ""}
            onChange={(e) => onChange(e.target.value)}
            onPaste={handleDirectUrlPaste}
            onBlur={handleDirectUrlBlur}
          />
          {isFolderUrl ? (
            <p className="text-[11px] text-destructive font-medium">
              {tCms("msgGoogleDriveFolderNotSupported")}
            </p>
          ) : previewError ? (
            <p className="text-[11px] text-destructive font-medium">
              {tCms("msgImagePreviewError")}
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground">{tCms("hintDirectImageUrl")}</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

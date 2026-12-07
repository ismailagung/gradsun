"use client";

import { CheckCircle2, FileImage, Loader2, Send, Upload, X } from "lucide-react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
import { Input } from "@/common/components/ui/input";
import { sendPaymentProofToTelegramAction } from "../actions/send-payment-proof.action";
import {
  ALLOWED_PAYMENT_PROOF_MIME_TYPES,
  MAX_PAYMENT_PROOF_BYTES,
} from "../schemas/send-payment-proof.schema";

interface PaymentProofUploadProps {
  bookingCode: string;
  paymentStatus?: string;
  status?: string;
  compact?: boolean;
}

export function PaymentProofUpload({
  bookingCode,
  paymentStatus,
  status,
  compact = false,
}: PaymentProofUploadProps) {
  const t = useTranslations("invoice");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isUploaded, setIsUploaded] = useState(false);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (
    !bookingCode ||
    paymentStatus === "DP_PAID" ||
    paymentStatus === "PAID_FULL" ||
    status === "CANCELLED"
  ) {
    return null;
  }

  const clearSelection = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setIsUploaded(false);

    if (!ALLOWED_PAYMENT_PROOF_MIME_TYPES.has(file.type)) {
      const msg = t("proofInvalidType");
      setErrorMessage(msg);
      toast.error(msg);
      clearSelection();
      return;
    }

    if (file.size <= 0 || file.size > MAX_PAYMENT_PROOF_BYTES) {
      const msg = t("proofTooLarge");
      setErrorMessage(msg);
      toast.error(msg);
      clearSelection();
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;

    setErrorMessage(null);
    setIsUploading(true);

    try {
      const formData = new FormData();
      formData.append("bookingCode", bookingCode);
      formData.append("file", selectedFile);

      const response = await sendPaymentProofToTelegramAction(formData);
      if (response?.data?.sent) {
        setIsUploaded(true);
        clearSelection();
        toast.success(t("proofUploadSuccess"));
      } else {
        const msg = response?.serverError || t("proofUploadError");
        setErrorMessage(msg);
        toast.error(msg);
      }
    } catch {
      const msg = t("proofUploadError");
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const fileSizeLabel = selectedFile
    ? selectedFile.size >= 1024 * 1024
      ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB`
      : `${Math.max(1, Math.round(selectedFile.size / 1024))} KB`
    : "";

  return (
    <div
      className={
        compact
          ? "rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5 text-xs print:hidden"
          : "rounded-lg border border-border/70 bg-muted/15 p-4 space-y-3 text-xs print:hidden"
      }
    >
      <div className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <span className="font-semibold text-foreground flex items-center gap-1.5">
            <FileImage className="size-3.5 text-primary" />
            <span>{t("proofSectionTitle")}</span>
          </span>
          <span className="text-[10px] font-mono text-muted-foreground">
            {t("proofMaxSizeHint")}
          </span>
        </div>
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {t("proofSectionSubtitle")}
        </p>
      </div>

      <Input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={handleFileChange}
      />

      {selectedFile && previewUrl ? (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-border/70 bg-background p-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative size-11 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
              <Image
                src={previewUrl}
                alt={t("proofPreviewAlt")}
                fill
                unoptimized
                className="object-cover"
              />
            </div>
            <div className="min-w-0">
              <p className="truncate font-medium text-foreground text-xs">{selectedFile.name}</p>
              <p className="text-[10px] font-mono text-muted-foreground">{fileSizeLabel}</p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={clearSelection}
            disabled={isUploading}
            aria-label={t("proofRemoveFile")}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground shrink-0"
          >
            <X className="size-3.5" />
          </Button>
        </div>
      ) : null}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="h-8 gap-1.5 text-xs font-medium"
        >
          <Upload className="size-3.5" />
          <span>{selectedFile ? t("proofChangeFile") : t("proofSelectFile")}</span>
        </Button>

        {selectedFile ? (
          <Button
            type="button"
            size="sm"
            disabled={isUploading}
            onClick={handleUpload}
            className="h-8 gap-1.5 text-xs font-semibold"
          >
            {isUploading ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>{t("proofUploading")}</span>
              </>
            ) : (
              <>
                <Send className="size-3.5" />
                <span>{t("proofSubmitCta")}</span>
              </>
            )}
          </Button>
        ) : null}
      </div>

      {isUploaded ? (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-2.5 text-[11px] text-emerald-700 dark:text-emerald-300">
          <CheckCircle2 className="size-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
          <span>{t("proofUploadSuccess")}</span>
        </div>
      ) : null}

      {errorMessage ? (
        <p className="text-[11px] font-medium text-destructive">{errorMessage}</p>
      ) : null}
    </div>
  );
}

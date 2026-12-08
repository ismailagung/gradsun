"use client";

import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileDown,
  Home,
  MessageCircle,
  QrCode,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { parseBankTransferDisplay } from "../services/invoice-document-meta";
import { PaymentProofUpload } from "./payment-proof-upload";
import { QrisDownloadButton } from "./qris-download-button";

export interface BookingConfirmationLabels {
  bookNowCta: string;
  orderSentTitle: string;
  orderSentSubtitle: string;
  orderSentDesc: string;
  orderRecapPackage: string;
  orderRecapSchedule: string;
  orderRecapClient: string;
  preliminaryInvoiceTitle: string;
  preliminaryInvoiceDesc: string;
  downloadInvoiceCta: string;
  finishCta: string;
  trackOrderCta?: string;
  confirmWhatsappCta?: string;
  confirmWhatsappTemplate?: string;
  dpPercent?: number;
  copyCode?: string;
  copiedCode?: string;
  packageName: string;
  packagePrice: string;
  dpPrice: string;
  scheduleText: string;
  clientName: string;
  clientContact: string;
}

interface BookingConfirmationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  labels: BookingConfirmationLabels;
  bookingCode: string;
  clientEmail?: string;
  whatsappNumber?: string;
  bankInstructions?: string;
  qrisImageUrl?: string;
  showQris?: boolean;
}

export function BookingConfirmationDialog({
  open,
  onOpenChange,
  labels,
  bookingCode,
  clientEmail,
  whatsappNumber,
  bankInstructions,
  qrisImageUrl,
  showQris,
}: BookingConfirmationDialogProps) {
  const tPage = useTranslations("packagesPage");
  const [copied, setCopied] = useState(false);
  const [accountCopied, setAccountCopied] = useState(false);

  const parsedBank = parseBankTransferDisplay(bankInstructions);

  const rawAdminPhone = whatsappNumber || "6281234567890";
  let cleanPhone = rawAdminPhone.replace(/\D/g, "");
  if (cleanPhone.startsWith("0")) {
    cleanPhone = `62${cleanPhone.slice(1)}`;
  }

  const defaultTemplate =
    "Hello Admin Gradsun, I would like to confirm my down payment for booking {code} under {name}.\n\n• Package: {package}\n• Schedule: {schedule}\n• Estimated DP (50%): {dp}\n\nI have attached my transfer receipt in this chat. Please help verify my schedule. Thank you!";

  const template = labels.confirmWhatsappTemplate || defaultTemplate;
  const whatsappMessage = template
    .replace(/\{code\}/g, bookingCode)
    .replace(/\{name\}/g, labels.clientName)
    .replace(/\{package\}/g, labels.packageName)
    .replace(/\{schedule\}/g, labels.scheduleText)
    .replace(/\{dp\}/g, labels.dpPrice)
    .replace(/\{percent\}/g, String(labels.dpPercent ?? 50));

  const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(whatsappMessage)}`;

  const handleCopyCode = async () => {
    if (!bookingCode) return;
    try {
      await navigator.clipboard.writeText(bookingCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  const handleCopyAccount = async () => {
    if (!parsedBank.copyableAccountNumber) return;
    try {
      await navigator.clipboard.writeText(parsedBank.copyableAccountNumber);
      setAccountCopied(true);
      toast.success(tPage("toastAccountCopied"));
      setTimeout(() => setAccountCopied(false), 2500);
    } catch {
      // fallback
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl p-6 rounded-2xl bg-card border border-border shadow-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="flex flex-col items-center text-center gap-2">
          <div className="size-12 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <CheckCircle2 className="size-6" />
          </div>
          <DialogTitle className="font-serif text-xl font-bold text-foreground">
            {labels.orderSentTitle}
          </DialogTitle>
          <Badge
            variant="outline"
            className="text-[10px] text-amber-600 border-amber-500/40 bg-amber-500/10"
          >
            {labels.orderSentSubtitle}
          </Badge>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed mt-1">
            {labels.orderSentDesc}
          </DialogDescription>
        </DialogHeader>

        {/* Booking Reference Code Highlight Banner */}
        <div className="p-3.5 rounded-xl border border-primary/30 bg-primary/5 flex items-center justify-between gap-3">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
              {labels.orderRecapSchedule}
            </span>
            <span className="font-mono text-base font-bold text-primary tracking-tight">
              {bookingCode}
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopyCode}
            className="h-8 gap-1.5 text-xs rounded-lg"
          >
            {copied ? (
              <Check className="size-3.5 text-emerald-500" />
            ) : (
              <Copy className="size-3.5" />
            )}
            <span>{copied ? labels.copiedCode || "Copied!" : labels.copyCode || "Copy"}</span>
          </Button>
        </div>

        {/* Order Recap Box */}
        <div className="rounded-xl border border-border bg-secondary/30 p-4 flex flex-col gap-2.5 text-xs">
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">{labels.orderRecapPackage}</span>
            <span className="font-semibold text-foreground font-serif">{labels.packageName}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">{labels.orderRecapSchedule}</span>
            <span className="font-mono font-medium text-foreground">{labels.scheduleText}</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-muted-foreground">{labels.orderRecapClient}</span>
            <span className="font-medium text-foreground">{labels.clientName}</span>
          </div>
          <div className="pt-2 border-t border-border flex justify-between items-center">
            <span className="text-muted-foreground font-medium">
              {labels.preliminaryInvoiceTitle}
            </span>
            <span className="font-mono font-bold text-primary text-sm">{labels.dpPrice}</span>
          </div>
        </div>

        {/* Bank Transfer Instructions (CMS) with Highlighted Account Number */}
        {bankInstructions && (
          <div className="p-4 rounded-xl border border-border bg-muted/30 flex flex-col gap-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-serif font-bold text-foreground flex items-center gap-1.5">
                <Sparkles className="size-3.5 text-primary" />
                <span>{labels.preliminaryInvoiceTitle}</span>
              </span>
              {parsedBank.bankName && parsedBank.accountNumber && (
                <Badge variant="outline" className="text-[10px] font-medium">
                  {parsedBank.bankName}
                </Badge>
              )}
            </div>

            {parsedBank.accountNumber ? (
              <>
                <div className="p-3 rounded-lg border border-primary/35 bg-primary/10 flex items-center justify-between gap-3">
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
                      {tPage("bankAccountNumberLabel")}
                    </span>
                    <span className="font-mono text-base font-bold text-primary tracking-wider break-all">
                      {parsedBank.accountNumber}
                    </span>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleCopyAccount}
                    className="h-8 gap-1.5 text-xs rounded-lg shrink-0 bg-background"
                  >
                    {accountCopied ? (
                      <Check className="size-3.5 text-emerald-500" />
                    ) : (
                      <Copy className="size-3.5" />
                    )}
                    <span>
                      {accountCopied ? tPage("accountNumberCopied") : tPage("copyAccountNumber")}
                    </span>
                  </Button>
                </div>

                {parsedBank.otherLines.length > 0 && (
                  <p className="font-mono text-[11px] text-muted-foreground whitespace-pre-line leading-relaxed">
                    {parsedBank.otherLines.join("\n")}
                  </p>
                )}
              </>
            ) : (
              <p className="font-mono text-[11px] text-muted-foreground whitespace-pre-line leading-relaxed">
                {bankInstructions}
              </p>
            )}
          </div>
        )}

        {/* QRIS Mode Barcode Display (if enabled) */}
        {showQris && qrisImageUrl && (
          <div className="p-4 rounded-xl border border-border bg-background flex flex-col items-center justify-center gap-2 text-center">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <QrCode className="size-4 text-primary" />
              <span>{tPage("qrisTitle")}</span>
            </div>
            <div className="relative size-44 border border-border rounded-lg overflow-hidden bg-white p-2 shadow-xs">
              <Image
                src={qrisImageUrl}
                alt={tPage("qrisAlt")}
                fill
                className="object-contain p-1"
                unoptimized
              />
            </div>
            <span className="text-[10px] text-muted-foreground font-mono">{tPage("qrisHint")}</span>
            <QrisDownloadButton
              qrisImageUrl={qrisImageUrl}
              bookingCode={bookingCode}
              label={tPage("downloadQris")}
            />
          </div>
        )}

        {/* Zero-Storage Payment Proof Relay */}
        <PaymentProofUpload bookingCode={bookingCode} compact />

        {/* Action Buttons */}
        <DialogFooter className="flex flex-col sm:flex-col sm:justify-start gap-2.5 pt-3 border-t border-border mx-0 mb-0 bg-transparent p-0 w-full">
          {/* Primary Action Row: WhatsApp Confirmation & Download Invoice */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
            <Button
              asChild
              size="default"
              className="w-full min-w-0 gap-2 text-xs font-semibold h-auto min-h-9 py-2 px-3 whitespace-normal text-center leading-tight rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
            >
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="size-3.5 shrink-0" />
                <span>{labels.confirmWhatsappCta || "Confirm via WhatsApp"}</span>
              </a>
            </Button>

            <Button
              asChild
              variant="outline"
              size="default"
              className="w-full min-w-0 gap-2 text-xs font-semibold h-auto min-h-9 py-2 px-3 whitespace-normal text-center leading-tight rounded-lg border-border hover:bg-muted"
            >
              <Link href={`/invoice/${encodeURIComponent(bookingCode)}`} target="_blank">
                <FileDown className="size-3.5 shrink-0 text-primary" />
                <span>{labels.downloadInvoiceCta || "Download Invoice (PDF)"}</span>
              </Link>
            </Button>
          </div>

          {/* Secondary Action Row: Track Order Status & Back to Home */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full">
            <Button
              asChild
              variant="ghost"
              size="default"
              className="w-full min-w-0 gap-2 text-xs font-medium h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            >
              <Link
                href={
                  clientEmail
                    ? `/track-order?ref=${encodeURIComponent(bookingCode)}&email=${encodeURIComponent(clientEmail)}`
                    : `/track-order?ref=${encodeURIComponent(bookingCode)}`
                }
              >
                <ExternalLink className="size-3.5 shrink-0" />
                <span>{labels.trackOrderCta || "Track Order Status"}</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              size="default"
              className="w-full min-w-0 gap-2 text-xs font-medium h-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/60"
            >
              <Link href="/">
                <Home className="size-3.5 shrink-0" />
                <span>{labels.finishCta}</span>
              </Link>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

"use client";

import {
  AlertCircle,
  ArrowRight,
  Calendar,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  ExternalLink,
  FileText,
  FolderOpen,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Truck,
  User,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/common/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Input } from "@/common/components/ui/input";
import { ProofingGrid, type ProofingPhoto } from "@/modules/galleries/components/proofing-grid";
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";
import {
  parseBankInstructionLines,
  parseBankTransferDisplay,
  resolveTrackOrderDocumentMode,
  type TrackOrderDocumentMode,
} from "../services/invoice-document-meta";
import type { OrderLifecycleStatus } from "../services/order-lifecycle.service";
import { PaymentProofUpload } from "./payment-proof-upload";
import { QrisDownloadButton } from "./qris-download-button";

export interface TrackedOrderAddon {
  name: string;
  quantity: number;
  unitPrice: number;
  subtotal: number;
}

export interface TrackedOrder {
  bookingCode: string;
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  instagramHandle: string;
  packageName: string;
  packagePrice: number;
  grandTotal?: number;
  dpPercent?: number;
  addons?: TrackedOrderAddon[];
  sessionDate: string;
  sessionTime: string;
  startTimeRaw?: string;
  endTimeRaw?: string;
  durationMinutes: number;
  location: string;
  studioRoom?: string;
  notes: string;
  status: OrderLifecycleStatus | "AWAITING_DP" | "SCHEDULED" | "SELECTING" | "DELIVERED";
  paymentStatus: "UNPAID" | "PENDING_VERIFICATION" | "DP_PAID" | "FULLY_PAID";
  dpAmount: number;
  balanceAmount: number;
  createdAt: string;
  currentStepIndex: number;
  gdriveUrl?: string | null;
  shippingAwb?: string;
  galleryId?: string;
  photos?: ProofingPhoto[];
  initialSelections?: string[];
}

interface OrderTrackerViewProps {
  initialCode?: string;
  initialEmail?: string;
  hasSearched?: boolean;
  serverOrder?: TrackedOrder | null;
  generalSettings?: GeneralSettings;
}

export function OrderTrackerView({
  initialCode = "",
  initialEmail = "",
  hasSearched = false,
  serverOrder,
  generalSettings,
}: OrderTrackerViewProps) {
  const t = useTranslations("trackOrderPage");
  const tInvoice = useTranslations("invoice");
  const router = useRouter();

  const [searchCode, setSearchCode] = useState<string>(initialCode);
  const [searchEmail, setSearchEmail] = useState<string>(initialEmail);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isAccountCopied, setIsAccountCopied] = useState<boolean>(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState<boolean>(false);

  const activeOrder = serverOrder ?? undefined;
  const parsedBank = parseBankTransferDisplay(generalSettings?.orders.bankTransferInstructions);

  const handleCopyAccount = async () => {
    if (!parsedBank.copyableAccountNumber) return;
    try {
      await navigator.clipboard.writeText(parsedBank.copyableAccountNumber);
      setIsAccountCopied(true);
      toast.success(t("toastAccountCopied"));
      setTimeout(() => setIsAccountCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = searchCode.trim();
    const cleanEmail = searchEmail.trim();
    if (cleanCode && cleanEmail) {
      router.push(
        `/track-order?ref=${encodeURIComponent(cleanCode)}&email=${encodeURIComponent(cleanEmail)}`,
      );
    } else if (cleanCode) {
      router.push(`/track-order?ref=${encodeURIComponent(cleanCode)}`);
    } else {
      router.push("/track-order");
    }
  };

  const handleCopyCode = async () => {
    if (!activeOrder) return;
    try {
      await navigator.clipboard.writeText(activeOrder.bookingCode);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleDownloadDocument = async (order: TrackedOrder, mode: TrackOrderDocumentMode) => {
    const {
      buildInvoicePdfBytes,
      buildTrackOrderDocumentFilename,
      loadLogoAsJpeg,
      triggerPdfDownload,
    } = await import("../services/invoice-pdf.service");

    const resolvedBrandName = generalSettings?.branding.brandName || tInvoice("brand");
    const resolvedLogoUrl = generalSettings?.branding.logoUrl || "/gradsun-no-bg.png";
    const logoJpeg = await loadLogoAsJpeg(resolvedLogoUrl);

    const dpPercent = order.dpPercent ?? generalSettings?.orders.downPaymentPercent ?? 50;
    const grandTotal = order.grandTotal ?? order.packagePrice;
    const settlementAmount = Math.max(0, grandTotal - order.dpAmount);

    const items = [
      {
        name: order.packageName,
        quantity: 1,
        unitPriceFormatted: formatCurrency(order.packagePrice),
        subtotalFormatted: formatCurrency(order.packagePrice),
      },
      ...(order.addons ?? []).map((addon) => ({
        name: addon.name,
        quantity: addon.quantity,
        unitPriceFormatted: formatCurrency(addon.unitPrice),
        subtotalFormatted: formatCurrency(addon.subtotal),
      })),
    ];

    const resolvedBankLines = parseBankInstructionLines(
      generalSettings?.orders.bankTransferInstructions,
      [tInvoice("bankName"), tInvoice("accountNumber"), tInvoice("accountHolder")],
    );

    const summaryRows =
      mode === "settlement_receipt"
        ? [
            {
              label: t("pdfHistoryDpRow", { percent: dpPercent }),
              value: formatCurrency(order.dpAmount),
              emphasis: "muted" as const,
            },
            {
              label: t("pdfHistorySettlementRow"),
              value: formatCurrency(settlementAmount),
              emphasis: "muted" as const,
            },
            {
              label: t("pdfHistoryTotalPaidRow"),
              value: `${formatCurrency(grandTotal)} (${t("paymentStatusFullyPaid")})`,
              emphasis: "strong" as const,
            },
          ]
        : mode === "balance_invoice"
          ? [
              {
                label: t("pdfDpPaidRow", { percent: dpPercent }),
                value: formatCurrency(order.dpAmount),
                emphasis: "muted" as const,
              },
              {
                label: t("pdfRemainingDueRow"),
                value: formatCurrency(order.balanceAmount),
                emphasis: "strong" as const,
              },
            ]
          : [
              {
                label: t("pdfDpDueRow", { percent: dpPercent }),
                value: formatCurrency(order.dpAmount),
                emphasis: "strong" as const,
              },
              {
                label: t("pdfRemainingAfterDpRow"),
                value: formatCurrency(order.balanceAmount),
                emphasis: "muted" as const,
              },
            ];

    const title =
      mode === "settlement_receipt"
        ? t("pdfSettlementReceiptTitle")
        : mode === "balance_invoice"
          ? t("pdfBalanceInvoiceTitle")
          : t("pdfDpInvoiceTitle");

    const paymentStatusLabel =
      mode === "settlement_receipt"
        ? t("paymentStatusFullyPaid")
        : mode === "balance_invoice"
          ? t("paymentStatusDpPaid")
          : t("paymentStatusPendingReview");

    const isSettlement = mode === "settlement_receipt";
    const pdfBytes = buildInvoicePdfBytes({
      code: order.bookingCode,
      brandName: resolvedBrandName,
      title,
      issueDateText: tInvoice("issueDateLabel", { date: order.createdAt }),
      paymentStatusLabel,
      clientName: order.clientName,
      clientPhone: order.clientPhone,
      campusName: order.location || undefined,
      instagramHandle: order.instagramHandle || undefined,
      sessionDateText: tInvoice("sessionDateLabel", { date: order.sessionDate }),
      sessionTimeText: order.startTimeRaw
        ? tInvoice("sessionTimeLabel", {
            start: order.startTimeRaw,
            end: order.endTimeRaw ?? "",
          })
        : order.sessionTime,
      studioRoomText: tInvoice("studioRoomLabel", {
        room: order.studioRoom || tInvoice("generalStudio"),
      }),
      clientLabel: tInvoice("billTo"),
      sessionDetailsLabel: tInvoice("sessionDetails"),
      itemColLabel: tInvoice("item"),
      qtyColLabel: tInvoice("qty"),
      unitPriceColLabel: tInvoice("unitPrice"),
      subtotalColLabel: tInvoice("subtotal"),
      items,
      grandTotalLabel: tInvoice("grandTotal"),
      grandTotalFormatted: formatCurrency(grandTotal),
      summaryRows,
      paymentInstructionsTitle: isSettlement ? undefined : tInvoice("paymentInstructions"),
      bankLines: isSettlement ? undefined : resolvedBankLines,
      footerNote: isSettlement ? t("pdfSettlementFooterNote") : undefined,
      logoJpeg,
    });

    triggerPdfDownload(pdfBytes, buildTrackOrderDocumentFilename(order.bookingCode, mode));
  };

  const renderStatusBadge = (order: TrackedOrder) => {
    switch (order.status) {
      case "PENDING_APPROVAL":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <Clock className="size-3.5 animate-pulse" />
            <span>{t("statusPendingApproval")}</span>
          </Badge>
        );
      case "AWAITING_DP":
      case "CONFIRMED":
      case "SCHEDULED":
        return (
          <Badge
            variant="outline"
            className="border-primary/40 bg-primary/10 text-primary gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <Calendar className="size-3.5" />
            <span>{t("statusScheduled")}</span>
          </Badge>
        );
      case "IN_SESSION":
        return (
          <Badge
            variant="outline"
            className="border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <Camera className="size-3.5 animate-pulse" />
            <span>{t("statusInSession")}</span>
          </Badge>
        );
      case "SHOOTING_COMPLETED":
        return (
          <Badge
            variant="outline"
            className="border-blue-500/40 bg-blue-500/10 text-blue-700 dark:text-blue-400 gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <Check className="size-3.5" />
            <span>{t("statusShootingCompleted")}</span>
          </Badge>
        );
      case "IN_EDITING":
      case "SELECTING":
        return (
          <Badge
            variant="outline"
            className="border-purple-500/40 bg-purple-500/10 text-purple-700 dark:text-purple-400 gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <Sparkles className="size-3.5 animate-spin" />
            <span>{t("statusInEditing")}</span>
          </Badge>
        );
      case "COMPLETED":
      case "DELIVERED":
        return (
          <Badge
            variant="outline"
            className="border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <CheckCircle2 className="size-3.5" />
            <span>{t("statusCompleted")}</span>
          </Badge>
        );
      case "CANCELLED":
        return (
          <Badge
            variant="outline"
            className="border-destructive/40 bg-destructive/10 text-destructive gap-1.5 px-3 py-1 text-xs font-medium"
          >
            <AlertCircle className="size-3.5" />
            <span>{t("statusCancelled")}</span>
          </Badge>
        );
    }
  };

  const renderStatusDescription = (order: TrackedOrder) => {
    switch (order.status) {
      case "PENDING_APPROVAL":
        return t("statusPendingApprovalDesc");
      case "AWAITING_DP":
      case "CONFIRMED":
      case "SCHEDULED":
        return t("statusScheduledDesc");
      case "IN_SESSION":
        return t("statusInSessionDesc");
      case "SHOOTING_COMPLETED":
        return t("statusShootingCompletedDesc");
      case "IN_EDITING":
      case "SELECTING":
        return t("statusInEditingDesc");
      case "COMPLETED":
      case "DELIVERED":
        return t("statusCompletedDesc");
      case "CANCELLED":
        return t("statusCancelledDesc");
    }
  };

  const getTimelineSteps = (order: TrackedOrder) => [
    {
      title: t("step1"),
      date: order.createdAt,
      desc: t("step1Desc"),
      isDone: order.currentStepIndex >= 1,
      isActive: order.currentStepIndex === 0,
    },
    {
      title: t("step2"),
      date: t("step2Date"),
      desc: t("step2Desc"),
      isDone: order.currentStepIndex >= 2,
      isActive: order.currentStepIndex === 1,
    },
    {
      title: t("step3"),
      date: `${order.sessionDate} • ${order.sessionTime}`,
      desc: t("step3Desc"),
      isDone: order.currentStepIndex >= 3,
      isActive: order.currentStepIndex === 2,
    },
    {
      title: t("step4"),
      date: t("step4Date"),
      desc: t("step4Desc"),
      isDone: order.currentStepIndex >= 4,
      isActive: order.currentStepIndex === 3,
    },
    {
      title: t("step5"),
      date: t("step5Date"),
      desc: t("step5Desc"),
      isDone: order.currentStepIndex >= 5,
      isActive: order.currentStepIndex === 4,
    },
    {
      title: t("step6"),
      date: t("step6Date"),
      desc: t("step6Desc"),
      isDone:
        order.currentStepIndex >= 5 &&
        (order.status === "COMPLETED" || order.status === "DELIVERED"),
      isActive:
        order.currentStepIndex === 5 &&
        order.status !== "COMPLETED" &&
        order.status !== "DELIVERED",
    },
  ];

  const adminPhone = generalSettings?.footer.whatsappNumber || "6281234567890";
  const cleanPhone = adminPhone.replace(/\D/g, "");
  const formattedPhone = cleanPhone.startsWith("0") ? `62${cleanPhone.slice(1)}` : cleanPhone;

  const whatsappMessage = activeOrder
    ? encodeURIComponent(`${t("chatAdminMessage")}${activeOrder.bookingCode}`)
    : "";
  const documentMode = activeOrder
    ? resolveTrackOrderDocumentMode(activeOrder.status, activeOrder.paymentStatus)
    : null;

  return (
    <div className="flex flex-col gap-10 w-full">
      {/* Search Input Card */}
      <Card className="border-border bg-card p-4 sm:p-8 rounded-3xl shadow-xs">
        <CardContent className="p-0 flex flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold text-foreground uppercase tracking-wider font-serif">
              {t("searchBoxTitle")}
            </h2>
            <p className="text-xs text-muted-foreground">{t("searchBoxHint")}</p>
          </div>

          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Field 1: Booking Reference Code or Phone */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="orderTrackerCodeInput"
                  className="text-xs font-serif font-medium text-foreground"
                >
                  {t("bookingCodeLabel")}
                </label>
                <div className="relative">
                  <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="orderTrackerCodeInput"
                    value={searchCode}
                    onChange={(e) => setSearchCode(e.target.value)}
                    placeholder={t("bookingCodePlaceholder")}
                    className="pl-9 h-10 font-mono text-xs sm:text-sm"
                    required
                  />
                </div>
              </div>

              {/* Field 2: Registered Email */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="orderTrackerEmailInput"
                  className="text-xs font-serif font-medium text-foreground"
                >
                  {t("emailInputLabel")}
                </label>
                <div className="relative">
                  <Mail className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    id="orderTrackerEmailInput"
                    type="email"
                    value={searchEmail}
                    onChange={(e) => setSearchEmail(e.target.value)}
                    placeholder={t("emailInputPlaceholder")}
                    className="pl-9 h-10 font-mono text-xs sm:text-sm"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                <ShieldCheck className="size-4 text-primary shrink-0" />
                <span>{t("securityNotice")}</span>
              </div>
              <Button
                type="submit"
                size="default"
                className="w-full sm:w-auto px-6 h-11 sm:h-10 rounded-lg gap-2 shadow-xs sm:ml-auto"
              >
                <span>{t("searchCta")}</span>
                <ArrowRight className="size-4" />
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Main Order Details & Tracking Section */}
      {activeOrder ? (
        <div className="flex flex-col gap-8">
          {/* Active Order Overview Header Card */}
          <Card className="border-border bg-card p-4 sm:p-8 rounded-3xl shadow-sm flex flex-col gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-5 sm:pb-6 border-b border-border gap-4">
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-serif uppercase tracking-wider text-muted-foreground">
                    {t("orderRefBadge")}
                  </span>
                  <Badge variant="default" className="text-xs font-mono px-2.5 py-0.5">
                    {activeOrder.bookingCode}
                  </Badge>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleCopyCode}
                    className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground rounded-md gap-1"
                  >
                    {isCopied ? (
                      <Check className="size-3 text-primary" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                    <span>{isCopied ? t("copied") : t("copyCode")}</span>
                  </Button>
                </div>
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-foreground">
                  {activeOrder.clientName}
                </h2>
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                {renderStatusBadge(activeOrder)}
                {activeOrder.shippingAwb && (
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-secondary/50 px-3 py-1 rounded-full border border-border">
                    <Truck className="size-3.5 text-primary" />
                    <span className="font-mono">{activeOrder.shippingAwb}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Status Informative Notice Callout */}
            <div className="rounded-2xl p-4 bg-secondary/40 border border-border/80 flex items-start gap-3">
              <Sparkles className="size-4 text-primary shrink-0 mt-0.5" />
              <div className="flex flex-col gap-1 text-xs sm:text-sm text-foreground/90">
                <span className="font-medium">{renderStatusDescription(activeOrder)}</span>
              </div>
            </div>

            {/* Timeline Stepper */}
            <div className="flex flex-col gap-3 pt-2">
              <h3 className="text-xs font-serif uppercase tracking-wider text-muted-foreground font-semibold">
                {t("timelineTitle")}
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3">
                {getTimelineSteps(activeOrder).map((step, idx) => (
                  <div
                    key={step.title}
                    className={`flex flex-col gap-2 p-3.5 rounded-2xl border transition-colors ${
                      step.isActive
                        ? "bg-primary/10 border-primary/50 shadow-xs"
                        : step.isDone
                          ? "bg-secondary/40 border-border"
                          : "bg-card/50 border-border/60 opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-mono text-muted-foreground font-bold">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <div
                        className={`size-6 rounded-full flex items-center justify-center text-[10px] ${
                          step.isDone
                            ? "bg-primary text-primary-foreground shadow-xs"
                            : step.isActive
                              ? "bg-primary/20 text-primary border border-primary/40 animate-pulse"
                              : "bg-secondary text-muted-foreground border border-border"
                        }`}
                      >
                        {step.isDone ? (
                          <Check className="size-3" />
                        ) : step.isActive ? (
                          <Sparkles className="size-3" />
                        ) : (
                          <Clock className="size-3" />
                        )}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-serif leading-snug line-clamp-2 ${
                        step.isActive ? "font-bold text-primary" : "font-semibold text-foreground"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span className="text-[10px] font-mono text-muted-foreground line-clamp-1">
                      {step.date}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Two-Column Details Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Column 1: Reservation & Client Details */}
            <Card className="border-border bg-card p-4 sm:p-6 rounded-3xl shadow-xs flex flex-col gap-5">
              <CardHeader className="p-0 pb-3 border-b border-border/60">
                <CardTitle className="font-serif text-base font-semibold flex items-center gap-2">
                  <User className="size-4 text-primary" />
                  <span>{t("reservationDetailsTitle")}</span>
                </CardTitle>
              </CardHeader>

              <CardContent className="p-0 flex flex-col gap-4 text-xs sm:text-sm">
                {/* Package */}
                <div className="flex items-start justify-between py-1.5 border-b border-border/40 gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                    <Package className="size-3.5 text-primary" />
                    <span>{t("packageLabel")}</span>
                  </span>
                  <span className="font-serif font-bold text-foreground text-right min-w-0 break-words">
                    {activeOrder.packageName}
                  </span>
                </div>

                {/* Schedule */}
                <div className="flex items-start justify-between py-1.5 border-b border-border/40 gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                    <Calendar className="size-3.5 text-primary" />
                    <span>{t("scheduleLabel")}</span>
                  </span>
                  <span className="font-mono font-medium text-foreground text-right min-w-0 break-words">
                    {activeOrder.sessionDate}
                    {" • "}
                    {activeOrder.sessionTime}
                    {" ("}
                    {String(activeOrder.durationMinutes)} {t("minutesUnit")}
                    {")"}
                  </span>
                </div>

                {/* Location */}
                <div className="flex items-start justify-between py-1.5 border-b border-border/40 gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                    <MapPin className="size-3.5 text-primary" />
                    <span>{t("locationLabel")}</span>
                  </span>
                  <span className="font-medium text-foreground text-right min-w-0 break-words line-clamp-2">
                    {activeOrder.location}
                  </span>
                </div>

                {/* Client Contact */}
                <div className="flex items-start justify-between py-1.5 border-b border-border/40 gap-3">
                  <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                    <Phone className="size-3.5 text-primary" />
                    <span>{t("whatsappLabel")}</span>
                  </span>
                  <span className="font-mono text-foreground text-right min-w-0 break-all">
                    {activeOrder.clientPhone}
                  </span>
                </div>

                {/* Instagram Handle */}
                {activeOrder.instagramHandle && (
                  <div className="flex items-start justify-between py-1.5 border-b border-border/40 gap-3">
                    <span className="text-muted-foreground flex items-center gap-1.5 shrink-0">
                      <Camera className="size-3.5 text-primary" />
                      <span>{t("instagramLabel")}</span>
                    </span>
                    <span className="font-mono text-foreground text-right min-w-0 break-all">
                      {activeOrder.instagramHandle}
                    </span>
                  </div>
                )}

                {/* Special Notes */}
                {activeOrder.notes && (
                  <div className="flex flex-col gap-1.5 py-1 text-xs">
                    <span className="text-muted-foreground font-serif">{t("notesLabel")}</span>
                    <p className="p-3 rounded-2xl bg-secondary/40 border border-border/60 text-foreground italic">
                      {activeOrder.notes}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Column 2: Payment Summary & Action Hub */}
            <Card className="border-border bg-card p-4 sm:p-6 rounded-3xl shadow-xs flex flex-col justify-between gap-6">
              <div className="flex flex-col gap-5">
                <CardHeader className="p-0 pb-3 border-b border-border/60">
                  <CardTitle className="font-serif text-base font-semibold flex items-center gap-2">
                    <FileText className="size-4 text-primary" />
                    <span>{t("paymentDetailsTitle")}</span>
                  </CardTitle>
                </CardHeader>

                <CardContent className="p-0 flex flex-col gap-3 text-xs sm:text-sm">
                  {/* Total Price */}
                  <div className="flex items-center justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">{t("totalPackagePrice")}</span>
                    <span className="font-mono font-bold text-foreground">
                      {formatCurrency(activeOrder.grandTotal ?? activeOrder.packagePrice)}
                    </span>
                  </div>

                  {/* DP Amount */}
                  <div className="flex items-center justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">{t("dpAmount")}</span>
                    <span className="font-mono font-bold text-primary">
                      {formatCurrency(activeOrder.dpAmount)}
                    </span>
                  </div>

                  {/* Remaining Balance */}
                  <div className="flex items-center justify-between py-1 border-b border-border/40">
                    <span className="text-muted-foreground">{t("remainingBalance")}</span>
                    <span className="font-mono font-medium text-foreground">
                      {formatCurrency(activeOrder.balanceAmount)}
                    </span>
                  </div>

                  {/* Payment Status */}
                  <div className="flex items-center justify-between py-1">
                    <span className="text-muted-foreground">{t("paymentStatusLabel")}</span>
                    <Badge
                      variant={
                        activeOrder.paymentStatus === "FULLY_PAID"
                          ? "default"
                          : activeOrder.paymentStatus === "DP_PAID"
                            ? "secondary"
                            : "outline"
                      }
                      className="text-xs px-2.5 py-0.5"
                    >
                      {activeOrder.paymentStatus === "FULLY_PAID"
                        ? t("paymentStatusFullyPaid")
                        : activeOrder.paymentStatus === "DP_PAID"
                          ? t("paymentStatusDpPaid")
                          : t("paymentStatusUnpaid")}
                    </Badge>
                  </div>
                </CardContent>
              </div>

              {/* Pending Payment Proof Upload Fallback */}
              {activeOrder.paymentStatus !== "DP_PAID" &&
                activeOrder.paymentStatus !== "FULLY_PAID" &&
                activeOrder.status !== "CANCELLED" && (
                  <div className="pt-4 border-t border-border/60">
                    <PaymentProofUpload
                      bookingCode={activeOrder.bookingCode}
                      paymentStatus={activeOrder.paymentStatus}
                      status={activeOrder.status}
                      compact
                    />
                  </div>
                )}

              {/* Action Buttons */}
              <div className="flex flex-col gap-2.5 pt-4 border-t border-border/60">
                {documentMode && (
                  <Button
                    type="button"
                    variant="outline"
                    size="default"
                    onClick={() => void handleDownloadDocument(activeOrder, documentMode)}
                    className="w-full h-11 sm:h-9 rounded-xl gap-2 font-serif text-xs font-semibold shadow-xs"
                  >
                    {documentMode === "settlement_receipt" ? (
                      <Receipt className="size-3.5 text-primary" />
                    ) : (
                      <Download className="size-3.5 text-primary" />
                    )}
                    <span>
                      {documentMode === "settlement_receipt"
                        ? t("downloadSettlementReceiptCta")
                        : documentMode === "balance_invoice"
                          ? t("downloadBalanceInvoiceCta")
                          : t("downloadInvoiceCta")}
                    </span>
                  </Button>
                )}

                <Button
                  type="button"
                  size="default"
                  asChild
                  className="w-full h-11 sm:h-9 rounded-xl gap-2 font-serif text-xs font-semibold shadow-xs"
                >
                  <a
                    href={`https://wa.me/${formattedPhone}?text=${whatsappMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle className="size-3.5" />
                    <span>{t("chatAdminCta")}</span>
                  </a>
                </Button>
              </div>
            </Card>
          </div>

          {/* Google Drive Final Delivery Card (Active when link is attached & session concluded/completed) */}
          {activeOrder.gdriveUrl &&
            (activeOrder.status === "COMPLETED" ||
              activeOrder.status === "DELIVERED" ||
              activeOrder.status === "IN_EDITING" ||
              activeOrder.status === "SHOOTING_COMPLETED") && (
              <Card className="border-emerald-500/30 bg-emerald-500/5 p-6 sm:p-8 rounded-3xl shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="size-11 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <FolderOpen className="size-5" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="font-serif text-lg font-bold text-foreground">
                      {t("gdriveReadyTitle")}
                    </h3>
                    <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
                      {t("gdriveReadyDesc")}
                    </p>
                  </div>
                </div>

                <Button
                  asChild
                  size="lg"
                  className="w-full sm:w-auto h-10 rounded-xl gap-2 font-serif text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs shrink-0"
                >
                  <a href={activeOrder.gdriveUrl} target="_blank" rel="noopener noreferrer">
                    <ExternalLink className="size-4" />
                    <span>{t("openGdriveCta")}</span>
                  </a>
                </Button>
              </Card>
            )}

          {/* Photo Proofing Gallery Section (Active if real photos exist) */}
          {activeOrder.photos && activeOrder.photos.length > 0 ? (
            <Card className="border-border bg-card p-4 sm:p-8 rounded-3xl shadow-sm flex flex-col gap-6">
              <div className="flex flex-col gap-1 pb-4 border-b border-border">
                <div className="flex items-center gap-2">
                  <Camera className="size-4 text-primary" />
                  <h3 className="font-serif text-lg font-bold text-foreground">
                    {t("proofingSectionTitle")}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground">{t("proofingSectionSubtitle")}</p>
              </div>

              <ProofingGrid
                galleryId={activeOrder.galleryId ?? "gallery-id"}
                bookingCode={activeOrder.bookingCode}
                photos={activeOrder.photos}
                initialSelections={activeOrder.initialSelections ?? []}
                galleryStatus={activeOrder.status}
              />
            </Card>
          ) : !activeOrder.gdriveUrl ? (
            <Card className="border-border bg-card/60 p-6 rounded-3xl text-center flex flex-col items-center justify-center gap-3">
              <div className="size-10 rounded-full bg-secondary/80 flex items-center justify-center text-muted-foreground">
                <Camera className="size-5" />
              </div>
              <div className="flex flex-col gap-1 max-w-md">
                <h4 className="font-serif text-sm font-semibold text-foreground">
                  {t("proofingNotReadyTitle")}
                </h4>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("proofingNotReadyDesc")}
                </p>
              </div>
            </Card>
          ) : null}
        </div>
      ) : hasSearched ? (
        /* Empty State when order not found or email mismatch */
        <Card className="border-border bg-card p-10 rounded-3xl text-center flex flex-col items-center justify-center gap-4">
          <div className="size-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <AlertCircle className="size-6" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="font-serif text-lg font-bold text-foreground">
              {t("orderNotFoundTitle")}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("orderNotFoundDesc", {
                code: searchCode || initialCode,
                email: searchEmail || initialEmail,
              })}
            </p>
          </div>
        </Card>
      ) : (
        /* Initial State before searching */
        <Card className="border-border bg-card p-10 rounded-3xl text-center flex flex-col items-center justify-center gap-4">
          <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center">
            <ShieldCheck className="size-6" />
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="font-serif text-lg font-bold text-foreground">
              {t("initialPromptTitle")}
            </h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {t("initialPromptDesc")}
            </p>
          </div>
        </Card>
      )}

      {/* Invoice Modal Dialog */}
      <Dialog open={isInvoiceOpen} onOpenChange={setIsInvoiceOpen}>
        <DialogContent className="max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl p-5 sm:p-8">
          <DialogHeader className="pb-4 border-b border-border">
            <DialogTitle className="font-serif text-lg font-bold text-foreground flex items-center gap-2">
              <FileText className="size-4 text-primary" />
              <span>{t("invoiceModalTitle")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              {t("invoiceModalSubtitle")}
            </DialogDescription>
          </DialogHeader>

          {activeOrder && (
            <div className="flex flex-col gap-5 py-4 text-xs sm:text-sm">
              <div className="flex items-center justify-between bg-secondary/40 p-3 rounded-2xl border border-border">
                <div className="flex flex-col">
                  <span className="text-[11px] text-muted-foreground">{t("orderRefBadge")}</span>
                  <span className="font-mono font-bold text-foreground text-sm">
                    {activeOrder.bookingCode}
                  </span>
                </div>
                <div className="flex flex-col text-right">
                  <span className="text-[11px] text-muted-foreground">{t("scheduleLabel")}</span>
                  <span className="font-medium text-foreground text-xs">
                    {activeOrder.sessionDate}
                    {" • "}
                    {activeOrder.sessionTime}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 border-b border-border/60 pb-3">
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">{activeOrder.packageName}</span>
                  <span className="font-mono font-medium text-foreground">
                    {formatCurrency(activeOrder.packagePrice)}
                  </span>
                </div>
                <div className="flex justify-between py-1 text-primary font-bold">
                  <span>{t("dpAmount")}</span>
                  <span className="font-mono">{formatCurrency(activeOrder.dpAmount)}</span>
                </div>
                <div className="flex justify-between py-1 text-muted-foreground text-xs">
                  <span>{t("remainingBalance")}</span>
                  <span className="font-mono">{formatCurrency(activeOrder.balanceAmount)}</span>
                </div>
              </div>

              <div className="rounded-2xl p-3.5 bg-primary/5 border border-primary/20 flex flex-col gap-2.5 text-xs">
                {parsedBank.accountNumber ? (
                  <>
                    {parsedBank.bankName && (
                      <span className="font-serif font-bold text-foreground">
                        {parsedBank.bankName}
                      </span>
                    )}
                    <div className="p-2.5 rounded-lg border border-primary/35 bg-primary/10 flex items-center justify-between gap-2">
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] uppercase font-semibold tracking-wider text-muted-foreground">
                          {t("bankAccountNumberLabel")}
                        </span>
                        <span className="font-mono text-sm font-bold text-primary tracking-wider break-all">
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
                        {isAccountCopied ? (
                          <Check className="size-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="size-3.5" />
                        )}
                        <span>
                          {isAccountCopied ? t("accountNumberCopied") : t("copyAccountNumber")}
                        </span>
                      </Button>
                    </div>
                    {parsedBank.otherLines.length > 0 && (
                      <div className="whitespace-pre-line font-mono text-muted-foreground text-[11px] leading-relaxed">
                        {parsedBank.otherLines.join("\n")}
                      </div>
                    )}
                  </>
                ) : generalSettings?.orders.bankTransferInstructions ? (
                  <div className="whitespace-pre-line font-mono text-muted-foreground text-xs leading-relaxed">
                    {generalSettings.orders.bankTransferInstructions}
                  </div>
                ) : (
                  <>
                    <span className="font-serif font-bold text-foreground">{t("bankName")}</span>
                    <span className="font-mono text-muted-foreground">{t("bankAccount")}</span>
                  </>
                )}
                <span className="text-[11px] text-muted-foreground italic">
                  {"* "}
                  {t("transferNote")}
                  {" ("}
                  {activeOrder.bookingCode}
                  {")"}
                </span>
              </div>

              {generalSettings?.orders.showQris && generalSettings.orders.qrisImageUrl && (
                <div className="rounded-2xl p-4 bg-muted/40 border border-border flex flex-col items-center text-center gap-2">
                  <span className="font-serif font-bold text-foreground text-xs">
                    {t("qrisTitle")}
                  </span>
                  <div className="relative size-44 rounded-xl overflow-hidden border border-border bg-white p-2">
                    <Image
                      src={generalSettings.orders.qrisImageUrl}
                      alt={t("qrisAlt")}
                      fill
                      className="object-contain p-1"
                      unoptimized
                    />
                  </div>
                  <QrisDownloadButton
                    qrisImageUrl={generalSettings.orders.qrisImageUrl}
                    bookingCode={activeOrder.bookingCode}
                    label={t("downloadQris")}
                  />
                </div>
              )}
            </div>
          )}

          <DialogFooter className="border-t border-border/60 pt-4 flex sm:justify-between items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsInvoiceOpen(false)}
              className="h-8 text-xs font-serif"
            >
              <span>{t("closeInvoice")}</span>
            </Button>
            {activeOrder && (
              <Button type="button" size="sm" asChild className="h-8 text-xs font-serif gap-2">
                <Link href={`/invoice/${activeOrder.bookingCode}`} target="_blank">
                  <ExternalLink className="size-3.5" />
                  <span>{t("printInvoice")}</span>
                </Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

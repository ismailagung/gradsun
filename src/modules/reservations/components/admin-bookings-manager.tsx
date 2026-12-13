"use client";

import { cn } from "cn";
import {
  Ban,
  Building,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderOpen,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Phone,
  Receipt,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmDeleteDialog } from "@/common/components/shared/confirm-delete-dialog";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/common/components/ui/card";
import { Checkbox } from "@/common/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/common/components/ui/dropdown-menu";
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
import { deleteReservationsAction } from "@/modules/reservations/actions/delete-reservations.action";
import { rejectReservationAction } from "@/modules/reservations/actions/reject-reservation.action";
import { updateReservationStatusAction } from "@/modules/reservations/actions/update-reservation-status.action";
import { verifyPaymentAction } from "@/modules/reservations/actions/verify-payment.action";
import {
  isBookingDeletionAllowed,
  matchesDeleteConfirmationKeyword,
  requiresDeleteConfirmationKeyword,
} from "@/modules/reservations/services/booking-deletion.service";
import { formatBookingWhatsAppUrl } from "@/modules/reservations/services/booking-notification.service";
import {
  buildBalanceInvoiceFilename,
  buildInvoicePdfBytes,
  buildSettlementReceiptFilename,
  loadLogoAsJpeg,
  parseBankInstructionLines,
  triggerPdfDownload,
} from "@/modules/reservations/services/invoice-pdf.service";

export interface BookingRecord {
  id: string;
  client: string;
  email: string;
  phone: string;
  location: string;
  date: string;
  pkg: string;
  studioRoom: string;
  total: string;
  dpAmount: string;
  remainingBalance: string;
  packagePriceRaw?: number;
  grandTotalRaw?: number;
  dpAmountRaw?: number;
  dpPercent?: number;
  remainingRaw?: number;
  sessionDateLabel?: string;
  startTimeRaw?: string;
  endTimeRaw?: string;
  addonsList?: {
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  notes: string;
  gdriveUrl?: string | null;
  createdAt: string;
  paymentStatusKey: "paidFull" | "dpPaid" | "unpaid";
  paymentVariant: "default" | "secondary" | "outline";
  sessionStatusKey:
    | "filterConfirmed"
    | "filterPendingDP"
    | "filterInSession"
    | "filterShootingDone"
    | "filterEditing"
    | "filterCompleted"
    | "filterCancelled";
  sessionVariant: "default" | "secondary" | "outline" | "destructive";
}

export interface AdminBookingsManagerProps {
  initialBookings?: BookingRecord[];
  brandName?: string;
  logoUrl?: string;
  bankInstructions?: string;
}

export function AdminBookingsManager({
  initialBookings,
  brandName,
  logoUrl,
  bankInstructions,
}: AdminBookingsManagerProps) {
  const tBookings = useTranslations("adminBookings");
  const tInvoice = useTranslations("invoice");
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [bookings, setBookings] = useState<BookingRecord[]>(initialBookings ?? []);
  const [selectedBooking, setSelectedBooking] = useState<BookingRecord | null>(null);
  const [bookingToReject, setBookingToReject] = useState<BookingRecord | null>(null);
  const [bookingToComplete, setBookingToComplete] = useState<BookingRecord | null>(null);
  const [selectedDeleteCodes, setSelectedDeleteCodes] = useState<string[]>([]);
  const [bookingsPendingDelete, setBookingsPendingDelete] = useState<BookingRecord[] | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [gdriveUrlInput, setGdriveUrlInput] = useState<string>("");
  const [gdriveError, setGdriveError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleCopyBookingCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      toast.success(tBookings("bookingIdCopied", { code }));
      setTimeout(() => {
        setCopiedCode((prev) => (prev === code ? null : prev));
      }, 2000);
    } catch {
      toast.error(tBookings("actionFailedError"));
    }
  };

  const renderCopyableBookingId = (code: string) => (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => void handleCopyBookingCode(code)}
      aria-label={tBookings("copyBookingIdLabel", { code })}
      title={tBookings("copyBookingIdLabel", { code })}
      className="h-8 px-1.5 -ml-1.5 font-mono text-xs font-semibold text-primary hover:bg-primary/10 hover:text-primary gap-1.5"
    >
      <span>{code}</span>
      {copiedCode === code ? (
        <Check className="size-3 text-emerald-600 shrink-0" />
      ) : (
        <Copy className="size-3 opacity-60 shrink-0" />
      )}
    </Button>
  );

  const toDeletionCandidate = (item: BookingRecord) => ({
    status: item.sessionStatusKey === "filterCancelled" ? "CANCELLED" : "CONFIRMED",
    paymentStatus: item.paymentStatusKey === "paidFull" ? "PAID_FULL" : "UNPAID",
  });

  const isRecordDeletable = (item: BookingRecord) => {
    const candidate = toDeletionCandidate(item);
    return isBookingDeletionAllowed(candidate.status, candidate.paymentStatus);
  };

  const openDeleteDialog = (targets: BookingRecord[]) => {
    if (targets.length === 0) return;
    setBookingsPendingDelete(targets);
    setDeleteError(null);
  };

  const handleToggleDeleteSelection = (code: string, checked: boolean) => {
    setSelectedDeleteCodes((prev) =>
      checked ? (prev.includes(code) ? prev : [...prev, code]) : prev.filter((c) => c !== code),
    );
  };

  const handleConfirmDelete = (confirmationText: string) => {
    if (!bookingsPendingDelete || bookingsPendingDelete.length === 0) return;

    const targetNeedsKeyword = requiresDeleteConfirmationKeyword(
      bookingsPendingDelete.map(toDeletionCandidate),
    );
    if (targetNeedsKeyword && !matchesDeleteConfirmationKeyword(confirmationText)) {
      setDeleteError(tBookings("deleteKeywordError"));
      return;
    }

    const codes = bookingsPendingDelete.map((b) => b.id);
    setDeleteError(null);

    startTransition(async () => {
      try {
        const res = await deleteReservationsAction({
          codes,
          confirmationText,
        });

        if (res?.serverError || !res?.data) {
          const message = res?.serverError || tBookings("deleteFailedError");
          setDeleteError(message);
          toast.error(message);
          return;
        }

        const deletedSet = new Set(res.data.deletedCodes);
        setBookings((prev) => prev.filter((b) => !deletedSet.has(b.id)));
        setSelectedDeleteCodes((prev) => prev.filter((code) => !deletedSet.has(code)));
        if (selectedBooking && deletedSet.has(selectedBooking.id)) {
          setSelectedBooking(null);
        }
        setBookingsPendingDelete(null);
        toast.success(tBookings("deleteSuccess", { count: res.data.deletedCount }));
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : tBookings("deleteFailedError");
        setDeleteError(message);
        toast.error(message);
      }
    });
  };

  const openCompleteDialog = (booking: BookingRecord) => {
    setBookingToComplete(booking);
    setGdriveUrlInput(booking.gdriveUrl ?? "");
    setGdriveError(null);
  };

  const formatGdriveWhatsAppUrl = (booking: BookingRecord, url: string) => {
    let digits = booking.phone.replace(/\D/g, "");
    if (digits.startsWith("0")) {
      digits = `62${digits.slice(1)}`;
    } else if (!digits.startsWith("62")) {
      digits = `62${digits}`;
    }
    const text = tBookings("gdriveWhatsAppTemplate", {
      name: booking.client,
      code: booking.id,
      url,
    });
    return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
  };

  const handleVerifyDP = (code: string) => {
    startTransition(async () => {
      try {
        const res = await verifyPaymentAction({ code, paymentStatus: "DP_PAID" });
        if (res?.serverError || res?.validationErrors) {
          toast.error(res.serverError || tBookings("actionFailedError"));
          return;
        }
        toast.success(tBookings("statusUpdated"));
      } catch {
        toast.error(tBookings("actionFailedError"));
        return;
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === code
            ? {
                ...b,
                paymentStatusKey: "dpPaid",
                paymentVariant: "secondary",
                sessionStatusKey: "filterConfirmed",
                sessionVariant: "default",
              }
            : b,
        ),
      );
      if (selectedBooking?.id === code) {
        setSelectedBooking((prev) =>
          prev
            ? {
                ...prev,
                paymentStatusKey: "dpPaid",
                paymentVariant: "secondary",
                sessionStatusKey: "filterConfirmed",
                sessionVariant: "default",
              }
            : null,
        );
      }
    });
  };

  const handleMarkPaidFull = (code: string) => {
    startTransition(async () => {
      try {
        const res = await verifyPaymentAction({ code, paymentStatus: "PAID_FULL" });
        if (res?.serverError || res?.validationErrors) {
          toast.error(res.serverError || tBookings("actionFailedError"));
          return;
        }
        toast.success(tBookings("paidFullSuccess"));
      } catch {
        toast.error(tBookings("actionFailedError"));
        return;
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === code
            ? {
                ...b,
                paymentStatusKey: "paidFull",
                paymentVariant: "default",
                sessionStatusKey: "filterConfirmed",
                sessionVariant: "default",
                remainingBalance: "IDR 0",
                remainingRaw: 0,
              }
            : b,
        ),
      );
      if (selectedBooking?.id === code) {
        setSelectedBooking((prev) =>
          prev
            ? {
                ...prev,
                paymentStatusKey: "paidFull",
                paymentVariant: "default",
                sessionStatusKey: "filterConfirmed",
                sessionVariant: "default",
                remainingBalance: "IDR 0",
                remainingRaw: 0,
              }
            : null,
        );
      }
    });
  };

  const handleDownloadAdminDocument = async (
    item: BookingRecord,
    mode: "balance" | "settlement",
  ) => {
    const formatIdr = (amount: number) =>
      new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
      }).format(amount);

    const resolvedBrandName = brandName || tInvoice("brand");
    const resolvedLogoUrl = logoUrl || "/gradsun-no-bg.png";
    const logoJpeg = await loadLogoAsJpeg(resolvedLogoUrl);

    const dpPercent = item.dpPercent ?? 50;
    const packagePriceText =
      item.packagePriceRaw !== undefined ? formatIdr(item.packagePriceRaw) : item.total;

    const items = [
      {
        name: item.pkg,
        quantity: 1,
        unitPriceFormatted: packagePriceText,
        subtotalFormatted: packagePriceText,
      },
      ...(item.addonsList ?? []).map((addon) => ({
        name: addon.name,
        quantity: addon.quantity,
        unitPriceFormatted: formatIdr(addon.unitPrice),
        subtotalFormatted: formatIdr(addon.subtotal),
      })),
    ];

    const resolvedBankLines = parseBankInstructionLines(bankInstructions, [
      tInvoice("bankName"),
      tInvoice("accountNumber"),
      tInvoice("accountHolder"),
    ]);

    const isSettlement = mode === "settlement";
    const settlementNumeric =
      item.grandTotalRaw !== undefined && item.dpAmountRaw !== undefined
        ? Math.max(0, item.grandTotalRaw - item.dpAmountRaw)
        : 0;
    const settlementFormatted =
      item.grandTotalRaw !== undefined && item.dpAmountRaw !== undefined
        ? formatIdr(settlementNumeric)
        : item.remainingBalance;

    const summaryRows = isSettlement
      ? [
          {
            label: tBookings("pdfHistoryDpRow", { percent: dpPercent }),
            value: item.dpAmount,
            emphasis: "muted" as const,
          },
          {
            label: tBookings("pdfHistorySettlementRow"),
            value: settlementFormatted,
            emphasis: "muted" as const,
          },
          {
            label: tBookings("pdfHistoryTotalPaidRow"),
            value: `${item.total} (${tBookings("paidFull")})`,
            emphasis: "strong" as const,
          },
        ]
      : [
          {
            label: tBookings("pdfDpPaidRow", { percent: dpPercent }),
            value: item.dpAmount,
            emphasis: "muted" as const,
          },
          {
            label: tBookings("pdfRemainingDueRow"),
            value: item.remainingBalance,
            emphasis: "strong" as const,
          },
        ];

    const pdfBytes = buildInvoicePdfBytes({
      code: item.id,
      brandName: resolvedBrandName,
      title: isSettlement
        ? tBookings("pdfSettlementReceiptTitle")
        : tBookings("pdfBalanceInvoiceTitle"),
      issueDateText: tInvoice("issueDateLabel", { date: item.createdAt }),
      paymentStatusLabel: isSettlement ? tBookings("paidFull") : tBookings("dpPaid"),
      clientName: item.client,
      clientPhone: item.phone,
      campusName: item.location !== "-" ? item.location : undefined,
      instagramHandle: item.notes ? item.notes.replace(/^IG:\s*/, "") : undefined,
      sessionDateText: tInvoice("sessionDateLabel", {
        date: item.sessionDateLabel || item.date,
      }),
      sessionTimeText: item.startTimeRaw
        ? tInvoice("sessionTimeLabel", {
            start: item.startTimeRaw,
            end: item.endTimeRaw ?? "",
          })
        : item.date,
      studioRoomText: tInvoice("studioRoomLabel", { room: item.studioRoom }),
      clientLabel: tInvoice("billTo"),
      sessionDetailsLabel: tInvoice("sessionDetails"),
      itemColLabel: tInvoice("item"),
      qtyColLabel: tInvoice("qty"),
      unitPriceColLabel: tInvoice("unitPrice"),
      subtotalColLabel: tInvoice("subtotal"),
      items,
      grandTotalLabel: tInvoice("grandTotal"),
      grandTotalFormatted: item.total,
      summaryRows,
      paymentInstructionsTitle: isSettlement ? undefined : tInvoice("paymentInstructions"),
      bankLines: isSettlement ? undefined : resolvedBankLines,
      footerNote: isSettlement ? tBookings("pdfSettlementFooterNote") : undefined,
      logoJpeg,
    });

    triggerPdfDownload(
      pdfBytes,
      isSettlement ? buildSettlementReceiptFilename(item.id) : buildBalanceInvoiceFilename(item.id),
    );
  };

  const handleStartEditing = (code: string) => {
    startTransition(async () => {
      try {
        const res = await updateReservationStatusAction({ code, status: "EDITING" });
        if (res?.serverError || res?.validationErrors) {
          toast.error(res.serverError || tBookings("actionFailedError"));
          return;
        }
        toast.success(tBookings("statusEditingSuccess"));
      } catch {
        toast.error(tBookings("actionFailedError"));
        return;
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === code
            ? {
                ...b,
                sessionStatusKey: "filterEditing",
                sessionVariant: "secondary",
              }
            : b,
        ),
      );
      if (selectedBooking?.id === code) {
        setSelectedBooking((prev) =>
          prev
            ? {
                ...prev,
                sessionStatusKey: "filterEditing",
                sessionVariant: "secondary",
              }
            : null,
        );
      }
    });
  };

  const handleMarkCompleted = (code: string, rawGdriveUrl: string) => {
    const trimmedUrl = rawGdriveUrl.trim();
    if (trimmedUrl.length > 0 && !/^https?:\/\/\S+$/i.test(trimmedUrl)) {
      const invalidMsg = tBookings("gdriveInvalidUrl");
      setGdriveError(invalidMsg);
      toast.error(invalidMsg);
      return;
    }

    setGdriveError(null);
    startTransition(async () => {
      try {
        const res = await updateReservationStatusAction({
          code,
          status: "COMPLETED",
          gdriveUrl: trimmedUrl,
        });
        if (res?.serverError || res?.validationErrors) {
          toast.error(res.serverError || tBookings("actionFailedError"));
          return;
        }
        toast.success(tBookings("statusCompletedSuccess"));
      } catch {
        toast.error(tBookings("actionFailedError"));
        return;
      }
      const normalizedUrl = trimmedUrl === "" ? null : trimmedUrl;
      setBookings((prev) =>
        prev.map((b) =>
          b.id === code
            ? {
                ...b,
                sessionStatusKey: "filterCompleted",
                sessionVariant: "default",
                gdriveUrl: normalizedUrl,
              }
            : b,
        ),
      );
      if (selectedBooking?.id === code) {
        setSelectedBooking((prev) =>
          prev
            ? {
                ...prev,
                sessionStatusKey: "filterCompleted",
                sessionVariant: "default",
                gdriveUrl: normalizedUrl,
              }
            : null,
        );
      }
      setBookingToComplete(null);
    });
  };

  const handleRejectBooking = (code: string) => {
    startTransition(async () => {
      try {
        const res = await rejectReservationAction({ code, reason: "Cancelled by studio admin" });
        if (res?.serverError || res?.validationErrors) {
          toast.error(res.serverError || tBookings("actionFailedError"));
          return;
        }
        toast.success(tBookings("statusUpdated"));
      } catch {
        toast.error(tBookings("actionFailedError"));
        return;
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === code
            ? {
                ...b,
                sessionStatusKey: "filterCancelled",
                sessionVariant: "destructive",
              }
            : b,
        ),
      );
      if (selectedBooking?.id === code) {
        setSelectedBooking((prev) =>
          prev
            ? {
                ...prev,
                sessionStatusKey: "filterCancelled",
                sessionVariant: "destructive",
              }
            : null,
        );
      }
    });
  };

  const matchesSearch = (item: BookingRecord) =>
    searchQuery === "" ||
    item.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.client.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.phone.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.pkg.toLowerCase().includes(searchQuery.toLowerCase());

  const pendingBookings = bookings.filter(
    (item) => item.sessionStatusKey === "filterPendingDP" && matchesSearch(item),
  );

  const filters = [
    { key: "all", label: tBookings("filterAll") },
    { key: "confirmed", label: tBookings("filterConfirmed") },
    { key: "editing", label: tBookings("filterEditing") },
    { key: "completed", label: tBookings("filterCompleted") },
    { key: "cancelled", label: tBookings("filterCancelled") },
  ];

  const regularBookings = bookings.filter((item) => {
    if (item.sessionStatusKey === "filterPendingDP") return false;
    const matchesFilter =
      activeFilter === "all" ||
      (activeFilter === "confirmed" &&
        (item.sessionStatusKey === "filterConfirmed" ||
          item.sessionStatusKey === "filterInSession" ||
          item.sessionStatusKey === "filterShootingDone")) ||
      (activeFilter === "editing" && item.sessionStatusKey === "filterEditing") ||
      (activeFilter === "completed" && item.sessionStatusKey === "filterCompleted") ||
      (activeFilter === "cancelled" && item.sessionStatusKey === "filterCancelled");

    return matchesFilter && matchesSearch(item);
  });

  const visibleDeletableBookings = regularBookings.filter(isRecordDeletable);
  const selectedDeleteSet = new Set(selectedDeleteCodes);
  const selectedVisibleCount = visibleDeletableBookings.filter((b) =>
    selectedDeleteSet.has(b.id),
  ).length;
  const allVisibleDeletableSelected =
    visibleDeletableBookings.length > 0 && selectedVisibleCount === visibleDeletableBookings.length;
  const selectedDeletionTargets = bookings.filter(
    (b) => selectedDeleteSet.has(b.id) && isRecordDeletable(b),
  );
  const deleteDialogRequiresKeyword = Boolean(
    bookingsPendingDelete &&
      requiresDeleteConfirmationKeyword(bookingsPendingDelete.map(toDeletionCandidate)),
  );

  return (
    <div className="space-y-6">
      {/* Header and Global Search Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {tBookings("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{tBookings("subtitle")}</p>
        </div>

        {/* Global Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <label htmlFor="bookingSearch" className="sr-only">
            {tBookings("searchPlaceholder")}
          </label>
          <Input
            id="bookingSearch"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={tBookings("searchPlaceholder")}
            className="h-9 pl-8 text-xs bg-background"
          />
        </div>
      </div>

      {/* ============================================================== */}
      {/* TABLE 1: PRIORITY ACTION / PENDING ADMIN APPROVAL             */}
      {/* ============================================================== */}
      <Card className="bg-card shadow-xs border-amber-500/30">
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="size-8 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                <Clock className="size-4" />
              </div>
              <div>
                <CardTitle className="font-serif text-base font-semibold text-foreground">
                  {tBookings("pendingCardTitle")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {tBookings("pendingCardDesc")}
                </CardDescription>
              </div>
            </div>
            <Badge
              variant={pendingBookings.length > 0 ? "default" : "secondary"}
              className={cn(
                "self-start sm:self-auto text-[11px] font-semibold px-2.5 py-0.5",
                pendingBookings.length > 0
                  ? "bg-amber-600 hover:bg-amber-600 text-white dark:bg-amber-500"
                  : "text-muted-foreground",
              )}
            >
              {tBookings("pendingCountBadge", { count: pendingBookings.length })}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          {pendingBookings.length === 0 ? (
            <div className="flex items-center gap-3 p-4 rounded-xl border border-emerald-500/20 bg-emerald-500/5">
              <div className="size-8 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                <CheckCircle2 className="size-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  {tBookings("pendingEmptyTitle")}
                </p>
                <p className="text-[11px] text-muted-foreground">{tBookings("pendingEmptyDesc")}</p>
              </div>
            </div>
          ) : (
            <>
              <div className="md:hidden space-y-3">
                {pendingBookings.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border/80 bg-background/80 p-3.5 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-mono text-xs font-semibold text-primary">
                          {renderCopyableBookingId(item.id)}
                        </div>
                        <p className="font-medium text-sm text-foreground truncate">
                          {item.client}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{item.createdAt}</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setSelectedBooking(item)}
                        className="h-9 w-9 p-0 shrink-0 text-muted-foreground hover:text-foreground"
                        aria-label={tBookings("btnDetailsQuick")}
                      >
                        <Eye className="size-4" />
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2.5 text-xs">
                      <div className="min-w-0">
                        <p className="text-[10px] text-muted-foreground">
                          {tBookings("thPackage")}
                        </p>
                        <p className="font-medium truncate">{item.pkg}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] text-muted-foreground">
                          {tBookings("thDpAmount")}
                        </p>
                        <p className="font-mono font-bold text-primary">{item.dpAmount}</p>
                      </div>
                      <div className="flex items-center gap-1 text-muted-foreground min-w-0">
                        <Calendar className="size-3 shrink-0" />
                        <span className="truncate">{item.date}</span>
                      </div>
                      <div className="text-right font-mono text-[11px] text-muted-foreground truncate">
                        {`${tBookings("labelTotal")}: ${item.total}`}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        disabled={isPending}
                        onClick={() => handleVerifyDP(item.id)}
                        className="h-9 flex-1 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs gap-1"
                      >
                        <Check className="size-3.5" />
                        <span>{tBookings("btnApproveQuick")}</span>
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isPending}
                        onClick={() => setBookingToReject(item)}
                        className="h-9 flex-1 text-xs font-medium text-destructive border-destructive/40 hover:bg-destructive/10 gap-1"
                      >
                        <Ban className="size-3.5" />
                        <span>{tBookings("btnRejectQuick")}</span>
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:block rounded-xl border border-border/80 overflow-hidden">
                <Table>
                  <TableHeader className="bg-muted/40">
                    <TableRow>
                      <TableHead className="w-36">{tBookings("thBookingId")}</TableHead>
                      <TableHead>{tBookings("thClientName")}</TableHead>
                      <TableHead>{tBookings("thPackage")}</TableHead>
                      <TableHead>{tBookings("thDate")}</TableHead>
                      <TableHead>{tBookings("thDpAmount")}</TableHead>
                      <TableHead className="text-right w-48">{tBookings("thAction")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingBookings.map((item) => (
                      <TableRow key={item.id} className="hover:bg-muted/20">
                        <TableCell className="font-mono text-xs font-semibold text-primary">
                          {renderCopyableBookingId(item.id)}
                          <span className="text-[10px] text-muted-foreground block font-sans">
                            {item.createdAt}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium text-foreground block text-xs">
                            {item.client}
                          </span>
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <Link
                              href={formatBookingWhatsAppUrl({
                                phone: item.phone,
                                code: item.id,
                                clientName: item.client,
                              })}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-mono text-muted-foreground hover:text-emerald-600 transition-colors flex items-center gap-1"
                            >
                              <Phone className="size-2.5 text-muted-foreground" />
                              <span>{item.phone}</span>
                            </Link>
                          </div>
                        </TableCell>
                        <TableCell className="text-xs font-medium text-foreground">
                          {item.pkg}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          <div className="flex items-center gap-1">
                            <Calendar className="size-3 text-muted-foreground shrink-0" />
                            <span>{item.date}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs font-bold text-primary block">
                            {item.dpAmount}
                          </span>
                          <span className="font-mono text-[10px] text-muted-foreground block">
                            {`${tBookings("labelTotal")}: ${item.total}`}
                          </span>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* Quick Accept Button */}
                            <Button
                              type="button"
                              size="sm"
                              disabled={isPending}
                              onClick={() => handleVerifyDP(item.id)}
                              className="h-8 px-2.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs gap-1"
                            >
                              <Check className="size-3.5" />
                              <span>{tBookings("btnApproveQuick")}</span>
                            </Button>

                            {/* Quick Reject Button */}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              disabled={isPending}
                              onClick={() => setBookingToReject(item)}
                              className="h-8 px-2.5 text-xs font-medium text-destructive border-destructive/40 hover:bg-destructive/10 gap-1"
                            >
                              <Ban className="size-3.5" />
                              <span>{tBookings("btnRejectQuick")}</span>
                            </Button>

                            {/* Quick Detail Modal Trigger */}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => setSelectedBooking(item)}
                              className="h-8 px-2 text-xs text-muted-foreground hover:text-foreground"
                              aria-label={tBookings("btnDetailsQuick")}
                            >
                              <Eye className="size-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* ============================================================== */}
      {/* TABLE 2: ALL OTHER BOOKINGS HISTORY & MANAGEMENT               */}
      {/* ============================================================== */}
      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="font-serif text-base font-semibold text-foreground">
                {tBookings("allBookingsCardTitle")}
              </CardTitle>
              <CardDescription className="text-xs">
                {tBookings("totalRecorded", { count: regularBookings.length })}
              </CardDescription>
            </div>

            {/* Filter Pills for Table 2 */}
            <div className="flex flex-wrap items-center gap-1.5">
              {filters.map((f) => (
                <Button
                  key={f.key}
                  variant={activeFilter === f.key ? "secondary" : "ghost"}
                  size="sm"
                  className="h-8 text-xs font-medium"
                  onClick={() => setActiveFilter(f.key)}
                >
                  {f.label}
                </Button>
              ))}
            </div>
          </div>

          {selectedDeletionTargets.length > 0 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2">
              <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                <Trash2 className="size-3.5 text-destructive" />
                <span>
                  {tBookings("bulkSelectedLabel", { count: selectedDeletionTargets.length })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs"
                  onClick={() => setSelectedDeleteCodes([])}
                  disabled={isPending}
                >
                  {tBookings("btnClearSelection")}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  className="h-8 gap-1.5 text-xs font-semibold"
                  onClick={() => openDeleteDialog(selectedDeletionTargets)}
                  disabled={isPending}
                >
                  <Trash2 className="size-3.5" />
                  <span>
                    {tBookings("btnBulkRemove", { count: selectedDeletionTargets.length })}
                  </span>
                </Button>
              </div>
            </div>
          ) : null}
        </CardHeader>
        <CardContent className="pt-4">
          {(() => {
            const renderBookingActionsMenu = (
              item: (typeof regularBookings)[number],
              deletable: boolean,
              triggerClassName = "h-8 w-8 p-0",
            ) => (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className={triggerClassName}
                    aria-label={tBookings("actionsMenu")}
                  >
                    <MoreHorizontal className="size-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem
                    onClick={() => setSelectedBooking(item)}
                    className="cursor-pointer gap-2"
                  >
                    <Eye className="size-3.5 text-muted-foreground" />
                    <span>{tBookings("btnShowDetails")}</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="cursor-pointer">
                    <Link
                      href={formatBookingWhatsAppUrl({
                        phone: item.phone,
                        code: item.id,
                        clientName: item.client,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2"
                    >
                      <MessageCircle className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>{tBookings("btnWhatsApp")}</span>
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {item.paymentStatusKey === "dpPaid" &&
                    item.sessionStatusKey !== "filterCancelled" && (
                      <DropdownMenuItem
                        onClick={() => handleDownloadAdminDocument(item, "balance")}
                        className="cursor-pointer gap-2"
                      >
                        <Download className="size-3.5 text-muted-foreground" />
                        <span>{tBookings("btnDownloadBalanceInvoice")}</span>
                      </DropdownMenuItem>
                    )}
                  {item.paymentStatusKey === "paidFull" &&
                    item.sessionStatusKey !== "filterCancelled" && (
                      <DropdownMenuItem
                        onClick={() => handleDownloadAdminDocument(item, "settlement")}
                        className="cursor-pointer gap-2"
                      >
                        <Receipt className="size-3.5 text-muted-foreground" />
                        <span>{tBookings("btnDownloadSettlementReceipt")}</span>
                      </DropdownMenuItem>
                    )}
                  {item.paymentStatusKey !== "paidFull" &&
                    item.sessionStatusKey !== "filterCancelled" && (
                      <DropdownMenuItem
                        onClick={() => handleMarkPaidFull(item.id)}
                        disabled={isPending}
                        className="cursor-pointer gap-2 text-emerald-600 dark:text-emerald-400"
                      >
                        <CheckCircle2 className="size-3.5" />
                        <span>{tBookings("btnMarkPaidFull")}</span>
                      </DropdownMenuItem>
                    )}
                  {item.sessionStatusKey !== "filterEditing" &&
                    item.sessionStatusKey !== "filterCompleted" &&
                    item.sessionStatusKey !== "filterCancelled" && (
                      <DropdownMenuItem
                        onClick={() => handleStartEditing(item.id)}
                        disabled={isPending}
                        className="cursor-pointer gap-2 text-primary"
                      >
                        <Sparkles className="size-3.5" />
                        <span>{tBookings("btnStartEditing")}</span>
                      </DropdownMenuItem>
                    )}
                  {item.sessionStatusKey === "filterEditing" && (
                    <DropdownMenuItem
                      onClick={() => openCompleteDialog(item)}
                      disabled={isPending}
                      className="cursor-pointer gap-2 text-emerald-600 dark:text-emerald-400"
                    >
                      <CheckCircle2 className="size-3.5" />
                      <span>{tBookings("btnMarkCompleted")}</span>
                    </DropdownMenuItem>
                  )}
                  {item.sessionStatusKey === "filterCompleted" && (
                    <DropdownMenuItem
                      onClick={() => openCompleteDialog(item)}
                      disabled={isPending}
                      className="cursor-pointer gap-2 text-primary"
                    >
                      <FolderOpen className="size-3.5" />
                      <span>{tBookings("btnEditGdriveLink")}</span>
                    </DropdownMenuItem>
                  )}
                  {item.sessionStatusKey !== "filterCancelled" && (
                    <DropdownMenuItem
                      onClick={() => setBookingToReject(item)}
                      disabled={isPending}
                      className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                    >
                      <Ban className="size-3.5" />
                      <span>{tBookings("btnReject")}</span>
                    </DropdownMenuItem>
                  )}
                  {deletable && (
                    <DropdownMenuItem
                      onClick={() => openDeleteDialog([item])}
                      disabled={isPending}
                      className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                    >
                      <Trash2 className="size-3.5" />
                      <span>{tBookings("btnDeleteHistory")}</span>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            );

            return (
              <>
                <div className="md:hidden space-y-3">
                  {regularBookings.length === 0 ? (
                    <div className="text-center py-8 text-xs text-muted-foreground">
                      {tBookings("totalRecorded", { count: 0 })}
                    </div>
                  ) : (
                    regularBookings.map((item) => {
                      const deletable = isRecordDeletable(item);
                      const isChecked = deletable && selectedDeleteSet.has(item.id);
                      return (
                        <div
                          key={item.id}
                          className={`rounded-lg border p-3.5 space-y-3 ${isChecked ? "bg-muted/30 border-primary/40" : "bg-background/60"}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5 min-w-0">
                              <Checkbox
                                checked={isChecked}
                                disabled={!deletable || isPending}
                                aria-label={tBookings("selectBookingRow", { code: item.id })}
                                onCheckedChange={(checked) =>
                                  handleToggleDeleteSelection(item.id, Boolean(checked))
                                }
                                className="mt-0.5"
                              />
                              <div className="min-w-0 space-y-0.5">
                                <div className="font-mono text-xs font-semibold text-primary">
                                  {renderCopyableBookingId(item.id)}
                                </div>
                                <p className="font-medium text-sm text-foreground truncate">
                                  {item.client}
                                </p>
                              </div>
                            </div>
                            {renderBookingActionsMenu(item, deletable, "h-9 w-9 p-0 shrink-0")}
                          </div>

                          <div className="grid grid-cols-2 gap-2 rounded-md bg-muted/40 p-2.5 text-xs">
                            <div className="min-w-0">
                              <p className="text-[10px] text-muted-foreground">
                                {tBookings("thPackage")}
                              </p>
                              <p className="font-medium truncate">{item.pkg}</p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] text-muted-foreground">
                                {tBookings("thTotal")}
                              </p>
                              <p className="font-mono font-semibold">{item.total}</p>
                            </div>
                            <div className="flex items-center gap-1 text-muted-foreground min-w-0">
                              <Calendar className="size-3 shrink-0" />
                              <span className="truncate">{item.date}</span>
                            </div>
                            <div className="flex items-center justify-end gap-1 font-mono text-muted-foreground min-w-0">
                              <Phone className="size-3 shrink-0" />
                              <span className="truncate">{item.phone}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant={item.paymentVariant} className="text-[11px]">
                                {tBookings(item.paymentStatusKey)}
                              </Badge>
                              <Badge variant={item.sessionVariant} className="text-[11px]">
                                {tBookings(item.sessionStatusKey)}
                              </Badge>
                            </div>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-9 text-xs gap-1"
                              onClick={() => setSelectedBooking(item)}
                            >
                              <Eye className="size-3.5" />
                              <span>{tBookings("btnShowDetails")}</span>
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-10">
                          <Checkbox
                            checked={
                              allVisibleDeletableSelected
                                ? true
                                : selectedVisibleCount > 0
                                  ? "indeterminate"
                                  : false
                            }
                            disabled={visibleDeletableBookings.length === 0 || isPending}
                            aria-label={tBookings("selectAllDeletable")}
                            onCheckedChange={(checked) => {
                              const visibleIds = visibleDeletableBookings.map((b) => b.id);
                              if (checked) {
                                setSelectedDeleteCodes((prev) => [
                                  ...new Set([...prev, ...visibleIds]),
                                ]);
                              } else {
                                const visibleSet = new Set(visibleIds);
                                setSelectedDeleteCodes((prev) =>
                                  prev.filter((id) => !visibleSet.has(id)),
                                );
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>{tBookings("thBookingId")}</TableHead>
                        <TableHead>{tBookings("thClientName")}</TableHead>
                        <TableHead>{tBookings("thPhone")}</TableHead>
                        <TableHead>{tBookings("thDate")}</TableHead>
                        <TableHead>{tBookings("thPackage")}</TableHead>
                        <TableHead>{tBookings("thTotal")}</TableHead>
                        <TableHead>{tBookings("thPayment")}</TableHead>
                        <TableHead>{tBookings("thSession")}</TableHead>
                        <TableHead className="text-right">{tBookings("thAction")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {regularBookings.length === 0 ? (
                        <TableRow>
                          <TableCell
                            colSpan={10}
                            className="text-center py-8 text-xs text-muted-foreground"
                          >
                            {tBookings("totalRecorded", { count: 0 })}
                          </TableCell>
                        </TableRow>
                      ) : (
                        regularBookings.map((item) => {
                          const deletable = isRecordDeletable(item);
                          const isChecked = deletable && selectedDeleteSet.has(item.id);

                          return (
                            <TableRow
                              key={item.id}
                              className={isChecked ? "bg-muted/30" : undefined}
                            >
                              <TableCell>
                                <Checkbox
                                  checked={isChecked}
                                  disabled={!deletable || isPending}
                                  aria-label={tBookings("selectBookingRow", { code: item.id })}
                                  onCheckedChange={(checked) =>
                                    handleToggleDeleteSelection(item.id, Boolean(checked))
                                  }
                                />
                              </TableCell>
                              <TableCell className="font-mono text-xs font-semibold text-primary">
                                {renderCopyableBookingId(item.id)}
                              </TableCell>
                              <TableCell className="font-medium text-foreground">
                                {item.client}
                              </TableCell>
                              <TableCell className="font-mono text-xs text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Phone className="size-3 text-muted-foreground" />
                                  <span>{item.phone}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs text-muted-foreground">
                                <div className="flex items-center gap-1">
                                  <Calendar className="size-3 text-muted-foreground" />
                                  <span>{item.date}</span>
                                </div>
                              </TableCell>
                              <TableCell className="text-xs font-medium">{item.pkg}</TableCell>
                              <TableCell className="font-mono text-xs font-medium">
                                {item.total}
                              </TableCell>
                              <TableCell>
                                <Badge variant={item.paymentVariant} className="text-[11px]">
                                  {tBookings(item.paymentStatusKey)}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Badge variant={item.sessionVariant} className="text-[11px]">
                                  {tBookings(item.sessionStatusKey)}
                                </Badge>
                              </TableCell>
                              <TableCell className="text-right">
                                {renderBookingActionsMenu(item, deletable)}
                              </TableCell>
                            </TableRow>
                          );
                        })
                      )}
                    </TableBody>
                  </Table>
                </div>
              </>
            );
          })()}
        </CardContent>
      </Card>

      {/* Complete Order & Google Drive Link Dialog */}
      <Dialog
        open={Boolean(bookingToComplete)}
        onOpenChange={(open) => {
          if (!open) {
            setBookingToComplete(null);
            setGdriveError(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-foreground flex items-center gap-2">
              <FolderOpen className="size-5 text-primary" />
              <span>{tBookings("completeDialogTitle")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs pt-1 leading-relaxed">
              {bookingToComplete &&
                tBookings("completeDialogDesc", {
                  code: bookingToComplete.id,
                  client: bookingToComplete.client,
                })}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Label htmlFor="gdriveUrlInput" className="text-xs font-medium">
              {tBookings("gdriveInputLabel")}
            </Label>
            <Input
              id="gdriveUrlInput"
              type="url"
              value={gdriveUrlInput}
              onChange={(e) => {
                setGdriveUrlInput(e.target.value);
                if (gdriveError) setGdriveError(null);
              }}
              placeholder={tBookings("gdrivePlaceholder")}
              className="h-8 text-xs font-mono"
            />
            {gdriveError ? (
              <p className="text-[11px] font-medium text-destructive">{gdriveError}</p>
            ) : null}
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => {
                setBookingToComplete(null);
                setGdriveError(null);
              }}
              disabled={isPending}
            >
              {tBookings("btnCancelComplete")}
            </Button>
            <Button
              type="button"
              size="sm"
              className="h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white"
              disabled={isPending}
              onClick={() => {
                if (bookingToComplete) {
                  handleMarkCompleted(bookingToComplete.id, gdriveUrlInput);
                }
              }}
            >
              {tBookings("btnConfirmComplete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Confirmation Dialog */}
      <Dialog
        open={Boolean(bookingToReject)}
        onOpenChange={(open) => !open && setBookingToReject(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif text-destructive flex items-center gap-2">
              <Ban className="size-5" />
              <span>{tBookings("rejectDialogTitle")}</span>
            </DialogTitle>
            <DialogDescription className="text-xs pt-1 leading-relaxed">
              {bookingToReject &&
                tBookings("rejectDialogDesc", {
                  code: bookingToReject.id,
                  client: bookingToReject.client,
                })}
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 sm:gap-0 pt-3 border-t">
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              onClick={() => setBookingToReject(null)}
              disabled={isPending}
            >
              {tBookings("btnCancelReject")}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              className="h-8 text-xs font-semibold"
              disabled={isPending}
              onClick={() => {
                if (bookingToReject) {
                  handleRejectBooking(bookingToReject.id);
                  setBookingToReject(null);
                }
              }}
            >
              {tBookings("btnConfirmReject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Permanent Delete / Bulk Remove History Confirmation Dialog */}
      <ConfirmDeleteDialog
        open={Boolean(bookingsPendingDelete)}
        onOpenChange={(open) => {
          if (!open) {
            setBookingsPendingDelete(null);
            setDeleteError(null);
          }
        }}
        title={tBookings("deleteDialogTitle")}
        description={
          bookingsPendingDelete
            ? tBookings("deleteDialogDesc", { count: bookingsPendingDelete.length })
            : ""
        }
        itemLabels={bookingsPendingDelete?.map((b) => b.id) ?? []}
        requireKeyword={deleteDialogRequiresKeyword}
        warningText={deleteDialogRequiresKeyword ? tBookings("deletePaidFullWarning") : null}
        errorMessage={deleteError}
        isPending={isPending}
        confirmLabel={tBookings("btnConfirmDelete")}
        cancelLabel={tBookings("btnCancelDelete")}
        onConfirm={handleConfirmDelete}
      />

      {/* Detailed Booking Information Dialog */}
      <Dialog open={!!selectedBooking} onOpenChange={(open) => !open && setSelectedBooking(null)}>
        <DialogContent className="sm:max-w-2xl md:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center justify-between gap-3 pr-6">
              <DialogTitle className="font-serif text-lg font-semibold flex items-center gap-2">
                <span>{selectedBooking?.id}</span>
                {selectedBooking && (
                  <>
                    <Badge variant={selectedBooking.sessionVariant} className="text-xs">
                      {tBookings(selectedBooking.sessionStatusKey)}
                    </Badge>
                    <Badge variant={selectedBooking.paymentVariant} className="text-xs">
                      {tBookings(selectedBooking.paymentStatusKey)}
                    </Badge>
                  </>
                )}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              {selectedBooking ? tBookings("dialogDetailsDesc", { code: selectedBooking.id }) : ""}
            </DialogDescription>
          </DialogHeader>

          {selectedBooking && (
            <div className="space-y-4 py-2 text-xs">
              {/* Client & Contact Information */}
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="font-medium text-foreground text-xs flex items-center gap-1.5 border-b pb-1.5">
                  <User className="size-3.5 text-primary" />
                  <span>{tBookings("sectionClientInfo")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("thClientName")}
                    </span>
                    <span className="font-medium text-foreground">{selectedBooking.client}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("thPhone")}
                    </span>
                    <div className="flex items-center gap-1">
                      <Phone className="size-3 text-muted-foreground" />
                      <span className="font-mono">{selectedBooking.phone}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelEmail")}
                    </span>
                    <div className="flex items-center gap-1">
                      <Mail className="size-3 text-muted-foreground" />
                      <span>{selectedBooking.email}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Session & Schedule Details */}
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="font-medium text-foreground text-xs flex items-center gap-1.5 border-b pb-1.5">
                  <Calendar className="size-3.5 text-primary" />
                  <span>{tBookings("sectionSessionInfo")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelPackage")}
                    </span>
                    <span className="font-medium text-foreground">{selectedBooking.pkg}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelSchedule")}
                    </span>
                    <div className="flex items-center gap-1">
                      <Clock className="size-3 text-muted-foreground" />
                      <span>{selectedBooking.date}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelLocation")}
                    </span>
                    <div className="flex items-center gap-1">
                      <Building className="size-3 text-muted-foreground" />
                      <span>{selectedBooking.location || selectedBooking.studioRoom}</span>
                    </div>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelCreatedAt")}
                    </span>
                    <span>{selectedBooking.createdAt}</span>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelGdriveDelivery")}
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-1">
                      {selectedBooking.gdriveUrl ? (
                        <a
                          href={selectedBooking.gdriveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="font-mono text-primary hover:underline flex items-center gap-1 break-all"
                        >
                          <FolderOpen className="size-3 shrink-0" />
                          <span>{selectedBooking.gdriveUrl}</span>
                          <ExternalLink className="size-3 shrink-0 opacity-70" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground italic">
                          {tBookings("noGdriveLink")}
                        </span>
                      )}
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1"
                          onClick={() => openCompleteDialog(selectedBooking)}
                        >
                          <FolderOpen className="size-3" />
                          <span>{tBookings("btnEditGdriveLink")}</span>
                        </Button>
                        {selectedBooking.gdriveUrl ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs gap-1 text-emerald-600 dark:text-emerald-400"
                            asChild
                          >
                            <a
                              href={formatGdriveWhatsAppUrl(
                                selectedBooking,
                                selectedBooking.gdriveUrl,
                              )}
                              target="_blank"
                              rel="noreferrer"
                            >
                              <MessageCircle className="size-3" />
                              <span>{tBookings("btnSendGdriveWhatsApp")}</span>
                            </a>
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-muted-foreground block text-[11px]">
                      {tBookings("labelNotes")}
                    </span>
                    <div className="flex items-start gap-1 text-muted-foreground italic mt-0.5">
                      <FileText className="size-3 shrink-0 mt-0.5 text-muted-foreground" />
                      <span>{selectedBooking.notes || tBookings("noSpecialNotes")}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment & Financial Summary */}
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="font-medium text-foreground text-xs flex items-center gap-1.5 border-b pb-1.5">
                  <CreditCard className="size-3.5 text-primary" />
                  <span>{tBookings("sectionFinancialInfo")}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 font-mono text-center">
                  {[
                    { label: tBookings("labelTotal"), value: selectedBooking.total },
                    { label: tBookings("labelDp"), value: selectedBooking.dpAmount },
                    {
                      label: tBookings("labelRemaining"),
                      value: selectedBooking.remainingBalance,
                    },
                  ].map((summaryItem) => (
                    <div
                      key={summaryItem.label}
                      className="flex flex-col items-center justify-between gap-1.5 p-2.5 rounded-md bg-background border"
                    >
                      <span className="text-[11px] text-muted-foreground font-sans leading-tight">
                        {summaryItem.label}
                      </span>
                      <span className="text-sm font-semibold text-foreground tabular-nums">
                        {summaryItem.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            {selectedBooking && (
              <div className="flex items-center gap-2 flex-wrap">
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
                  <Link href={`/invoice/${selectedBooking.id}`} target="_blank">
                    <ExternalLink className="size-3.5" />
                    <span>{tBookings("btnOpenInvoice")}</span>
                  </Link>
                </Button>
                {selectedBooking.paymentStatusKey === "dpPaid" &&
                  selectedBooking.sessionStatusKey !== "filterCancelled" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => handleDownloadAdminDocument(selectedBooking, "balance")}
                    >
                      <Download className="size-3.5" />
                      <span>{tBookings("btnDownloadBalanceInvoice")}</span>
                    </Button>
                  )}
                {selectedBooking.paymentStatusKey === "paidFull" &&
                  selectedBooking.sessionStatusKey !== "filterCancelled" && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 gap-1.5 text-xs"
                      onClick={() => handleDownloadAdminDocument(selectedBooking, "settlement")}
                    >
                      <Receipt className="size-3.5" />
                      <span>{tBookings("btnDownloadSettlementReceipt")}</span>
                    </Button>
                  )}
              </div>
            )}

            <div className="flex items-center gap-2 justify-end flex-wrap">
              {selectedBooking && selectedBooking.paymentStatusKey === "unpaid" && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => handleVerifyDP(selectedBooking.id)}
                  disabled={isPending}
                >
                  <ShieldCheck className="size-3.5 text-primary" />
                  <span>{tBookings("btnVerifyPayment")}</span>
                </Button>
              )}

              {selectedBooking &&
                selectedBooking.paymentStatusKey !== "paidFull" &&
                selectedBooking.sessionStatusKey !== "filterCancelled" && (
                  <Button
                    variant="default"
                    size="sm"
                    className="h-8 gap-1.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={() => handleMarkPaidFull(selectedBooking.id)}
                    disabled={isPending}
                  >
                    <CheckCircle2 className="size-3.5" />
                    <span>{tBookings("btnMarkPaidFull")}</span>
                  </Button>
                )}

              {selectedBooking && (
                <Button variant="outline" size="sm" className="h-8 gap-1.5 text-xs" asChild>
                  <Link
                    href={formatBookingWhatsAppUrl({
                      phone: selectedBooking.phone,
                      code: selectedBooking.id,
                      clientName: selectedBooking.client,
                    })}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="size-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>{tBookings("btnWhatsApp")}</span>
                  </Link>
                </Button>
              )}

              <Button
                variant="secondary"
                size="sm"
                className="h-8 text-xs"
                onClick={() => setSelectedBooking(null)}
              >
                {tBookings("btnClose")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

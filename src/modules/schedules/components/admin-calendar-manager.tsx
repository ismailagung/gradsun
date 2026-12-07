"use client";

import {
  AlertCircle,
  AtSign,
  Calendar as CalendarIcon,
  CalendarPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  ListChecks,
  Lock,
  LockOpen,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Sparkles,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useState, useTransition } from "react";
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
import { Label } from "@/common/components/ui/label";
import { formatIdrPrice } from "@/modules/content/services/package-showcase.service";
import { rejectReservationAction } from "@/modules/reservations/actions/reject-reservation.action";
import { verifyPaymentAction } from "@/modules/reservations/actions/verify-payment.action";
import { createBlackoutDateAction } from "../actions/create-blackout-date.action";
import { deleteBlackoutDateAction } from "../actions/delete-blackout-date.action";
import { unlockBlackoutDatesAction } from "../actions/unlock-blackout-dates.action";
import {
  buildCalendarMonthGrid,
  type CalendarBookingItem,
  findBlackoutForDate,
  groupBookingsByDate,
  groupContiguousDatesToRanges,
} from "../services/admin-calendar.service";
import type { BlackoutDateRecord } from "../use-cases/get-blackout-dates.use-case";
import { type CalendarPackageOption, ManualBookingDialog } from "./manual-booking-dialog";

interface AdminCalendarManagerProps {
  initialBookings: CalendarBookingItem[];
  initialBlackoutDates: BlackoutDateRecord[];
  activePackages: CalendarPackageOption[];
  initialTodayStr: string;
}

function formatLongDate(dateStr: string, locale: string): string {
  const [year = 2026, month = 1, day = 1] = dateStr
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  const loc = locale === "id-ID" ? "id-ID" : "en-US";
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(loc, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatWhatsAppLink(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (!digits.startsWith("62")) {
    digits = `62${digits}`;
  }
  return `https://wa.me/${digits}`;
}

/** Interactive Admin Calendar for monitoring all sessions, blocking holidays, and recording manual bookings. */
export function AdminCalendarManager({
  initialBookings,
  initialBlackoutDates,
  activePackages,
  initialTodayStr,
}: AdminCalendarManagerProps) {
  const t = useTranslations("adminCalendar");
  const locale = useLocale();
  const displayLocale = locale === "id-ID" ? "id-ID" : "en-US";

  const [initialYear = 2026, initialMonth = 1] = initialTodayStr
    .split("-")
    .map((v) => Number.parseInt(v, 10));

  const [bookings, setBookings] = useState<CalendarBookingItem[]>(initialBookings);
  const [blackoutDates, setBlackoutDates] = useState<BlackoutDateRecord[]>(initialBlackoutDates);
  const [viewYear, setViewYear] = useState<number>(initialYear);
  const [viewMonth, setViewMonth] = useState<number>(initialMonth - 1);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(initialTodayStr);

  // Multi-select bulk block mode
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);
  const [multiSelectedDates, setMultiSelectedDates] = useState<string[]>([]);
  const [bulkReason, setBulkReason] = useState("");
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  // Modals
  const [isManualDialogOpen, setIsManualDialogOpen] = useState(false);
  const [isBlockDialogOpen, setIsBlockDialogOpen] = useState(false);
  const [singleBlockReason, setSingleBlockReason] = useState("");
  const [blackoutToUnlock, setBlackoutToUnlock] = useState<BlackoutDateRecord | null>(null);
  const [unlockSingleDateTarget, setUnlockSingleDateTarget] = useState<string | null>(null);
  const [bookingToCancel, setBookingToCancel] = useState<CalendarBookingItem | null>(null);

  // Feedback
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const bookingsByDate = groupBookingsByDate(bookings);
  const calendarCells = buildCalendarMonthGrid(viewYear, viewMonth);

  const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, "0")}`;
  const monthSessionsCount = bookings.filter(
    (b) => b.status !== "CANCELLED" && b.dateStr.startsWith(monthPrefix),
  ).length;

  const selectedDayBookings = bookingsByDate[selectedDateStr] ?? [];
  const selectedBlackout = findBlackoutForDate(selectedDateStr, blackoutDates);
  const multiSelectedBlockedDates = multiSelectedDates.filter((d) =>
    Boolean(findBlackoutForDate(d, blackoutDates)),
  );
  const multiSelectedOpenDates = multiSelectedDates.filter(
    (d) => !findBlackoutForDate(d, blackoutDates),
  );

  const monthHeading = new Date(Date.UTC(viewYear, viewMonth, 1)).toLocaleDateString(
    displayLocale,
    {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    },
  );

  const weekdayLabels = [
    t("daySun"),
    t("dayMon"),
    t("dayTue"),
    t("dayWed"),
    t("dayThu"),
    t("dayFri"),
    t("daySat"),
  ];

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  const showError = (msg: string) => {
    setSuccessMsg(null);
    setErrorMsg(msg);
  };

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleGoToToday = () => {
    setViewYear(initialYear);
    setViewMonth(initialMonth - 1);
    setSelectedDateStr(initialTodayStr);
  };

  const handleDayClick = (dateStr: string, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) {
      const [y = viewYear, m = viewMonth + 1] = dateStr
        .split("-")
        .map((v) => Number.parseInt(v, 10));
      setViewYear(y);
      setViewMonth(m - 1);
    }

    if (isMultiSelectMode) {
      setMultiSelectedDates((prev) =>
        prev.includes(dateStr) ? prev.filter((d) => d !== dateStr) : [...prev, dateStr].sort(),
      );
      return;
    }

    setSelectedDateStr(dateStr);
  };

  const handleToggleMultiSelect = () => {
    setIsMultiSelectMode((prev) => !prev);
    setMultiSelectedDates([]);
    setBulkReason("");
  };

  const handleBulkBlock = async () => {
    if (multiSelectedOpenDates.length === 0 || !bulkReason.trim()) {
      showError(t("actionError"));
      return;
    }

    setIsBulkSaving(true);
    setErrorMsg(null);

    try {
      const ranges = groupContiguousDatesToRanges(multiSelectedOpenDates);
      const createdRecords: BlackoutDateRecord[] = [];

      for (const range of ranges) {
        const res = await createBlackoutDateAction({
          studioRoomId: null,
          startDate: new Date(`${range.startDate}T00:00:00.000Z`),
          endDate: new Date(`${range.endDate}T00:00:00.000Z`),
          reason: bulkReason.trim(),
        });
        if (res?.data) {
          createdRecords.push({
            id: res.data.id,
            startDate: new Date(res.data.startDate).toISOString().slice(0, 10),
            endDate: new Date(res.data.endDate).toISOString().slice(0, 10),
            reason: res.data.reason,
          });
        }
      }

      if (createdRecords.length > 0) {
        setBlackoutDates((prev) =>
          [...prev, ...createdRecords].sort((a, b) => a.startDate.localeCompare(b.startDate)),
        );
        setIsMultiSelectMode(false);
        setMultiSelectedDates([]);
        setBulkReason("");
        showSuccess(t("actionSuccessBlocked"));
      } else {
        showError(t("actionError"));
      }
    } catch {
      showError(t("actionError"));
    } finally {
      setIsBulkSaving(false);
    }
  };

  const handleBulkUnlock = async () => {
    if (multiSelectedBlockedDates.length === 0) {
      showError(t("actionError"));
      return;
    }

    setIsBulkSaving(true);
    setErrorMsg(null);

    try {
      const res = await unlockBlackoutDatesAction({ dates: multiSelectedBlockedDates });
      if (res?.data) {
        setBlackoutDates(res.data);
        setIsMultiSelectMode(false);
        setMultiSelectedDates([]);
        setBulkReason("");
        showSuccess(t("actionSuccessUnlocked"));
      } else {
        showError(t("actionError"));
      }
    } catch {
      showError(t("actionError"));
    } finally {
      setIsBulkSaving(false);
    }
  };

  const handleSingleBlockSubmit = () => {
    if (!singleBlockReason.trim()) {
      showError(t("actionError"));
      return;
    }

    startTransition(async () => {
      try {
        const res = await createBlackoutDateAction({
          studioRoomId: null,
          startDate: new Date(`${selectedDateStr}T00:00:00.000Z`),
          endDate: new Date(`${selectedDateStr}T00:00:00.000Z`),
          reason: singleBlockReason.trim(),
        });

        if (res?.data) {
          const created: BlackoutDateRecord = {
            id: res.data.id,
            startDate: new Date(res.data.startDate).toISOString().slice(0, 10),
            endDate: new Date(res.data.endDate).toISOString().slice(0, 10),
            reason: res.data.reason,
          };
          setBlackoutDates((prev) =>
            [...prev, created].sort((a, b) => a.startDate.localeCompare(b.startDate)),
          );
          setIsBlockDialogOpen(false);
          setSingleBlockReason("");
          showSuccess(t("actionSuccessBlocked"));
        } else {
          showError(t("actionError"));
        }
      } catch {
        showError(t("actionError"));
      }
    });
  };

  const handleConfirmUnlockPeriod = () => {
    if (!blackoutToUnlock) return;
    const targetId = blackoutToUnlock.id;

    startTransition(async () => {
      try {
        const res = await deleteBlackoutDateAction({ id: targetId });
        if (res?.data?.deletedId) {
          setBlackoutDates((prev) => prev.filter((item) => item.id !== targetId));
          showSuccess(t("actionSuccessUnlocked"));
        } else {
          showError(t("actionError"));
        }
      } catch {
        showError(t("actionError"));
      } finally {
        setBlackoutToUnlock(null);
        setUnlockSingleDateTarget(null);
      }
    });
  };

  const handleConfirmUnlockSingleDate = () => {
    if (!unlockSingleDateTarget) return;
    const targetDate = unlockSingleDateTarget;

    startTransition(async () => {
      try {
        const res = await unlockBlackoutDatesAction({ dates: [targetDate] });
        if (res?.data) {
          setBlackoutDates(res.data);
          showSuccess(t("actionSuccessUnlocked"));
        } else {
          showError(t("actionError"));
        }
      } catch {
        showError(t("actionError"));
      } finally {
        setBlackoutToUnlock(null);
        setUnlockSingleDateTarget(null);
      }
    });
  };

  const handleApproveDp = (code: string) => {
    startTransition(async () => {
      try {
        await verifyPaymentAction({ code, paymentStatus: "DP_PAID" });
        setBookings((prev) =>
          prev.map((b) =>
            b.code === code ? { ...b, status: "CONFIRMED", paymentStatus: "DP_PAID" } : b,
          ),
        );
        showSuccess(t("actionSuccessApproved"));
      } catch {
        showError(t("actionError"));
      }
    });
  };

  const handleConfirmCancelBooking = () => {
    if (!bookingToCancel) return;
    const targetCode = bookingToCancel.code;

    startTransition(async () => {
      try {
        await rejectReservationAction({ code: targetCode });
        setBookings((prev) =>
          prev.map((b) => (b.code === targetCode ? { ...b, status: "CANCELLED" } : b)),
        );
        showSuccess(t("actionSuccessRejected"));
      } catch {
        showError(t("actionError"));
      } finally {
        setBookingToCancel(null);
      }
    });
  };

  const getStatusLabel = (status: string): string => {
    switch (status) {
      case "PENDING_CONFIRMATION":
        return t("statusPending");
      case "CONFIRMED":
        return t("statusConfirmed");
      case "SHOOTING_COMPLETED":
        return t("statusShootingDone");
      case "EDITING":
        return t("statusEditing");
      case "COMPLETED":
        return t("statusCompleted");
      default:
        return status;
    }
  };

  const getPaymentLabel = (paymentStatus: string): string => {
    switch (paymentStatus) {
      case "PAID_FULL":
        return t("paymentPaidFull");
      case "DP_PAID":
        return t("paymentDpPaid");
      default:
        return t("paymentUnpaid");
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-4">
        <div>
          <h1 className="font-serif text-2xl font-semibold tracking-tight lg:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground font-sans">{t("subtitle")}</p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="outline" className="h-7 px-3 gap-1.5 text-xs font-medium">
            <CalendarIcon className="size-3.5 text-primary" />
            <span>{`${t("kpiMonthSessions")}: ${monthSessionsCount}`}</span>
          </Badge>
          <Badge variant="outline" className="h-7 px-3 gap-1.5 text-xs font-medium">
            <Lock className="size-3.5 text-destructive" />
            <span>{`${t("kpiBlockedPeriods")}: ${blackoutDates.length}`}</span>
          </Badge>
        </div>
      </div>

      {/* Feedback Notifications */}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-600 dark:text-emerald-400">
          <Check className="size-4 shrink-0 text-emerald-500" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-xs text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT: Monthly Calendar Grid (8 cols) */}
        <Card className="xl:col-span-8 bg-card shadow-xs">
          <CardHeader className="pb-4 border-b">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <CardTitle className="font-serif text-lg sm:text-xl font-semibold capitalize">
                  {monthHeading}
                </CardTitle>
                <Button
                  type="button"
                  variant={isMultiSelectMode ? "default" : "outline"}
                  size="sm"
                  className="h-8 text-xs gap-1.5"
                  onClick={handleToggleMultiSelect}
                >
                  <ListChecks className="size-3.5" />
                  <span>{isMultiSelectMode ? t("btnMultiSelectActive") : t("btnMultiSelect")}</span>
                </Button>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  aria-label={t("btnPrevMonth")}
                  onClick={handlePrevMonth}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 px-3 text-xs"
                  onClick={handleGoToToday}
                >
                  {t("btnToday")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 w-8 p-0"
                  aria-label={t("btnNextMonth")}
                  onClick={handleNextMonth}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="pt-4 space-y-4">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5 text-center">
              {weekdayLabels.map((label, idx) => (
                <div
                  key={label}
                  className={`py-1.5 text-[10px] sm:text-[11px] font-semibold tracking-wider ${
                    idx === 0 ? "text-destructive" : "text-muted-foreground"
                  }`}
                >
                  {label}
                </div>
              ))}
            </div>

            {/* Calendar Day Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
              {calendarCells.map((cell) => {
                const dayBookings = bookingsByDate[cell.dateStr] ?? [];
                const blackout = findBlackoutForDate(cell.dateStr, blackoutDates);
                const isSelectedSingle = !isMultiSelectMode && selectedDateStr === cell.dateStr;
                const isMultiSelected =
                  isMultiSelectMode && multiSelectedDates.includes(cell.dateStr);
                const isToday = cell.dateStr === initialTodayStr;

                const hasPending = dayBookings.some((b) => b.status === "PENDING_CONFIRMATION");
                const hasConfirmed = dayBookings.some((b) => b.status !== "PENDING_CONFIRMATION");
                const hasManual = dayBookings.some((b) => b.isManual);

                return (
                  <Button
                    key={cell.dateStr}
                    type="button"
                    variant="ghost"
                    onClick={() => handleDayClick(cell.dateStr, cell.isCurrentMonth)}
                    className={`h-14 sm:h-20 md:h-24 w-full flex flex-col items-start justify-between p-1 sm:p-2 rounded-lg sm:rounded-xl border text-left transition-all overflow-hidden ${
                      isSelectedSingle
                        ? "bg-foreground text-background border-foreground hover:bg-foreground/90 hover:text-background shadow-sm"
                        : isMultiSelected
                          ? "bg-primary/15 border-primary text-foreground ring-1 ring-primary hover:bg-primary/20"
                          : blackout
                            ? "bg-destructive/5 border-destructive/30 hover:bg-destructive/10"
                            : cell.isCurrentMonth
                              ? "bg-background border-border hover:border-primary/40 hover:bg-muted/30"
                              : "bg-muted/20 border-border/50 text-muted-foreground/50 hover:bg-muted/40"
                    }`}
                  >
                    {/* Top row: Day number + indicator dots */}
                    <div className="w-full flex items-center justify-between gap-1">
                      <span
                        className={`text-xs sm:text-sm font-medium leading-none ${
                          isSelectedSingle
                            ? "font-bold text-background"
                            : cell.dayOfWeek === 0 && cell.isCurrentMonth
                              ? "text-destructive font-semibold"
                              : isToday
                                ? "text-primary font-bold underline underline-offset-4"
                                : ""
                        }`}
                      >
                        {cell.dayNumber}
                      </span>

                      <div className="flex flex-wrap items-center justify-end gap-0.5 sm:gap-1">
                        {hasPending && (
                          <span className="size-1.5 rounded-full bg-amber-500 shrink-0" />
                        )}
                        {hasConfirmed && (
                          <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                        )}
                        {hasManual && (
                          <span className="size-1.5 rounded-full bg-sky-500 shrink-0" />
                        )}
                        {blackout && (
                          <Lock
                            className={`size-3 shrink-0 ${
                              isSelectedSingle ? "text-background/80" : "text-destructive"
                            }`}
                          />
                        )}
                      </div>
                    </div>

                    {/* Bottom row: Session count or Blocked badge */}
                    <div className="w-full">
                      {blackout ? (
                        <span
                          className={`hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-medium truncate max-w-full ${
                            isSelectedSingle
                              ? "bg-background/20 text-background"
                              : "bg-destructive/15 text-destructive"
                          }`}
                        >
                          {t("blockedBadge")}
                        </span>
                      ) : dayBookings.length > 0 ? (
                        <>
                          <span
                            className={`sm:hidden inline-flex items-center rounded px-1 py-0.5 text-[9px] font-bold leading-none ${
                              isSelectedSingle
                                ? "bg-background/20 text-background"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            {dayBookings.length}
                          </span>
                          <span
                            className={`hidden sm:inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-semibold truncate max-w-full ${
                              isSelectedSingle
                                ? "bg-background/20 text-background"
                                : "bg-primary/10 text-primary"
                            }`}
                          >
                            {dayBookings.length === 1
                              ? t("singleSessionCount")
                              : t("sessionsCount", { count: dayBookings.length })}
                          </span>
                        </>
                      ) : null}
                    </div>
                  </Button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="pt-3 border-t border-border flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs border border-border bg-background" />
                <span>{t("legendAvailable")}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-amber-500" />
                <span>{t("legendPending")}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-emerald-500" />
                <span>{t("legendConfirmed")}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-sky-500" />
                <span>{t("legendManual")}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="size-2.5 rounded-xs border border-destructive/40 bg-destructive/15" />
                <span>{t("legendBlocked")}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* RIGHT: Selected Date Monitoring & Actions (4 cols) */}
        <div className="xl:col-span-4 space-y-4">
          {isMultiSelectMode ? (
            /* Multi-Select Bulk Block Panel */
            <Card className="bg-card shadow-xs border-primary/40">
              <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="font-serif text-base font-semibold">
                    {t("multiSelectTitle")}
                  </CardTitle>
                  <Badge variant="secondary" className="text-[11px] font-mono">
                    {t("multiSelectCount", { count: multiSelectedDates.length })}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {t("multiSelectHint")}
                </p>

                {multiSelectedDates.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                    {t("multiSelectEmpty")}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {multiSelectedDates.map((d) => {
                      const isBlocked = Boolean(findBlackoutForDate(d, blackoutDates));
                      return (
                        <Badge
                          key={d}
                          variant="outline"
                          className={`gap-1 font-mono text-[11px] pr-1 ${
                            isBlocked
                              ? "border-destructive/40 bg-destructive/10 text-destructive"
                              : ""
                          }`}
                        >
                          {isBlocked && <Lock className="size-2.5 shrink-0" />}
                          <span>{d}</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-4 w-4 p-0 hover:bg-transparent"
                            onClick={() =>
                              setMultiSelectedDates((prev) => prev.filter((item) => item !== d))
                            }
                          >
                            <X className="size-3" />
                          </Button>
                        </Badge>
                      );
                    })}
                  </div>
                )}

                <div className="space-y-1.5">
                  <Label htmlFor="bulk-block-reason" className="text-xs font-medium">
                    {t("labelBlockReason")}
                  </Label>
                  <Input
                    id="bulk-block-reason"
                    className="h-8 text-xs"
                    value={bulkReason}
                    onChange={(e) => setBulkReason(e.target.value)}
                    placeholder={t("placeholderBlockReason")}
                  />
                </div>

                <div className="flex flex-col gap-2 pt-2 border-t">
                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setMultiSelectedDates([])}
                      disabled={multiSelectedDates.length === 0 || isBulkSaving}
                    >
                      {t("btnClearSelection")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      className="h-8 text-xs gap-1.5"
                      disabled={
                        multiSelectedOpenDates.length === 0 || !bulkReason.trim() || isBulkSaving
                      }
                      onClick={handleBulkBlock}
                    >
                      <Lock className="size-3.5" />
                      <span>{isBulkSaving ? t("btnLockingDates") : t("btnLockSelectedDates")}</span>
                    </Button>
                  </div>

                  {multiSelectedBlockedDates.length > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 w-full text-xs gap-1.5 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                      disabled={isBulkSaving}
                      onClick={handleBulkUnlock}
                    >
                      <LockOpen className="size-3.5" />
                      <span>
                        {isBulkSaving
                          ? t("btnUnlockingDates")
                          : t("btnUnlockSelectedDates", {
                              count: multiSelectedBlockedDates.length,
                            })}
                      </span>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ) : (
            /* Selected Date Panel */
            <Card className="bg-card shadow-xs">
              <CardHeader className="pb-3 border-b">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <CalendarIcon className="size-3.5 text-primary" />
                    <span className="font-medium uppercase tracking-wider">
                      {t("selectedDateTitle")}
                    </span>
                  </div>
                  <CardTitle className="font-serif text-lg font-semibold capitalize">
                    {formatLongDate(selectedDateStr, displayLocale)}
                  </CardTitle>
                </div>

                <div className="flex items-center gap-2 pt-3 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 text-xs gap-1.5 flex-1"
                    disabled={Boolean(selectedBlackout) || activePackages.length === 0}
                    onClick={() => setIsManualDialogOpen(true)}
                  >
                    <CalendarPlus className="size-3.5" />
                    <span>{t("btnCreateManual")}</span>
                  </Button>

                  {selectedBlackout ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs gap-1.5 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                      onClick={() => {
                        setBlackoutToUnlock(selectedBlackout);
                        setUnlockSingleDateTarget(selectedDateStr);
                      }}
                    >
                      <LockOpen className="size-3.5" />
                      <span>{t("btnUnlockDate")}</span>
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10"
                      onClick={() => {
                        setSingleBlockReason("");
                        setIsBlockDialogOpen(true);
                      }}
                    >
                      <Lock className="size-3.5" />
                      <span>{t("btnBlockDate")}</span>
                    </Button>
                  )}
                </div>
              </CardHeader>

              <CardContent className="pt-4 space-y-4">
                {selectedBlackout && (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-destructive">
                      <Lock className="size-3.5" />
                      <span>{t("blockedNoticeTitle")}</span>
                    </div>
                    <p className="text-xs text-foreground font-medium">{selectedBlackout.reason}</p>
                    <p className="text-[11px] font-mono text-muted-foreground">
                      {t("blockedNoticePeriod", {
                        period:
                          selectedBlackout.startDate === selectedBlackout.endDate
                            ? selectedBlackout.startDate
                            : `${selectedBlackout.startDate} – ${selectedBlackout.endDate}`,
                      })}
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">
                    {t("sessionsSummary", { count: selectedDayBookings.length })}
                  </span>
                  <Button variant="link" size="sm" asChild className="h-auto p-0 text-xs gap-1">
                    <Link href="/admin/bookings">
                      <span>{t("btnOpenBookings")}</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  </Button>
                </div>

                {selectedDayBookings.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    {t("emptyDateSessions")}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedDayBookings.map((booking) => {
                      const isPendingDp =
                        booking.status === "PENDING_CONFIRMATION" ||
                        booking.paymentStatus === "UNPAID";

                      return (
                        <div
                          key={booking.id}
                          className="rounded-2xl border border-border bg-background p-4 space-y-3 shadow-2xs"
                        >
                          {/* Top row: Time & Badges */}
                          <div className="flex items-start justify-between gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-foreground">
                              <Clock className="size-3.5 text-primary" />
                              <span>{`${booking.startTime} - ${booking.endTime} WIB`}</span>
                            </div>

                            <div className="flex items-center gap-1.5 flex-wrap">
                              {booking.isManual && (
                                <Badge
                                  variant="outline"
                                  className="text-[10px] px-1.5 py-0 border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-400"
                                >
                                  {t("badgeManual")}
                                </Badge>
                              )}
                              <Badge
                                variant={
                                  booking.status === "PENDING_CONFIRMATION" ? "outline" : "default"
                                }
                                className="text-[10px] px-1.5 py-0"
                              >
                                {getStatusLabel(booking.status)}
                              </Badge>
                              <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                                {getPaymentLabel(booking.paymentStatus)}
                              </Badge>
                            </div>
                          </div>

                          {/* Client Info */}
                          <div className="space-y-1.5 pt-2 border-t border-border/60 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-semibold text-foreground">
                                <User className="size-3.5 text-muted-foreground" />
                                <span>{booking.clientName}</span>
                              </span>
                              <span className="font-mono text-[11px] text-muted-foreground">
                                {booking.code}
                              </span>
                            </div>

                            {booking.clientEmail && (
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <Mail className="size-3.5 shrink-0" />
                                <span className="truncate">{booking.clientEmail}</span>
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-2 text-muted-foreground">
                              <span className="flex items-center gap-1.5 font-mono">
                                <Phone className="size-3.5 shrink-0" />
                                <span>{booking.clientPhone}</span>
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                asChild
                                className="h-6 px-2 text-[11px] text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1"
                              >
                                <a
                                  href={formatWhatsAppLink(booking.clientPhone)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                >
                                  <MessageCircle className="size-3" />
                                  <span>{t("whatsappChatCta")}</span>
                                </a>
                              </Button>
                            </div>

                            {booking.instagramHandle && (
                              <div className="flex items-center gap-1.5 text-muted-foreground">
                                <AtSign className="size-3.5 shrink-0" />
                                <span>{booking.instagramHandle}</span>
                              </div>
                            )}
                          </div>

                          {/* Package & Location */}
                          <div className="rounded-lg bg-muted/40 p-2.5 space-y-1 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="flex items-center gap-1.5 font-serif font-semibold text-foreground">
                                <Sparkles className="size-3 text-primary" />
                                <span>{booking.packageTitle}</span>
                              </span>
                              <span className="font-mono font-semibold text-primary">
                                {formatIdrPrice(booking.grandTotal)}
                              </span>
                            </div>
                            {booking.campusName && (
                              <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                                <MapPin className="size-3 shrink-0" />
                                <span>{booking.campusName}</span>
                              </div>
                            )}
                          </div>

                          {/* Quick Approve / Cancel Actions */}
                          {isPendingDp && (
                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <Button
                                type="button"
                                size="sm"
                                className="h-8 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                disabled={isPending}
                                onClick={() => handleApproveDp(booking.code)}
                              >
                                <Check className="size-3.5" />
                                <span>{t("btnApproveDp")}</span>
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs gap-1 border-destructive/40 text-destructive hover:bg-destructive/10"
                                disabled={isPending}
                                onClick={() => setBookingToCancel(booking)}
                              >
                                <X className="size-3.5" />
                                <span>{t("btnReject")}</span>
                              </Button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* All Blocked Periods Card */}
          <Card className="bg-card shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="font-serif text-sm font-semibold flex items-center gap-2">
                  <Lock className="size-3.5 text-destructive" />
                  <span>{t("blockedPeriodsTitle")}</span>
                </CardTitle>
                <Badge variant="outline" className="text-[10px] font-mono">
                  {blackoutDates.length}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="pt-3">
              {blackoutDates.length === 0 ? (
                <p className="text-xs text-muted-foreground text-center py-3">
                  {t("blockedPeriodsEmpty")}
                </p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {blackoutDates.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 p-2.5 text-xs"
                    >
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-auto p-0 flex-1 flex flex-col items-start text-left hover:bg-transparent min-w-0"
                        onClick={() => {
                          const [y = viewYear, m = viewMonth + 1] = item.startDate
                            .split("-")
                            .map((v) => Number.parseInt(v, 10));
                          setViewYear(y);
                          setViewMonth(m - 1);
                          setIsMultiSelectMode(false);
                          setSelectedDateStr(item.startDate);
                        }}
                      >
                        <span className="font-mono font-semibold text-foreground truncate max-w-full">
                          {item.startDate === item.endDate
                            ? item.startDate
                            : `${item.startDate} – ${item.endDate}`}
                        </span>
                        <span className="text-[11px] text-muted-foreground truncate max-w-full">
                          {item.reason}
                        </span>
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 px-2 text-[11px] shrink-0 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10 gap-1"
                        onClick={() => {
                          setBlackoutToUnlock(item);
                          setUnlockSingleDateTarget(null);
                        }}
                      >
                        <LockOpen className="size-3" />
                        <span>{t("btnUnlockPeriodShort")}</span>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create Manual Booking Dialog */}
      <ManualBookingDialog
        open={isManualDialogOpen}
        onOpenChange={setIsManualDialogOpen}
        sessionDate={selectedDateStr}
        packages={activePackages}
        onCreated={(created) => {
          setBookings((prev) => [...prev, created]);
          showSuccess(t("manualCreatedSuccess"));
        }}
      />

      {/* Block Single Date Dialog */}
      <Dialog open={isBlockDialogOpen} onOpenChange={setIsBlockDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">{t("dialogBlockTitle")}</DialogTitle>
            <DialogDescription className="text-xs">
              {`${formatLongDate(selectedDateStr, displayLocale)} — ${t("dialogBlockDesc")}`}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="single-block-reason" className="text-xs font-medium">
              {t("labelBlockReason")}
            </Label>
            <Input
              id="single-block-reason"
              className="h-8 text-xs"
              value={singleBlockReason}
              onChange={(e) => setSingleBlockReason(e.target.value)}
              placeholder={t("placeholderBlockReason")}
            />
          </div>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={isPending}
              onClick={() => setIsBlockDialogOpen(false)}
            >
              {t("btnCancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 text-xs"
              disabled={isPending || !singleBlockReason.trim()}
              onClick={handleSingleBlockSubmit}
            >
              {t("btnConfirmBlock")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Unlock Blackout Dialog */}
      <Dialog
        open={Boolean(blackoutToUnlock)}
        onOpenChange={(open) => {
          if (!open) {
            setBlackoutToUnlock(null);
            setUnlockSingleDateTarget(null);
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">{t("dialogUnlockTitle")}</DialogTitle>
            <DialogDescription className="text-xs">
              {blackoutToUnlock &&
              unlockSingleDateTarget &&
              blackoutToUnlock.startDate !== blackoutToUnlock.endDate
                ? t("dialogUnlockSingleChoiceDesc", {
                    period: `${blackoutToUnlock.startDate} – ${blackoutToUnlock.endDate}`,
                    date: unlockSingleDateTarget,
                  })
                : t("dialogUnlockDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2 flex-wrap">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={isPending}
              onClick={() => {
                setBlackoutToUnlock(null);
                setUnlockSingleDateTarget(null);
              }}
            >
              {t("btnCancel")}
            </Button>
            {blackoutToUnlock &&
            unlockSingleDateTarget &&
            blackoutToUnlock.startDate !== blackoutToUnlock.endDate ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 text-xs border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
                  disabled={isPending}
                  onClick={handleConfirmUnlockSingleDate}
                >
                  {t("btnUnlockOnlyThisDate", { date: unlockSingleDateTarget })}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="h-8 text-xs"
                  disabled={isPending}
                  onClick={handleConfirmUnlockPeriod}
                >
                  {t("btnUnlockEntirePeriod")}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                size="sm"
                className="h-8 text-xs"
                disabled={isPending}
                onClick={handleConfirmUnlockPeriod}
              >
                {t("btnConfirmUnlock")}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Reservation Dialog */}
      <Dialog
        open={Boolean(bookingToCancel)}
        onOpenChange={(open) => !open && setBookingToCancel(null)}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">{t("dialogRejectTitle")}</DialogTitle>
            <DialogDescription className="text-xs">{t("dialogRejectDesc")}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={isPending}
              onClick={() => setBookingToCancel(null)}
            >
              {t("btnCancel")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 text-xs"
              disabled={isPending}
              onClick={handleConfirmCancelBooking}
            >
              {t("btnConfirmReject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

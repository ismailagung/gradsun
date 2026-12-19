"use client";

import { cn } from "cn";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar as CalendarIcon,
  Clock,
  FileText,
  Loader2,
  MapPin,
  Sparkles,
  User,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Calendar } from "@/common/components/ui/calendar";
import { Card } from "@/common/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/common/components/ui/dialog";
import { Input } from "@/common/components/ui/input";
import { PackageShowcaseCard } from "@/modules/content/components/package-showcase-card";
import { createReservationAction } from "@/modules/reservations/actions/create-reservation.action";
import { getOccupiedSlotsAction } from "@/modules/reservations/actions/get-occupied-slots.action";
import { BookingConfirmationDialog } from "@/modules/reservations/components/booking-confirmation-dialog";
import {
  BookingTermsDialog,
  type BookingTermsDialogLabels,
} from "@/modules/reservations/components/booking-terms-dialog";
import {
  TimePickerControl,
  type TimePickerControlLabels,
} from "@/modules/reservations/components/time-picker-control";
import {
  type BlackoutWindow,
  findFirstAvailableStartTime,
  findNextAvailableDateStr,
  isDateBlackedOut,
  isMinuteWithinOperatingHours,
} from "@/modules/reservations/services/slot-calculator.service";
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";

export interface PackageTierItem {
  id: string;
  title: string;
  description?: string;
  thumbnailUrl?: string;
  price: string;
  dpPrice: string;
  duration: string;
  durationMinutes: number;
  scope: string;
  feats: string[];
  iconType: "single" | "sparkles" | "group";
}

export interface PackagesBookingFlowLabels {
  step1Title: string;
  step2Title: string;
  step3Title: string;
  viewDetails: string;
  selectPackageCta: string;
  selectedPackageCta: string;
  monthYearSelector: string;
  dayMo: string;
  dayTu: string;
  dayWe: string;
  dayTh: string;
  dayFr: string;
  daySa: string;
  daySu: string;
  selectedDateTitle: string;
  selectedDateSubtitle: string;
  operatingHoursBadge: string;
  timePickerTitle: string;
  timePickerSubtitle: string;
  bookedSlotsTitle: string;
  bookedSlotsCount: string;
  bookedClient1Name: string;
  bookedClient1Time: string;
  bookedClient2Name: string;
  bookedClient2Time: string;
  bookedBadge: string;
  fullNameLabel: string;
  fullNamePlaceholder: string;
  phoneLabel: string;
  phonePlaceholder: string;
  instagramLabel: string;
  instagramPlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  locationLabel: string;
  locationPlaceholder: string;
  notesLabel: string;
  notesPlaceholder: string;
  trackingNotice: string;
  orderSummaryTitle: string;
  basePriceLabel: string;
  totalLabel: string;
  dpAmountLabel: string;
  dpNotice: string;
  summaryClientTitle: string;
  summaryClientEmpty: string;
  summaryNameLabel: string;
  summaryContactLabel: string;
  summaryIgLabel: string;
  summaryLocationLabel: string;
  summaryNotesLabel: string;
  timePickerLabels: TimePickerControlLabels;
  dialogLabels: {
    bookNowCta: string;
    orderSentTitle: string;
    orderSentSubtitle: string;
    orderSentDesc: string;
    orderRecapPackage: string;
    orderRecapSchedule: string;
    orderRecapClient: string;
    orderRecapLocation: string;
    orderRecapNotes: string;
    preliminaryInvoiceTitle: string;
    preliminaryInvoiceDesc: string;
    downloadInvoiceCta: string;
    finishCta: string;
    trackOrderCta?: string;
    confirmWhatsappCta?: string;
    confirmWhatsappTemplate?: string;
    copyCode?: string;
    copiedCode?: string;
    dpPercent?: number;
  };
  termsDialogLabels?: BookingTermsDialogLabels;
}

interface PackagesBookingFlowProps {
  packages: PackageTierItem[];
  labels: PackagesBookingFlowLabels;
  generalSettings?: GeneralSettings;
  initialOccupiedSlots?: { startTime: string; endTime: string; status?: string }[];
  initialPackageId?: string;
  blackoutDates?: BlackoutWindow[];
  initialDateStr?: string;
}

function parseTimeToMinutes(timeStr: string): number {
  const [h = "0", m = "0"] = timeStr.split(":");
  return Number.parseInt(h, 10) * 60 + Number.parseInt(m, 10);
}

function checkTimeConflict(
  proposedStart: string,
  durationMinutes: number,
  slots: { startTime: string; endTime: string }[],
): boolean {
  if (!slots || slots.length === 0) return false;
  const startMin = parseTimeToMinutes(proposedStart);
  const endMin = startMin + durationMinutes;

  return slots.some((slot) => {
    const sStart = parseTimeToMinutes(slot.startTime);
    const sEnd = parseTimeToMinutes(slot.endTime);
    return Math.max(startMin, sStart) < Math.min(endMin, sEnd);
  });
}

export function PackagesBookingFlow({
  packages,
  labels,
  generalSettings,
  initialOccupiedSlots = [],
  initialPackageId,
  blackoutDates = [],
  initialDateStr,
}: PackagesBookingFlowProps) {
  const tPage = useTranslations("packagesPage");
  const locale = useLocale();
  const displayLocale = locale === "id-ID" ? "id-ID" : "en-US";
  const matchedInitialPkg = initialPackageId
    ? packages.find((p) => p.id === initialPackageId)
    : undefined;
  const matchedInitialPkgId = matchedInitialPkg?.id;
  const [selectedPkgId, setSelectedPkgId] = useState<string | null>(matchedInitialPkgId ?? null);
  const [isBookingDialogOpen, setIsBookingDialogOpen] = useState(false);
  const [bookingStep, setBookingStep] = useState<1 | 2>(1);
  const initialSelectedPackage =
    packages.find((p) => p.id === (matchedInitialPkgId || packages[0]?.id)) || packages[0];
  const [selectedTime, setSelectedTime] = useState<string>(() =>
    findFirstAvailableStartTime(
      generalSettings?.orders.operatingHoursStart,
      generalSettings?.orders.operatingHoursEnd,
      initialSelectedPackage?.durationMinutes || 60,
      initialOccupiedSlots,
      "16:30",
    ),
  );
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    if (initialDateStr) {
      const [y = 2026, m = 1, d = 1] = initialDateStr.split("-").map((v) => Number.parseInt(v, 10));
      return new Date(y, m - 1, d);
    }
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const tomorrowStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const openDateStr = findNextAvailableDateStr(tomorrowStr, blackoutDates);
    const [y = d.getFullYear(), m = d.getMonth() + 1, day = d.getDate()] = openDateStr
      .split("-")
      .map((v) => Number.parseInt(v, 10));
    return new Date(y, m - 1, day);
  });
  const [occupiedSlots, setOccupiedSlots] =
    useState<
      {
        startTime: string;
        endTime: string;
        status?: string;
      }[]
    >(initialOccupiedSlots);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [instagram, setInstagram] = useState("");
  const [email, setEmail] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");

  const formatLocalDate = (d: Date) => {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const selectedDateStr = formatLocalDate(selectedDate);

  const selectedDateFormatted = selectedDate.toLocaleDateString(displayLocale, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const dynamicSummarySlotBadge = `${selectedDate.toLocaleDateString(displayLocale, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })} • ${selectedTime} WIB`;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isTermsDialogOpen, setIsTermsDialogOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [confirmedBookingCode, setConfirmedBookingCode] = useState<string>("");

  useEffect(() => {
    if (matchedInitialPkgId) {
      setSelectedPkgId(matchedInitialPkgId);
      setBookingStep(1);
      setIsBookingDialogOpen(true);
    }
  }, [matchedInitialPkgId]);

  const selectedPackage = packages.find((p) => p.id === selectedPkgId) || packages[0];
  const activeBlackout = blackoutDates.find(
    (b) => b.startDate <= selectedDateStr && selectedDateStr <= b.endDate,
  );
  const [selectedHourPart = "08", selectedMinutePart = "00"] = selectedTime.split(":");
  const isTimeConflicted =
    Boolean(activeBlackout) ||
    !isMinuteWithinOperatingHours(
      selectedHourPart,
      selectedMinutePart,
      generalSettings?.orders.operatingHoursStart,
      generalSettings?.orders.operatingHoursEnd,
    ) ||
    checkTimeConflict(selectedTime, selectedPackage?.durationMinutes || 60, occupiedSlots);

  const hasAnyClientInfo = Boolean(fullName || phone || instagram || email || location || notes);

  const handleSelectPackage = (pkgId: string) => {
    setSelectedPkgId(pkgId);
    setBookingStep(1);
    setSubmitError(null);
    setIsBookingDialogOpen(true);
  };

  const handleDateChange = async (d: Date) => {
    setSelectedDate(d);
    const dateStr = formatLocalDate(d);
    try {
      const res = await getOccupiedSlotsAction({ date: dateStr });
      if (res?.data) {
        setOccupiedSlots(res.data);
      }
    } catch {
      // fallback
    }
  };

  const handleOpenTermsModal = () => {
    if (
      !fullName.trim() ||
      !phone.trim() ||
      !instagram.trim() ||
      !email.trim() ||
      !location.trim()
    ) {
      const msg = tPage("errClientRequired");
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (activeBlackout) {
      const msg = tPage("blackoutDateNotice", { reason: activeBlackout.reason || "-" });
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    if (isTimeConflicted) {
      const msg = labels.timePickerLabels.conflictDetail;
      setSubmitError(msg);
      toast.error(msg);
      return;
    }
    setSubmitError(null);
    setIsTermsDialogOpen(true);
  };

  const handleConfirmBookingWithTerms = async () => {
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const formatInstagramHandle = (raw: string) => {
        const trimmed = raw.trim();
        if (!trimmed) return null;
        return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
      };

      const result = await createReservationAction({
        packageId: selectedPackage?.id || packages[0]?.id || "pkg-single-1",
        sessionDate: selectedDateStr,
        startTime: selectedTime,
        clientName: fullName.trim(),
        clientPhone: phone.trim(),
        clientEmail: email.trim() || undefined,
        instagramHandle: formatInstagramHandle(instagram),
        campusName: location.trim() || null,
        addons: [],
      });

      if (result?.data?.code) {
        setConfirmedBookingCode(result.data.code);
        setIsTermsDialogOpen(false);
        setIsBookingDialogOpen(false);
        setIsDialogOpen(true);
        toast.success(tPage("bookingSuccess"));
      } else {
        const msg = result?.serverError || tPage("errBookingFailed");
        setSubmitError(msg);
        toast.error(msg);
      }
    } catch {
      const msg = tPage("errBookingFailed");
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmationDialogLabels = {
    bookNowCta: labels.dialogLabels.bookNowCta,
    orderSentTitle: labels.dialogLabels.orderSentTitle,
    orderSentSubtitle: labels.dialogLabels.orderSentSubtitle,
    orderSentDesc: labels.dialogLabels.orderSentDesc,
    orderRecapPackage: labels.dialogLabels.orderRecapPackage,
    orderRecapSchedule: labels.dialogLabels.orderRecapSchedule,
    orderRecapClient: labels.dialogLabels.orderRecapClient,
    orderRecapLocation: labels.dialogLabels.orderRecapLocation,
    orderRecapNotes: labels.dialogLabels.orderRecapNotes,
    preliminaryInvoiceTitle: labels.dialogLabels.preliminaryInvoiceTitle,
    preliminaryInvoiceDesc: labels.dialogLabels.preliminaryInvoiceDesc,
    downloadInvoiceCta: labels.dialogLabels.downloadInvoiceCta,
    finishCta: labels.dialogLabels.finishCta,
    trackOrderCta: labels.dialogLabels.trackOrderCta,
    confirmWhatsappCta: labels.dialogLabels.confirmWhatsappCta,
    confirmWhatsappTemplate: labels.dialogLabels.confirmWhatsappTemplate,
    copyCode: labels.dialogLabels.copyCode,
    copiedCode: labels.dialogLabels.copiedCode,
    dpPercent: labels.dialogLabels.dpPercent ?? generalSettings?.orders.downPaymentPercent ?? 50,
    packageName: selectedPackage?.title || "",
    packagePrice: selectedPackage?.price || "",
    dpPrice: selectedPackage?.dpPrice || "",
    scheduleText: `${selectedDateFormatted} • ${selectedTime} WIB`,
    clientName: fullName.trim() || "-",
    clientContact: `${phone.trim() || "-"} • ${email.trim() || "-"}`,
    clientLocation: location.trim() || "-",
    clientNotes: notes.trim() || "-",
  };

  return (
    <div className="py-6 sm:py-10 flex flex-col gap-6 sm:gap-8">
      {/* STEP 1: PACKAGE SELECTION GRID */}
      <section className="flex flex-col gap-4 sm:gap-6">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-serif">
              {"1"}
            </span>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              {labels.step1Title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-muted-foreground pl-8">
            {tPage("selectPackageHint")}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {packages.map((pkg) => {
            const isSelected = pkg.id === selectedPkgId;

            return (
              <PackageShowcaseCard
                key={pkg.id}
                title={pkg.title}
                description={pkg.description}
                price={pkg.price}
                scope={pkg.scope}
                duration={pkg.duration}
                thumbnailUrl={pkg.thumbnailUrl || "/logo-bg.jpg"}
                imageAlt={pkg.title}
                features={pkg.feats}
                selected={isSelected}
                onSelect={() => handleSelectPackage(pkg.id)}
                ctaLabel={labels.selectPackageCta}
                selectedLabel={labels.selectedPackageCta}
              />
            );
          })}
        </div>
      </section>

      {/* Interactive Booking Popup Dialog (Step 1: Date & Time -> Step 2: Client Details & Summary) */}
      <Dialog open={isBookingDialogOpen} onOpenChange={setIsBookingDialogOpen}>
        <DialogContent className="sm:max-w-3xl p-4 sm:p-6 rounded-2xl bg-card border border-border shadow-2xl max-h-[90dvh] overflow-y-auto gap-5">
          <DialogHeader className="pr-8 pb-3 border-b border-border/70 gap-3 text-left">
            {/* Compact Step Indicator */}
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                variant={bookingStep === 1 ? "default" : "outline"}
                size="sm"
                className={cn(
                  "h-9 sm:h-8 px-3 rounded-full text-xs gap-1.5",
                  bookingStep === 1 && "font-semibold shadow-xs",
                )}
                onClick={() => setBookingStep(1)}
              >
                <CalendarIcon className="size-3.5 shrink-0" />
                <span>{`1. ${tPage("bookingDialogStepSchedule")}`}</span>
              </Button>
              <Button
                type="button"
                variant={bookingStep === 2 ? "default" : "outline"}
                size="sm"
                className={cn(
                  "h-9 sm:h-8 px-3 rounded-full text-xs gap-1.5",
                  bookingStep === 2 && "font-semibold shadow-xs",
                )}
                disabled={Boolean(activeBlackout) || isTimeConflicted}
                onClick={() => setBookingStep(2)}
              >
                <User className="size-3.5 shrink-0" />
                <span>{`2. ${tPage("bookingDialogStepDetails")}`}</span>
              </Button>
            </div>

            {/* Selected Package Summary Header */}
            <div className="flex flex-col gap-1.5 min-w-0">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <DialogTitle className="font-serif text-lg sm:text-xl font-bold text-foreground min-w-0 truncate">
                  {selectedPackage?.title}
                </DialogTitle>
                <Badge
                  variant="outline"
                  className="text-xs font-semibold border-primary/40 text-primary font-mono shrink-0"
                >
                  {selectedPackage?.price}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                {tPage("bookingDialogDescription")}
              </DialogDescription>
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                <Badge variant="secondary" className="text-[11px] font-normal gap-1">
                  <Clock className="size-3 text-primary shrink-0" />
                  <span>{selectedPackage?.duration}</span>
                </Badge>
                <Badge
                  variant="outline"
                  className="text-[11px] font-medium border-primary/30 bg-primary/5 text-primary font-mono"
                >
                  {`${labels.dpAmountLabel}: ${selectedPackage?.dpPrice}`}
                </Badge>
              </div>
            </div>
          </DialogHeader>

          {bookingStep === 1 ? (
            /* STEP 1: DATE & TIME SELECTION */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-start">
              {/* Left (5 cols): Interactive Calendar Month & Year */}
              <div className="md:col-span-5 flex flex-col gap-3">
                <div className="flex items-center gap-2 pb-2 border-b border-border/60">
                  <CalendarIcon className="size-4 text-primary" />
                  <span className="font-serif font-bold text-sm text-foreground">
                    {labels.step2Title}
                  </span>
                </div>
                <div className="flex justify-center bg-card rounded-xl border border-border p-2 shadow-xs">
                  <Calendar
                    mode="single"
                    selected={selectedDate}
                    onSelect={(d) => {
                      if (d) {
                        handleDateChange(d);
                      }
                    }}
                    disabled={(d) => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      return d < today;
                    }}
                    modifiers={{
                      blackout: (d) => {
                        const today = new Date();
                        today.setHours(0, 0, 0, 0);
                        return d >= today && isDateBlackedOut(formatLocalDate(d), blackoutDates);
                      },
                    }}
                    modifiersClassNames={{
                      blackout:
                        "line-through text-destructive bg-destructive/10 hover:bg-destructive/20 rounded-md",
                    }}
                    className="w-full flex justify-center"
                  />
                </div>
                {blackoutDates.length > 0 ? (
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {tPage("blackoutDateLegend")}
                  </p>
                ) : null}
              </div>

              {/* Right (7 cols): Selected Date Schedule Details & Time Picker */}
              <div className="md:col-span-7 flex flex-col gap-4 border-t md:border-t-0 md:border-l border-border pt-4 md:pt-0 md:pl-6 min-w-0">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                  <div className="flex flex-col min-w-0">
                    <span className="font-serif font-bold text-sm text-foreground min-w-0 truncate">
                      {selectedDateFormatted}
                    </span>
                    <span className="text-xs text-primary font-medium">
                      {labels.selectedDateSubtitle}
                    </span>
                  </div>
                  <Badge
                    variant="secondary"
                    className="self-start sm:self-auto text-[10px] flex items-center gap-1.5 shrink-0"
                  >
                    <Clock className="size-3 text-primary" />
                    <span>{labels.operatingHoursBadge}</span>
                  </Badge>
                </div>

                {activeBlackout ? (
                  <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-start gap-3">
                    <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs font-semibold text-destructive">
                        {tPage("blackoutDateTitle")}
                      </p>
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {tPage("blackoutDateNotice", { reason: activeBlackout.reason || "-" })}
                      </p>
                      {activeBlackout.startDate !== activeBlackout.endDate ? (
                        <p className="text-[11px] font-mono text-destructive/80">
                          {`${activeBlackout.startDate} – ${activeBlackout.endDate}`}
                        </p>
                      ) : null}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold uppercase tracking-wider font-serif text-foreground">
                        {labels.timePickerTitle}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {labels.timePickerSubtitle}
                      </span>
                    </div>

                    <TimePickerControl
                      initialHour={selectedHourPart}
                      initialMinute={selectedMinutePart}
                      initialHasSelected
                      labels={labels.timePickerLabels}
                      onChange={(time) => setSelectedTime(time)}
                      operatingHoursStart={generalSettings?.orders.operatingHoursStart}
                      operatingHoursEnd={generalSettings?.orders.operatingHoursEnd}
                      occupiedSlots={occupiedSlots}
                      durationMinutes={selectedPackage?.durationMinutes || 60}
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* STEP 2: CLIENT DETAILS & ORDER SUMMARY */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-6 items-start">
              {/* Left (7 cols): Client Details Form */}
              <div className="md:col-span-7 flex flex-col gap-4 min-w-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {/* Full Name */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="fullName"
                      className="text-xs font-medium text-foreground flex items-center gap-1"
                    >
                      <span>{labels.fullNameLabel}</span>
                      <span className="text-destructive font-bold text-sm leading-none">{"*"}</span>
                    </label>
                    <Input
                      id="fullName"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={labels.fullNamePlaceholder}
                    />
                  </div>

                  {/* WhatsApp Phone Number */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="phone"
                      className="text-xs font-medium text-foreground flex items-center gap-1"
                    >
                      <span>{labels.phoneLabel}</span>
                      <span className="text-destructive font-bold text-sm leading-none">{"*"}</span>
                    </label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={labels.phonePlaceholder}
                    />
                  </div>

                  {/* Instagram Handle */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="instagram"
                      className="text-xs font-medium text-foreground flex items-center gap-1"
                    >
                      <span>{labels.instagramLabel}</span>
                      <span className="text-destructive font-bold text-sm leading-none">{"*"}</span>
                    </label>
                    <Input
                      id="instagram"
                      value={instagram}
                      onChange={(e) => setInstagram(e.target.value)}
                      placeholder={labels.instagramPlaceholder}
                    />
                  </div>

                  {/* Active Email Address */}
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="email"
                      className="text-xs font-medium text-foreground flex items-center gap-1"
                    >
                      <span>{labels.emailLabel}</span>
                      <span className="text-destructive font-bold text-sm leading-none">{"*"}</span>
                    </label>
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder={labels.emailPlaceholder}
                    />
                  </div>
                </div>

                {/* Shooting Location / Full Address */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="location"
                    className="text-xs font-medium text-foreground flex items-center gap-1"
                  >
                    <MapPin className="size-3.5 text-primary" />
                    <span>{labels.locationLabel}</span>
                    <span className="text-destructive font-bold text-sm leading-none">{"*"}</span>
                  </label>
                  <Input
                    id="location"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={labels.locationPlaceholder}
                  />
                </div>

                {/* Special Notes for Photographer */}
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="notes"
                    className="text-xs font-medium text-foreground flex items-center gap-1"
                  >
                    <FileText className="size-3.5 text-muted-foreground" />
                    <span>{labels.notesLabel}</span>
                  </label>
                  <Input
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={labels.notesPlaceholder}
                  />
                </div>

                {/* Tracking & Data Notice */}
                <div className="p-3 rounded-xl border border-border bg-secondary/30 flex items-center gap-2.5 text-xs text-muted-foreground">
                  <Clock className="size-4 text-primary shrink-0" />
                  <p className="text-[11px] leading-relaxed">{labels.trackingNotice}</p>
                </div>
              </div>

              {/* Right (5 cols): Order Summary & Client Recap */}
              <Card className="md:col-span-5 border-border bg-card p-4 sm:p-6 rounded-2xl shadow-xs flex flex-col gap-4 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap pb-3 border-b border-border">
                  <span className="font-serif text-base font-semibold text-foreground">
                    {labels.orderSummaryTitle}
                  </span>
                  <Badge variant="secondary" className="text-[10px]">
                    {dynamicSummarySlotBadge}
                  </Badge>
                </div>

                {/* Pricing Breakdown */}
                <div className="flex flex-col gap-2 text-xs">
                  <div className="flex justify-between gap-2 text-muted-foreground">
                    <span className="min-w-0 truncate">
                      {labels.basePriceLabel} {`(${selectedPackage?.title})`}
                    </span>
                    <span className="text-foreground font-mono font-medium shrink-0">
                      {selectedPackage?.price}
                    </span>
                  </div>
                  <div className="pt-2 border-t border-border flex justify-between gap-2 font-serif text-sm font-semibold text-foreground">
                    <span>{labels.totalLabel}</span>
                    <span className="text-primary font-mono text-base shrink-0">
                      {selectedPackage?.price}
                    </span>
                  </div>
                </div>

                {/* DP Alert Box */}
                <div className="p-3 rounded-xl border border-primary/40 bg-primary/10 flex flex-col gap-1">
                  <span className="text-[11px] font-semibold text-primary uppercase tracking-wide">
                    {labels.dpAmountLabel}
                  </span>
                  <span className="font-serif text-lg font-bold text-foreground font-mono">
                    {selectedPackage?.dpPrice}
                  </span>
                  <p className="text-[10px] text-muted-foreground leading-relaxed">
                    {labels.dpNotice}
                  </p>
                </div>

                {/* Client Details Recap */}
                <div className="p-3.5 rounded-xl border border-border bg-secondary/30 flex flex-col gap-2 text-xs">
                  <div className="flex items-center gap-1.5 pb-1.5 border-b border-border/60">
                    <User className="size-3.5 text-primary" />
                    <span className="font-semibold text-foreground font-serif text-[11px] uppercase tracking-wider">
                      {labels.summaryClientTitle}
                    </span>
                  </div>

                  {hasAnyClientInfo ? (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground shrink-0">
                          {labels.summaryNameLabel}
                        </span>
                        <span className="font-medium text-foreground text-right min-w-0 truncate">
                          {fullName || "-"}
                        </span>
                      </div>
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground shrink-0">
                          {labels.summaryContactLabel}
                        </span>
                        <span className="font-mono text-foreground text-right min-w-0 truncate">
                          {phone || email ? `${phone || "-"} • ${email || "-"}` : "-"}
                        </span>
                      </div>
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground shrink-0">
                          {labels.summaryIgLabel}
                        </span>
                        <span className="font-medium text-foreground text-right min-w-0 truncate">
                          {instagram
                            ? instagram.trim().startsWith("@")
                              ? instagram.trim()
                              : `@${instagram.trim()}`
                            : "-"}
                        </span>
                      </div>
                      <div className="flex justify-between items-start gap-2">
                        <span className="text-muted-foreground shrink-0">
                          {labels.summaryLocationLabel}
                        </span>
                        <span className="font-medium text-foreground text-right min-w-0 break-words line-clamp-2">
                          {location || "-"}
                        </span>
                      </div>
                      {notes && (
                        <div className="flex justify-between items-start gap-2 pt-1 border-t border-border/40">
                          <span className="text-muted-foreground shrink-0">
                            {labels.summaryNotesLabel}
                          </span>
                          <span className="font-normal text-muted-foreground text-right italic min-w-0 break-words line-clamp-2">
                            {notes}
                          </span>
                        </div>
                      )}
                    </div>
                  ) : (
                    <span className="text-[11px] text-muted-foreground italic">
                      {labels.summaryClientEmpty}
                    </span>
                  )}
                </div>

                {submitError && (
                  <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                    <AlertCircle className="size-4 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* Popup Footer Navigation & Primary Action */}
          <DialogFooter className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-4 border-t border-border mx-0 mb-0 bg-transparent p-0">
            {bookingStep === 1 ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto h-11 sm:h-9 gap-1.5 rounded-xl text-xs sm:text-sm"
                  onClick={() => setIsBookingDialogOpen(false)}
                >
                  <span>{tPage("changePackageCta")}</span>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="w-full sm:w-auto h-11 sm:h-9 gap-2 rounded-xl text-sm font-semibold shadow-sm"
                  disabled={Boolean(activeBlackout) || isTimeConflicted}
                  onClick={() => setBookingStep(2)}
                >
                  {activeBlackout ? (
                    <AlertCircle className="size-4 shrink-0" />
                  ) : isTimeConflicted ? (
                    <Clock className="size-4 shrink-0" />
                  ) : (
                    <ArrowRight className="size-4 shrink-0" />
                  )}
                  <span>
                    {activeBlackout
                      ? tPage("blackoutDateTitle")
                      : isTimeConflicted
                        ? labels.timePickerLabels.statusConflict
                        : tPage("continueToDetailsCta")}
                  </span>
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  className="w-full sm:w-auto h-11 sm:h-9 gap-1.5 rounded-xl text-xs sm:text-sm"
                  onClick={() => setBookingStep(1)}
                  disabled={isSubmitting}
                >
                  <ArrowLeft className="size-4 shrink-0" />
                  <span>{tPage("backToScheduleCta")}</span>
                </Button>
                <Button
                  type="button"
                  size="lg"
                  className="w-full sm:w-auto h-11 sm:h-9 gap-2 rounded-xl text-sm font-semibold shadow-md"
                  disabled={isSubmitting || isTimeConflicted}
                  onClick={handleOpenTermsModal}
                >
                  {isSubmitting ? (
                    <Loader2 className="size-4 animate-spin shrink-0" />
                  ) : activeBlackout ? (
                    <AlertCircle className="size-4 shrink-0" />
                  ) : isTimeConflicted ? (
                    <Clock className="size-4 shrink-0" />
                  ) : (
                    <Sparkles className="size-4 shrink-0" />
                  )}
                  <span>
                    {activeBlackout
                      ? tPage("blackoutDateTitle")
                      : isTimeConflicted
                        ? labels.timePickerLabels.statusConflict
                        : labels.dialogLabels.bookNowCta}
                  </span>
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Booking Terms & Conditions Dialog */}
      {labels.termsDialogLabels && (
        <BookingTermsDialog
          open={isTermsDialogOpen}
          onOpenChange={setIsTermsDialogOpen}
          termsText={
            generalSettings?.orders.termsAndConditions ||
            "1. Down Payment (DP) is non-refundable in the event of unilateral client cancellation.\n2. Photo session schedules may be rescheduled a maximum of 1 time with notification at least D-3 before the session date.\n3. Late arrival at the session location may deduct from the shooting duration without extension compensation.\n4. Remaining balance settlement is made after the photo session concludes prior to proof curation & editing."
          }
          onConfirm={handleConfirmBookingWithTerms}
          isSubmitting={isSubmitting}
          labels={labels.termsDialogLabels}
        />
      )}

      <BookingConfirmationDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        labels={confirmationDialogLabels}
        bookingCode={confirmedBookingCode}
        clientEmail={email.trim()}
        whatsappNumber={generalSettings?.footer.whatsappNumber}
        bankInstructions={generalSettings?.orders.bankTransferInstructions}
        qrisImageUrl={generalSettings?.orders.qrisImageUrl}
        showQris={generalSettings?.orders.showQris}
      />
    </div>
  );
}

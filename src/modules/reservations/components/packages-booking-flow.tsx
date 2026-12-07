"use client";

import { cn } from "cn";
import {
  AlertCircle,
  Calendar as CalendarIcon,
  Check,
  Clock,
  FileText,
  GraduationCap,
  Loader2,
  MapPin,
  Sparkles,
  User,
  Users,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Calendar } from "@/common/components/ui/calendar";
import { Card, CardContent } from "@/common/components/ui/card";
import { Input } from "@/common/components/ui/input";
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
  findNextAvailableDateStr,
  isDateBlackedOut,
  isMinuteWithinOperatingHours,
} from "@/modules/reservations/services/slot-calculator.service";
import type { GeneralSettings } from "@/modules/settings/schemas/general-settings.schema";

export interface PackageTierItem {
  id: string;
  title: string;
  badge?: string;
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
  summarySlotBadge: string;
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
  const matchedInitialPkg = initialPackageId
    ? packages.find((p) => p.id === initialPackageId)
    : undefined;
  const [selectedPkgId, setSelectedPkgId] = useState<string>(
    matchedInitialPkg?.id || packages[0]?.id || "pkg-single-1",
  );
  const [selectedTime, setSelectedTime] = useState<string>("16:30");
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

  const selectedDateFormatted = selectedDate.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isTermsDialogOpen, setIsTermsDialogOpen] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [confirmedBookingCode, setConfirmedBookingCode] = useState<string>("");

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
    if (!fullName.trim() || !phone.trim() || !email.trim()) {
      setSubmitError(tPage("errClientRequired"));
      return;
    }
    if (activeBlackout) {
      setSubmitError(tPage("blackoutDateNotice", { reason: activeBlackout.reason || "-" }));
      return;
    }
    if (isTimeConflicted) {
      setSubmitError(labels.timePickerLabels.conflictDetail);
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
        setIsDialogOpen(true);
      } else {
        setSubmitError(result?.serverError || tPage("errBookingFailed"));
      }
    } catch {
      setSubmitError(tPage("errBookingFailed"));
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
    packageName: selectedPackage?.title || "",
    packagePrice: selectedPackage?.price || "",
    dpPrice: selectedPackage?.dpPrice || "",
    scheduleText: `${selectedDateFormatted} • ${selectedTime} WIB`,
    clientName: fullName.trim() || "-",
    clientContact: `${phone.trim() || "-"} • ${email.trim() || "-"}`,
    clientLocation: location.trim() || "-",
    clientNotes: notes.trim() || "-",
  };

  const getPackageIcon = (type: "single" | "sparkles" | "group") => {
    switch (type) {
      case "single":
        return GraduationCap;
      case "sparkles":
        return Sparkles;
      case "group":
        return Users;
      default:
        return Users;
    }
  };

  return (
    <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Main Wizard Form (8 cols) */}
      <div className="lg:col-span-8 flex flex-col gap-8">
        {/* STEP 1: PACKAGE SELECTION */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-serif">
              {"1"}
            </span>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              {labels.step1Title}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {packages.map((pkg) => {
              const Icon = getPackageIcon(pkg.iconType);
              const isSelected = pkg.id === selectedPkgId;

              return (
                <Card
                  key={pkg.id}
                  onClick={() => setSelectedPkgId(pkg.id)}
                  className={cn(
                    "relative p-4 rounded-2xl shadow-xs cursor-pointer transition-all flex flex-col justify-between",
                    isSelected
                      ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                      : "border-border bg-card hover:border-primary/50",
                  )}
                >
                  {isSelected && (
                    <div className="absolute top-4 right-4 size-5 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
                      <Check className="size-3" />
                    </div>
                  )}
                  <CardContent className="p-0 flex flex-col justify-between h-full gap-4">
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between pr-7 gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                            <Icon className="size-4" />
                          </div>
                          {pkg.badge ? (
                            <Badge variant="secondary" className="text-[10px] font-semibold">
                              {pkg.badge}
                            </Badge>
                          ) : null}
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[10px] font-medium border-border shrink-0",
                            isSelected && "border-primary/40 text-primary",
                          )}
                        >
                          {pkg.duration}
                        </Badge>
                      </div>
                      <div>
                        <h3 className="font-serif text-base font-bold text-foreground">
                          {pkg.title}
                        </h3>
                        <p className="text-xs font-medium text-foreground/80 mt-0.5">{pkg.scope}</p>
                      </div>
                      <ul className="space-y-1.5 pt-2 text-xs text-muted-foreground border-t border-border/50">
                        {pkg.feats.map((feat) => (
                          <li key={feat} className="flex items-start gap-2">
                            <Check className="size-3.5 text-primary shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">{labels.viewDetails}</span>
                      <span className="font-serif text-sm font-bold text-primary">{pkg.price}</span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>

        {/* STEP 2: DATE & TIME SLOT PICKER */}
        <section className="flex flex-col gap-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-serif">
              {"2"}
            </span>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              {labels.step2Title}
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 bg-card border border-border rounded-2xl p-6 shadow-xs">
            {/* Left (5 cols): Interactive Calendar Month & Year */}
            <div className="lg:col-span-5 flex flex-col gap-3">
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

            {/* Right (7 cols): Selected Date Schedule Details & Slots */}
            <div className="lg:col-span-7 flex flex-col gap-5 border-t lg:border-t-0 lg:border-l border-border pt-4 lg:pt-0 lg:pl-6">
              {/* Selected Date Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-border/60">
                <div className="flex flex-col">
                  <span className="font-serif font-bold text-sm text-foreground">
                    {selectedDateFormatted}
                  </span>
                  <span className="text-xs text-primary font-medium">
                    {labels.selectedDateSubtitle}
                  </span>
                </div>
                <Badge
                  variant="secondary"
                  className="self-start sm:self-auto text-[10px] flex items-center gap-1.5"
                >
                  <Clock className="size-3 text-primary" />
                  <span>{labels.operatingHoursBadge}</span>
                </Badge>
              </div>

              {/* Section A: Time Picker (Free-to-choose Start Time as requested) */}
              {activeBlackout ? (
                <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 flex items-start gap-3">
                  <AlertCircle className="size-4 text-destructive shrink-0 mt-0.5" />
                  <div className="space-y-1">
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
                    initialHour="16"
                    initialMinute="30"
                    initialHasSelected={false}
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
        </section>

        {/* STEP 3: CLIENT DETAILS & LOCATION */}
        <section className="flex flex-col gap-4 pt-4 border-t border-border">
          <div className="flex items-center gap-2">
            <span className="size-6 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-xs font-bold font-serif">
              {"3"}
            </span>
            <h2 className="font-serif text-xl font-semibold text-foreground">
              {labels.step3Title}
            </h2>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 shadow-xs flex flex-col gap-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <div className="p-3.5 rounded-xl border border-border bg-secondary/30 flex items-center gap-2.5 text-xs text-muted-foreground">
              <Clock className="size-4 text-primary shrink-0" />
              <p className="text-[11px] leading-relaxed">{labels.trackingNotice}</p>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Order Summary & Checkout Card (4 cols) */}
      <div className="lg:col-span-4 sticky top-24 flex flex-col gap-4">
        <Card className="border-border bg-card p-6 rounded-2xl shadow-md flex flex-col gap-6">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <span className="font-serif text-lg font-semibold text-foreground">
              {labels.orderSummaryTitle}
            </span>
            <Badge variant="secondary" className="text-[10px]">
              {labels.summarySlotBadge}
            </Badge>
          </div>

          {/* Pricing Breakdown */}
          <div className="flex flex-col gap-2 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>
                {labels.basePriceLabel} {`(${selectedPackage?.title})`}
              </span>
              <span className="text-foreground font-mono font-medium">
                {selectedPackage?.price}
              </span>
            </div>
            <div className="pt-2 border-t border-border flex justify-between font-serif text-sm font-semibold text-foreground">
              <span>{labels.totalLabel}</span>
              <span className="text-primary font-mono text-base">{selectedPackage?.price}</span>
            </div>
          </div>

          {/* 50% DP Alert Box */}
          <div className="p-3.5 rounded-xl border border-primary/40 bg-primary/10 flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold text-primary uppercase tracking-wide">
              {labels.dpAmountLabel}
            </span>
            <span className="font-serif text-xl font-bold text-foreground font-mono">
              {selectedPackage?.dpPrice}
            </span>
            <p className="text-[10px] text-muted-foreground leading-relaxed mt-0.5">
              {labels.dpNotice}
            </p>
          </div>

          {/* Client Details Recap from Form (Requested by User) */}
          <div className="p-4 rounded-xl border border-border bg-secondary/30 flex flex-col gap-2.5 text-xs">
            <div className="flex items-center gap-1.5 pb-2 border-b border-border/60">
              <User className="size-3.5 text-primary" />
              <span className="font-semibold text-foreground font-serif text-[11px] uppercase tracking-wider">
                {labels.summaryClientTitle}
              </span>
            </div>

            {hasAnyClientInfo ? (
              <div className="flex flex-col gap-2">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-muted-foreground shrink-0">{labels.summaryNameLabel}</span>
                  <span className="font-medium text-foreground text-right truncate">
                    {fullName || "-"}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-muted-foreground shrink-0">
                    {labels.summaryContactLabel}
                  </span>
                  <span className="font-mono text-foreground text-right truncate">
                    {phone || email ? `${phone || "-"} • ${email || "-"}` : "-"}
                  </span>
                </div>
                <div className="flex justify-between items-start gap-2">
                  <span className="text-muted-foreground shrink-0">{labels.summaryIgLabel}</span>
                  <span className="font-medium text-foreground text-right truncate">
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
                  <span className="font-medium text-foreground text-right line-clamp-2">
                    {location || "-"}
                  </span>
                </div>
                {notes && (
                  <div className="flex justify-between items-start gap-2 pt-1 border-t border-border/40">
                    <span className="text-muted-foreground shrink-0">
                      {labels.summaryNotesLabel}
                    </span>
                    <span className="font-normal text-muted-foreground text-right italic line-clamp-2">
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

          {/* Book Now Button Opening Terms Modal */}
          <Button
            size="lg"
            className="gap-2 rounded-xl text-sm font-semibold shadow-md w-full"
            disabled={isSubmitting || isTimeConflicted}
            onClick={handleOpenTermsModal}
          >
            {isSubmitting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : activeBlackout ? (
              <AlertCircle className="size-4" />
            ) : isTimeConflicted ? (
              <Clock className="size-4" />
            ) : (
              <Sparkles className="size-4" />
            )}
            <span>
              {activeBlackout
                ? tPage("blackoutDateTitle")
                : isTimeConflicted
                  ? labels.timePickerLabels.statusConflict
                  : labels.dialogLabels.bookNowCta}
            </span>
          </Button>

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
        </Card>
      </div>
    </div>
  );
}

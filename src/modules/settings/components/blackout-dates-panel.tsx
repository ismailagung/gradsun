"use client";

import { AlertCircle, CalendarDays, Check, Info, Loader2, Lock, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import type { DateRange } from "react-day-picker";
import { Badge } from "@/common/components/ui/badge";
import { Button } from "@/common/components/ui/button";
import { Calendar } from "@/common/components/ui/calendar";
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
import { isDateBlackedOut } from "@/modules/reservations/services/slot-calculator.service";
import { createBlackoutDateAction } from "@/modules/schedules/actions/create-blackout-date.action";
import { deleteBlackoutDateAction } from "@/modules/schedules/actions/delete-blackout-date.action";
import type { BlackoutDateRecord } from "@/modules/schedules/use-cases/get-blackout-dates.use-case";

interface BlackoutDatesPanelProps {
  initialBlackoutDates: BlackoutDateRecord[];
}

function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDisplayDate(dateStr: string): string {
  const [year = 1970, month = 1, day = 1] = dateStr
    .split("-")
    .map((part) => Number.parseInt(part, 10));
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Admin calendar and schedule table for locking and unlocking studio holiday/leave dates. */
export function BlackoutDatesPanel({ initialBlackoutDates }: BlackoutDatesPanelProps) {
  const t = useTranslations("adminSettings");

  const [blackoutDates, setBlackoutDates] = useState<BlackoutDateRecord[]>(initialBlackoutDates);
  const [selectedRange, setSelectedRange] = useState<DateRange | undefined>(undefined);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<BlackoutDateRecord | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const selectedStartStr = selectedRange?.from ? formatLocalDate(selectedRange.from) : null;
  const selectedEndStr = selectedRange?.to ? formatLocalDate(selectedRange.to) : selectedStartStr;

  const handleAddBlackout = async () => {
    if (!selectedStartStr || !selectedEndStr || !reason.trim()) {
      setFeedbackError(t("blackoutActionError"));
      return;
    }

    setIsSubmitting(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      const res = await createBlackoutDateAction({
        studioRoomId: null,
        startDate: new Date(`${selectedStartStr}T00:00:00.000Z`),
        endDate: new Date(`${selectedEndStr}T00:00:00.000Z`),
        reason: reason.trim(),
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
        setSelectedRange(undefined);
        setReason("");
        setFeedbackSuccess(t("blackoutCreatedSuccess"));
        setTimeout(() => setFeedbackSuccess(null), 4000);
      } else {
        setFeedbackError(t("blackoutActionError"));
      }
    } catch {
      setFeedbackError(t("blackoutActionError"));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!itemToDelete) return;
    setIsDeleting(true);
    setFeedbackError(null);
    setFeedbackSuccess(null);

    try {
      const res = await deleteBlackoutDateAction({ id: itemToDelete.id });
      if (res?.data?.deletedId) {
        setBlackoutDates((prev) => prev.filter((item) => item.id !== itemToDelete.id));
        setFeedbackSuccess(t("blackoutDeletedSuccess"));
        setTimeout(() => setFeedbackSuccess(null), 4000);
      } else {
        setFeedbackError(t("blackoutActionError"));
      }
    } catch {
      setFeedbackError(t("blackoutActionError"));
    } finally {
      setIsDeleting(false);
      setItemToDelete(null);
    }
  };

  return (
    <div className="space-y-6">
      {feedbackSuccess && (
        <div className="flex items-center gap-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-600 dark:text-emerald-400">
          <Check className="size-4 shrink-0 text-emerald-500" />
          <span>{feedbackSuccess}</span>
        </div>
      )}

      {feedbackError && (
        <div className="flex items-center gap-2 rounded-lg bg-destructive/10 border border-destructive/30 p-3 text-xs text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          <span>{feedbackError}</span>
        </div>
      )}

      <Card className="bg-card shadow-xs">
        <CardHeader className="pb-3 border-b">
          <div className="flex items-center gap-2">
            <CalendarDays className="size-4 text-primary" />
            <div>
              <CardTitle className="text-sm font-semibold">{t("sectionBlackoutTitle")}</CardTitle>
              <CardDescription className="text-xs">{t("sectionBlackoutDesc")}</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="pt-5 space-y-6">
          <div className="rounded-lg bg-muted/40 border border-border p-3 text-xs text-muted-foreground flex items-start gap-2">
            <Info className="size-4 text-primary shrink-0 mt-0.5" />
            <span>{t("blackoutImmediateNote")}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Interactive Range Calendar */}
            <div className="lg:col-span-5 space-y-2">
              <Label className="text-xs font-medium">{t("labelBlackoutCalendar")}</Label>
              <div className="flex justify-center rounded-xl border border-border bg-background p-3 shadow-2xs">
                <Calendar
                  mode="range"
                  selected={selectedRange}
                  onSelect={setSelectedRange}
                  disabled={(d) => {
                    const today = new Date();
                    today.setHours(0, 0, 0, 0);
                    return d < today;
                  }}
                  modifiers={{
                    blackout: (d) => isDateBlackedOut(formatLocalDate(d), blackoutDates),
                  }}
                  modifiersClassNames={{
                    blackout:
                      "bg-destructive/15 text-destructive font-semibold line-through rounded-md",
                  }}
                />
              </div>
            </div>

            {/* Right: Lock Form + List */}
            <div className="lg:col-span-7 space-y-5">
              <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium">{t("labelBlackoutSelectedRange")}</Label>
                  <div>
                    {selectedStartStr ? (
                      <Badge variant="secondary" className="font-mono text-xs px-2.5 py-1">
                        {selectedStartStr === selectedEndStr
                          ? formatDisplayDate(selectedStartStr)
                          : `${formatDisplayDate(selectedStartStr)} → ${formatDisplayDate(selectedEndStr ?? selectedStartStr)}`}
                      </Badge>
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        {t("placeholderBlackoutNoDate")}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="blackout-reason" className="text-xs font-medium">
                    {t("labelBlackoutReason")}
                  </Label>
                  <Input
                    id="blackout-reason"
                    className="h-8 text-xs font-sans"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder={t("placeholderBlackoutReason")}
                  />
                </div>

                <div className="flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    className="h-8 gap-1.5 text-xs"
                    disabled={!selectedStartStr || !reason.trim() || isSubmitting}
                    onClick={handleAddBlackout}
                  >
                    {isSubmitting ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Lock className="size-3.5" />
                    )}
                    <span>{isSubmitting ? t("btnAddingBlackout") : t("btnAddBlackout")}</span>
                  </Button>
                </div>
              </div>

              {/* Scheduled Blackout List */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-foreground">
                    {t("blackoutListTitle")}
                  </h3>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {blackoutDates.length}
                  </Badge>
                </div>

                {blackoutDates.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                    {t("blackoutEmptyState")}
                  </div>
                ) : (
                  <div className="rounded-lg border border-border overflow-hidden">
                    <Table>
                      <TableHeader className="bg-muted/40">
                        <TableRow className="h-8">
                          <TableHead className="text-xs">{t("colBlackoutPeriod")}</TableHead>
                          <TableHead className="text-xs">{t("colBlackoutReason")}</TableHead>
                          <TableHead className="text-xs text-right">
                            {t("colBlackoutActions")}
                          </TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {blackoutDates.map((item) => (
                          <TableRow key={item.id} className="h-9">
                            <TableCell className="text-xs font-mono whitespace-nowrap">
                              {item.startDate === item.endDate
                                ? formatDisplayDate(item.startDate)
                                : `${formatDisplayDate(item.startDate)} – ${formatDisplayDate(item.endDate)}`}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">
                              {item.reason}
                            </TableCell>
                            <TableCell className="text-right">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs text-destructive hover:text-destructive hover:bg-destructive/10 gap-1"
                                onClick={() => setItemToDelete(item)}
                              >
                                <Trash2 className="size-3" />
                                <span>{t("btnDeleteBlackout")}</span>
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Delete Blackout Confirmation Dialog */}
      <Dialog open={Boolean(itemToDelete)} onOpenChange={(open) => !open && setItemToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-serif">{t("dialogDeleteBlackoutTitle")}</DialogTitle>
            <DialogDescription className="text-xs font-sans">
              {t("dialogDeleteBlackoutDesc")}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={isDeleting}
              onClick={() => setItemToDelete(null)}
            >
              {t("btnCancelDeleteBlackout")}
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 text-xs"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {t("btnConfirmDeleteBlackout")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

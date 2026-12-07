"use client";

import { AlertCircle, CalendarPlus, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/common/components/ui/button";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/common/components/ui/select";
import { formatIdrPrice } from "@/modules/content/services/package-showcase.service";
import { createManualReservationAction } from "@/modules/reservations/actions/create-manual-reservation.action";
import type { CalendarBookingItem } from "../services/admin-calendar.service";

export interface CalendarPackageOption {
  id: string;
  title: string;
  basePrice: number;
  durationMinutes: number;
}

interface ManualBookingDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionDate: string;
  packages: CalendarPackageOption[];
  onCreated: (booking: CalendarBookingItem) => void;
}

/** Modal dialog for recording an off-web manual reservation onto the selected date. */
export function ManualBookingDialog({
  open,
  onOpenChange,
  sessionDate,
  packages,
  onCreated,
}: ManualBookingDialogProps) {
  const t = useTranslations("adminCalendar");

  const [packageId, setPackageId] = useState(packages[0]?.id ?? "");
  const [startTime, setStartTime] = useState("10:00");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [campusName, setCampusName] = useState("");
  const [status, setStatus] = useState<"PENDING_CONFIRMATION" | "CONFIRMED">("CONFIRMED");
  const [paymentStatus, setPaymentStatus] = useState<"UNPAID" | "DP_PAID" | "PAID_FULL">("DP_PAID");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setPackageId((prev) => prev || packages[0]?.id || "");
      setErrorMsg(null);
    }
  }, [open, packages]);

  const handleSubmit = async () => {
    if (!packageId || !clientName.trim() || !clientPhone.trim() || !startTime) {
      const msg = t("actionError");
      setErrorMsg(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await createManualReservationAction({
        packageId,
        sessionDate,
        startTime,
        clientName: clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim(),
        instagramHandle: instagramHandle.trim() || null,
        campusName: campusName.trim() || null,
        status,
        paymentStatus,
      });

      if (res?.data) {
        toast.success(t("manualCreatedSuccess"));
        onCreated(res.data);
        setClientName("");
        setClientPhone("");
        setClientEmail("");
        setInstagramHandle("");
        setCampusName("");
        onOpenChange(false);
      } else {
        const msg = res?.serverError || t("actionError");
        setErrorMsg(msg);
        toast.error(msg);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("actionError");
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader className="pb-3 border-b">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <CalendarPlus className="size-4" />
            </div>
            <div>
              <DialogTitle className="font-serif text-lg">{t("dialogManualTitle")}</DialogTitle>
              <DialogDescription className="text-xs">{t("dialogManualDesc")}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-3">
          {errorMsg && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("labelManualDate")}</Label>
              <Input value={sessionDate} disabled className="h-8 text-xs font-mono" />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-start-time" className="text-xs font-medium">
                {t("labelManualTime")}
              </Label>
              <Input
                id="manual-start-time"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-medium">{t("labelManualPackage")}</Label>
            <Select value={packageId} onValueChange={setPackageId}>
              <SelectTrigger className="h-8 text-xs w-full">
                <SelectValue placeholder={t("labelManualPackage")} />
              </SelectTrigger>
              <SelectContent>
                {packages.map((pkg) => (
                  <SelectItem key={pkg.id} value={pkg.id} className="text-xs">
                    {`${pkg.title} (${formatIdrPrice(pkg.basePrice)} • ${pkg.durationMinutes}m)`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="manual-client-name" className="text-xs font-medium">
                {t("labelManualName")}
              </Label>
              <Input
                id="manual-client-name"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder={t("placeholderManualName")}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-client-phone" className="text-xs font-medium">
                {t("labelManualPhone")}
              </Label>
              <Input
                id="manual-client-phone"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder={t("placeholderManualPhone")}
                className="h-8 text-xs font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="manual-client-email" className="text-xs font-medium">
                {t("labelManualEmail")}
              </Label>
              <Input
                id="manual-client-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                placeholder={t("placeholderManualEmail")}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="manual-ig" className="text-xs font-medium">
                {t("labelManualIg")}
              </Label>
              <Input
                id="manual-ig"
                value={instagramHandle}
                onChange={(e) => setInstagramHandle(e.target.value)}
                placeholder={t("placeholderManualIg")}
                className="h-8 text-xs"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="manual-location" className="text-xs font-medium">
              {t("labelManualLocation")}
            </Label>
            <Input
              id="manual-location"
              value={campusName}
              onChange={(e) => setCampusName(e.target.value)}
              placeholder={t("placeholderManualLocation")}
              className="h-8 text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("labelManualStatus")}</Label>
              <Select
                value={status}
                onValueChange={(val) => setStatus(val as "PENDING_CONFIRMATION" | "CONFIRMED")}
              >
                <SelectTrigger className="h-8 text-xs w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CONFIRMED" className="text-xs">
                    {t("statusConfirmed")}
                  </SelectItem>
                  <SelectItem value="PENDING_CONFIRMATION" className="text-xs">
                    {t("statusPending")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-medium">{t("labelManualPayment")}</Label>
              <Select
                value={paymentStatus}
                onValueChange={(val) => setPaymentStatus(val as "UNPAID" | "DP_PAID" | "PAID_FULL")}
              >
                <SelectTrigger className="h-8 text-xs w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DP_PAID" className="text-xs">
                    {t("paymentDpPaid")}
                  </SelectItem>
                  <SelectItem value="PAID_FULL" className="text-xs">
                    {t("paymentPaidFull")}
                  </SelectItem>
                  <SelectItem value="UNPAID" className="text-xs">
                    {t("paymentUnpaid")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-2 pt-3 border-t">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            disabled={isSubmitting}
            onClick={() => onOpenChange(false)}
          >
            {t("btnCancelManual")}
          </Button>
          <Button
            type="button"
            size="sm"
            className="h-8 text-xs gap-1.5"
            disabled={isSubmitting || !clientName.trim() || !clientPhone.trim() || !packageId}
            onClick={handleSubmit}
          >
            {isSubmitting ? <Loader2 className="size-3.5 animate-spin" /> : null}
            <span>{isSubmitting ? t("btnSubmittingManual") : t("btnSubmitManual")}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

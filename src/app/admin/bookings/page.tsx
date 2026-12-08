import { getTranslations } from "next-intl/server";
import {
  AdminBookingsManager,
  type BookingRecord,
} from "@/modules/reservations/components/admin-bookings-manager";
import { ReservationRepository } from "@/modules/reservations/repositories/reservation.repository";
import { calculateOrderLifecycle } from "@/modules/reservations/services/order-lifecycle.service";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const reservationRepo = new ReservationRepository();
  const settingsRepo = new GeneralSettingsRepository();

  const [dbReservations, generalSettings, tCommon] = await Promise.all([
    reservationRepo.findAll().catch(() => []),
    settingsRepo.getSettings().catch(() => null),
    getTranslations("common"),
  ]);

  const globalDpPercent = generalSettings?.orders.downPaymentPercent ?? 50;

  const formatPrice = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val);
  };

  const mappedBookings: BookingRecord[] = dbReservations.map((r) => {
    const dpAmount = Math.round((r.packagePrice * globalDpPercent) / 100);
    const isPaidFull = r.paymentStatus === "PAID_FULL";
    const isDpPaid = r.paymentStatus === "DP_PAID";
    const remaining = isPaidFull ? 0 : r.grandTotal - dpAmount;

    const lifecycle = calculateOrderLifecycle({
      status: r.status,
      paymentStatus: r.paymentStatus,
      sessionDate: r.sessionDate,
      startTime: r.startTime,
      durationMinutes: r.package?.durationMinutes,
    });

    let sessionStatusKey: BookingRecord["sessionStatusKey"] = "filterPendingDP";
    let sessionVariant: BookingRecord["sessionVariant"] = "outline";

    switch (lifecycle.status) {
      case "PENDING_APPROVAL":
        sessionStatusKey = "filterPendingDP";
        sessionVariant = "outline";
        break;
      case "CONFIRMED":
        sessionStatusKey = "filterConfirmed";
        sessionVariant = "default";
        break;
      case "IN_SESSION":
        sessionStatusKey = "filterInSession";
        sessionVariant = "secondary";
        break;
      case "SHOOTING_COMPLETED":
        sessionStatusKey = "filterShootingDone";
        sessionVariant = "outline";
        break;
      case "IN_EDITING":
        sessionStatusKey = "filterEditing";
        sessionVariant = "secondary";
        break;
      case "COMPLETED":
        sessionStatusKey = "filterCompleted";
        sessionVariant = "default";
        break;
      case "CANCELLED":
        sessionStatusKey = "filterCancelled";
        sessionVariant = "destructive";
        break;
    }

    let paymentStatusKey: BookingRecord["paymentStatusKey"] = "unpaid";
    let paymentVariant: BookingRecord["paymentVariant"] = "outline";
    if (isPaidFull) {
      paymentStatusKey = "paidFull";
      paymentVariant = "default";
    } else if (isDpPaid) {
      paymentStatusKey = "dpPaid";
      paymentVariant = "secondary";
    }

    const sessionDateFormatted = new Date(r.sessionDate).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

    return {
      id: r.code,
      client: r.clientName,
      email: r.user?.email || "concierge@gradsun.studio",
      phone: r.clientPhone,
      location: r.campusName || r.studioRoom?.name || "-",
      date: `${sessionDateFormatted} • ${r.startTime || "08:00"} WIB`,
      pkg: r.package?.title || tCommon("defaultPackageName"),
      studioRoom: r.studioRoom?.name || "Outdoor / On-Call",
      total: formatPrice(r.grandTotal),
      dpAmount: formatPrice(dpAmount),
      remainingBalance: formatPrice(remaining),
      packagePriceRaw: r.packagePrice,
      grandTotalRaw: r.grandTotal,
      dpAmountRaw: dpAmount,
      dpPercent: globalDpPercent,
      remainingRaw: remaining,
      sessionDateLabel: sessionDateFormatted,
      startTimeRaw: r.startTime || "08:00",
      endTimeRaw: r.endTime || "",
      addonsList: r.addons.map((a) => ({
        name: a.addonName,
        quantity: a.quantity,
        unitPrice: a.unitPrice,
        subtotal: a.subtotal,
      })),
      notes: r.instagramHandle ? `IG: ${r.instagramHandle}` : "",
      gdriveUrl: r.gdriveUrl ?? null,
      createdAt: new Date(r.createdAt).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      paymentStatusKey,
      paymentVariant,
      sessionStatusKey,
      sessionVariant,
    };
  });

  return (
    <AdminBookingsManager
      initialBookings={mappedBookings}
      brandName={generalSettings?.branding.brandName}
      logoUrl={generalSettings?.branding.logoUrl}
      bankInstructions={generalSettings?.orders.bankTransferInstructions}
    />
  );
}

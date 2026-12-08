import { getTranslations } from "next-intl/server";
import { Badge } from "@/common/components/ui/badge";
import { GalleryRepository } from "@/modules/galleries/repositories/gallery.repository";
import {
  OrderTrackerView,
  type TrackedOrder,
} from "@/modules/reservations/components/order-tracker-view";
import { ReservationRepository } from "@/modules/reservations/repositories/reservation.repository";
import { calculateOrderLifecycle } from "@/modules/reservations/services/order-lifecycle.service";
import { GeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";

interface TrackOrderPageProps {
  searchParams?: Promise<{ ref?: string; email?: string }>;
}

export default async function TrackOrderPage(props: TrackOrderPageProps) {
  const searchParams = await props.searchParams;
  const rawQuery = searchParams?.ref ? searchParams.ref.trim() : "";
  const rawEmail = searchParams?.email ? searchParams.email.trim() : "";

  const [tTrack, tCommon] = await Promise.all([
    getTranslations("trackOrderPage"),
    getTranslations("common"),
  ]);

  const settingsRepo = new GeneralSettingsRepository();
  const generalSettings = await settingsRepo.getSettings();

  const reservationRepo = new ReservationRepository();
  const galleryRepo = new GalleryRepository();

  let serverOrder: TrackedOrder | null = null;
  const hasSearched = Boolean(rawQuery && rawEmail);

  if (rawQuery && rawEmail) {
    const reservation = await reservationRepo.findByCodeAndEmail(rawQuery, rawEmail);

    if (reservation) {
      const gallery = await galleryRepo.findByBookingCode(reservation.code);
      const globalDpPercent = generalSettings.orders.downPaymentPercent;
      const dpAmount = Math.round((reservation.packagePrice * globalDpPercent) / 100);
      const isPaidFull = reservation.paymentStatus === "PAID_FULL";
      const isDpPaid = reservation.paymentStatus === "DP_PAID";
      const balanceAmount = isPaidFull ? 0 : reservation.grandTotal - dpAmount;

      const lifecycle = calculateOrderLifecycle({
        status: reservation.status,
        paymentStatus: reservation.paymentStatus,
        sessionDate: reservation.sessionDate,
        startTime: reservation.startTime,
        durationMinutes: reservation.package?.durationMinutes,
      });

      const sessionDateFormatted = new Date(reservation.sessionDate).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });

      serverOrder = {
        bookingCode: reservation.code,
        clientName: reservation.clientName,
        clientPhone: reservation.clientPhone,
        clientEmail: reservation.user?.email || "concierge@gradsun.studio",
        instagramHandle: reservation.instagramHandle || "@gradsun.studio",
        packageName: reservation.package?.title || tCommon("defaultPackageName"),
        packagePrice: reservation.packagePrice,
        grandTotal: reservation.grandTotal,
        dpPercent: globalDpPercent,
        addons: reservation.addons.map((addon) => ({
          name: addon.addonName,
          quantity: addon.quantity,
          unitPrice: addon.unitPrice,
          subtotal: addon.subtotal,
        })),
        sessionDate: sessionDateFormatted,
        sessionTime: `${reservation.startTime || "08:00"} WIB`,
        startTimeRaw: reservation.startTime || undefined,
        endTimeRaw: reservation.endTime || undefined,
        durationMinutes: reservation.package?.durationMinutes || 60,
        location: reservation.campusName || "On-Call Campus Location",
        studioRoom: reservation.studioRoom?.name || undefined,
        notes: reservation.instagramHandle ? `IG: ${reservation.instagramHandle}` : "",
        status: lifecycle.status,
        paymentStatus: isPaidFull ? "FULLY_PAID" : isDpPaid ? "DP_PAID" : "UNPAID",
        dpAmount,
        balanceAmount,
        createdAt: `${new Date(reservation.createdAt).toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}, ${new Date(reservation.createdAt).toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
        })} WIB`,
        currentStepIndex: lifecycle.currentStepIndex,
        gdriveUrl: reservation.gdriveUrl ?? null,
        shippingAwb: gallery?.paxelTrackingNumber ?? undefined,
        galleryId: gallery?.id,
        photos:
          gallery && gallery.photos.length > 0
            ? gallery.photos.map((p) => ({
                id: p.id,
                previewKey: p.previewKey,
                thumbnailKey: p.thumbnailKey,
                dimensions: p.dimensions,
                sequenceNumber: p.sequenceNumber,
              }))
            : undefined,
        initialSelections: gallery ? gallery.selections.map((s) => s.photoId) : undefined,
      };
    }
  }

  return (
    <div className="flex flex-col flex-1 bg-background text-foreground">
      {/* Main Track Order Flow */}
      <main className="flex-1 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto w-full flex flex-col gap-8 sm:gap-10">
        {/* Page Header */}
        <div className="flex flex-col items-center text-center gap-3">
          <Badge
            variant="secondary"
            className="gap-2 px-3.5 py-1 text-xs font-normal border border-border"
          >
            <span>{tTrack("headerBadge")}</span>
          </Badge>
          <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl text-foreground tracking-tight">
            {tTrack("headerTitle")}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-xl">
            {tTrack("headerSubtitle")}
          </p>
        </div>

        {/* Order Tracker View (Interactive) */}
        <OrderTrackerView
          initialCode={rawQuery}
          initialEmail={rawEmail}
          hasSearched={hasSearched}
          serverOrder={serverOrder}
          generalSettings={generalSettings}
        />
      </main>
    </div>
  );
}

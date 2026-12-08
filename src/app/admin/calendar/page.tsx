import { getTranslations } from "next-intl/server";
import { PackageRepository } from "@/modules/packages/repositories/package.repository";
import { ReservationRepository } from "@/modules/reservations/repositories/reservation.repository";
import { AdminCalendarManager } from "@/modules/schedules/components/admin-calendar-manager";
import { BlackoutDateRepository } from "@/modules/schedules/repositories/blackout-date.repository";
import {
  type CalendarBookingItem,
  isManualBookingCode,
} from "@/modules/schedules/services/admin-calendar.service";
import { GetBlackoutDatesUseCase } from "@/modules/schedules/use-cases/get-blackout-dates.use-case";

export const dynamic = "force-dynamic";

export default async function AdminCalendarPage() {
  const reservationRepo = new ReservationRepository();
  const blackoutRepo = new BlackoutDateRepository();
  const getBlackoutDatesUseCase = new GetBlackoutDatesUseCase(blackoutRepo);
  const packageRepo = new PackageRepository();

  const [dbReservations, blackoutDates, activePackages, tCommon] = await Promise.all([
    reservationRepo.findAll().catch(() => []),
    getBlackoutDatesUseCase.execute().catch(() => []),
    packageRepo.findActivePackages().catch(() => []),
    getTranslations("common"),
  ]);

  const mappedBookings: CalendarBookingItem[] = dbReservations.map((r) => ({
    id: r.id,
    code: r.code,
    dateStr: new Date(r.sessionDate).toISOString().slice(0, 10),
    startTime: r.startTime || "08:00",
    endTime: r.endTime || "09:00",
    clientName: r.clientName,
    clientPhone: r.clientPhone,
    clientEmail: r.user?.email ?? null,
    instagramHandle: r.instagramHandle ?? null,
    campusName: r.campusName ?? null,
    packageId: r.packageId,
    packageTitle: r.package?.title || tCommon("defaultPackageName"),
    status: r.status,
    paymentStatus: r.paymentStatus,
    grandTotal: r.grandTotal,
    isManual: isManualBookingCode(r.code),
  }));

  const packageOptions = activePackages.map((pkg) => ({
    id: pkg.id,
    title: pkg.title,
    basePrice: pkg.basePrice,
    durationMinutes: pkg.durationMinutes,
  }));

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

  return (
    <AdminCalendarManager
      initialBookings={mappedBookings}
      initialBlackoutDates={blackoutDates}
      activePackages={packageOptions}
      initialTodayStr={todayStr}
    />
  );
}

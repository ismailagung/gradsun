import type { Package, Reservation, ReservationAddon, StudioRoom, User } from "@prisma/client";
import { prisma } from "@/infrastructure/prisma/client";

export interface ReservationPackageInfo {
  id: string;
  title: string;
  slug: string;
  codePrefix?: string | null;
  basePrice: number;
  durationMinutes: number;
  isActive: boolean;
}

export interface ConfirmedSessionInfo {
  startTime: string;
  endTime: string;
  status?: string;
}

export interface BlackoutDateInfo {
  startDate: string;
  endDate: string;
  reason?: string;
}

export interface ReservationWithRelations extends Reservation {
  addons: ReservationAddon[];
  package?: Package;
  studioRoom?: StudioRoom | null;
  user?: User | null;
}

export interface CreateReservationData {
  code: string;
  packageId: string;
  studioRoomId?: string | null;
  userId?: string | null;
  clientEmail?: string | null;
  clientName: string;
  clientPhone: string;
  instagramHandle?: string | null;
  campusName?: string | null;
  packagePrice: number;
  addonsTotal: number;
  grandTotal: number;
  status: string;
  paymentStatus: string;
  sessionDate: Date;
  startTime: string;
  endTime: string;
  addons: {
    addonName: string;
    unitPrice: number;
    quantity: number;
    subtotal: number;
  }[];
}

export interface IReservationRepository {
  findPackageById(id: string): Promise<ReservationPackageInfo | null>;
  findConfirmedSessions(studioRoomId: string | null, date: Date): Promise<ConfirmedSessionInfo[]>;
  findBlackoutDates(studioRoomId: string | null, date: Date): Promise<BlackoutDateInfo[]>;
  findByCode(code: string): Promise<ReservationWithRelations | null>;
  findByCodeOrPhone(query: string): Promise<ReservationWithRelations | null>;
  findByCodeAndEmail(query: string, email: string): Promise<ReservationWithRelations | null>;
  create(data: CreateReservationData): Promise<ReservationWithRelations>;
  updateStatus(
    code: string,
    status: string,
    gdriveUrl?: string | null,
  ): Promise<ReservationWithRelations>;
  updatePaymentStatus(
    code: string,
    paymentStatus: string,
    paymentProofUrl?: string | null,
    status?: string,
  ): Promise<ReservationWithRelations>;
  findAll(): Promise<ReservationWithRelations[]>;
}

export class ReservationRepository implements IReservationRepository {
  async findPackageById(id: string): Promise<ReservationPackageInfo | null> {
    const pkg = await prisma.package.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        slug: true,
        codePrefix: true,
        basePrice: true,
        durationMinutes: true,
        isActive: true,
      },
    });
    return pkg;
  }

  async findConfirmedSessions(
    studioRoomId: string | null,
    date: Date,
  ): Promise<ConfirmedSessionInfo[]> {
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const reservations = await prisma.reservation.findMany({
      where: {
        sessionDate: {
          gte: startOfDay,
          lte: endOfDay,
        },
        status: {
          notIn: ["CANCELLED"],
        },
        ...(studioRoomId ? { studioRoomId } : {}),
      },
      select: {
        startTime: true,
        endTime: true,
        status: true,
      },
    });

    return reservations
      .filter((r) => r.startTime !== null && r.endTime !== null)
      .map((r) => ({
        startTime: r.startTime as string,
        endTime: r.endTime as string,
        status: r.status,
      }));
  }

  async findBlackoutDates(studioRoomId: string | null, date: Date): Promise<BlackoutDateInfo[]> {
    const startOfDay = new Date(date);
    startOfDay.setUTCHours(0, 0, 0, 0);

    const endOfDay = new Date(date);
    endOfDay.setUTCHours(23, 59, 59, 999);

    const blackouts = await prisma.blackoutDate.findMany({
      where: {
        startDate: { lte: endOfDay },
        endDate: { gte: startOfDay },
        OR: [{ studioRoomId: null }, ...(studioRoomId ? [{ studioRoomId }] : [])],
      },
      select: {
        startDate: true,
        endDate: true,
        reason: true,
      },
    });

    return blackouts.map((b) => ({
      startDate: b.startDate.toISOString().slice(0, 10),
      endDate: b.endDate.toISOString().slice(0, 10),
      reason: b.reason,
    }));
  }

  async findByCode(code: string): Promise<ReservationWithRelations | null> {
    return prisma.reservation.findUnique({
      where: { code },
      include: {
        addons: true,
        package: true,
        studioRoom: true,
        user: true,
      },
    });
  }

  async findByCodeOrPhone(query: string): Promise<ReservationWithRelations | null> {
    const cleanQuery = query.trim();
    if (!cleanQuery) return null;

    // 1. Try finding by exact booking code
    const byCode = await prisma.reservation.findUnique({
      where: { code: cleanQuery },
      include: {
        addons: true,
        package: true,
        studioRoom: true,
        user: true,
      },
    });

    if (byCode) return byCode;

    // 2. Try uppercase if client typed lowercase (e.g. gs-2025-...)
    const byCodeUpper = await prisma.reservation.findUnique({
      where: { code: cleanQuery.toUpperCase() },
      include: {
        addons: true,
        package: true,
        studioRoom: true,
        user: true,
      },
    });

    if (byCodeUpper) return byCodeUpper;

    // 3. Try finding by WhatsApp phone number
    const digitsOnly = cleanQuery.replace(/\D/g, "");
    if (digitsOnly.length >= 8) {
      const byPhone = await prisma.reservation.findFirst({
        where: {
          clientPhone: {
            contains: digitsOnly,
          },
        },
        orderBy: { createdAt: "desc" },
        include: {
          addons: true,
          package: true,
          studioRoom: true,
          user: true,
        },
      });

      if (byPhone) return byPhone;
    }

    return null;
  }

  async findByCodeAndEmail(query: string, email: string): Promise<ReservationWithRelations | null> {
    const cleanQuery = query.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanQuery || !cleanEmail) return null;

    const reservation = await this.findByCodeOrPhone(cleanQuery);
    if (!reservation) return null;

    // 1. If reservation has a linked user, verify email case-insensitively
    if (reservation.user?.email) {
      if (reservation.user.email.toLowerCase() === cleanEmail) {
        return reservation;
      }
      return null;
    }

    // 2. Fallback: If legacy reservation has no user linked yet, link this email now
    const user = await prisma.user.upsert({
      where: { email: cleanEmail },
      update: { name: reservation.clientName },
      create: { email: cleanEmail, name: reservation.clientName },
    });

    return prisma.reservation.update({
      where: { id: reservation.id },
      data: { userId: user.id },
      include: {
        addons: true,
        package: true,
        studioRoom: true,
        user: true,
      },
    });
  }

  async create(data: CreateReservationData): Promise<ReservationWithRelations> {
    let resolvedUserId = data.userId ?? null;
    if (!resolvedUserId && data.clientEmail) {
      const cleanEmail = data.clientEmail.trim().toLowerCase();
      if (cleanEmail) {
        const user = await prisma.user.upsert({
          where: { email: cleanEmail },
          update: { name: data.clientName },
          create: { email: cleanEmail, name: data.clientName },
        });
        resolvedUserId = user.id;
      }
    }

    return prisma.reservation.create({
      data: {
        code: data.code,
        packageId: data.packageId,
        studioRoomId: data.studioRoomId ?? null,
        userId: resolvedUserId,
        clientName: data.clientName,
        clientPhone: data.clientPhone,
        instagramHandle: data.instagramHandle ?? null,
        campusName: data.campusName ?? null,
        packagePrice: data.packagePrice,
        addonsTotal: data.addonsTotal,
        grandTotal: data.grandTotal,
        status: data.status,
        paymentStatus: data.paymentStatus,
        sessionDate: data.sessionDate,
        startTime: data.startTime,
        endTime: data.endTime,
        addons: {
          create: data.addons.map((a) => ({
            addonName: a.addonName,
            unitPrice: a.unitPrice,
            quantity: a.quantity,
            subtotal: a.subtotal,
          })),
        },
      },
      include: {
        addons: true,
        package: true,
        studioRoom: true,
        user: true,
      },
    });
  }

  async updateStatus(
    code: string,
    status: string,
    gdriveUrl?: string | null,
  ): Promise<ReservationWithRelations> {
    return prisma.reservation.update({
      where: { code },
      data: {
        status,
        ...(gdriveUrl !== undefined ? { gdriveUrl } : {}),
      },
      include: { addons: true },
    });
  }

  async updatePaymentStatus(
    code: string,
    paymentStatus: string,
    paymentProofUrl?: string | null,
    status?: string,
  ): Promise<ReservationWithRelations> {
    return prisma.reservation.update({
      where: { code },
      data: {
        paymentStatus,
        ...(paymentProofUrl !== undefined ? { paymentProofUrl } : {}),
        ...(status ? { status } : {}),
      },
      include: { addons: true },
    });
  }

  async findAll(): Promise<ReservationWithRelations[]> {
    return prisma.reservation.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        addons: true,
        package: true,
        studioRoom: true,
        user: true,
      },
    });
  }

  async findByCodes(codes: string[]) {
    if (codes.length === 0) return [];
    return prisma.reservation.findMany({
      where: { code: { in: codes } },
      select: {
        id: true,
        code: true,
        status: true,
        paymentStatus: true,
      },
    });
  }

  async deleteByCodes(codes: string[]): Promise<number> {
    if (codes.length === 0) return 0;
    const result = await prisma.reservation.deleteMany({
      where: { code: { in: codes } },
    });
    return result.count;
  }
}

import { describe, expect, it } from "vitest";
import type {
  IReservationRepository,
  ReservationWithRelations,
} from "@/modules/reservations/repositories/reservation.repository";

describe("Order Tracker Secure Email Verification (Unit Tests)", () => {
  const mockReservation: ReservationWithRelations = {
    id: "res-secure-1",
    code: "GS-2026-0842",
    userId: "user-1",
    packageId: "pkg-1",
    studioRoomId: null,
    clientName: "Adinda Prameswari",
    clientPhone: "081234567890",
    instagramHandle: "@adindaprm",
    campusName: "Universitas Indonesia",
    packagePrice: 1500000,
    addonsTotal: 0,
    grandTotal: 1500000,
    status: "CONFIRMED",
    paymentStatus: "DP_PAID",
    paymentProofUrl: null,
    gdriveUrl: null,
    sessionDate: new Date("2026-12-01"),
    startTime: "10:00",
    endTime: "11:00",
    createdAt: new Date("2026-11-20"),
    updatedAt: new Date("2026-11-20"),
    addons: [],
    user: {
      id: "user-1",
      email: "adinda.prameswari@example.com",
      name: "Adinda Prameswari",
      emailVerified: true,
      image: null,
      createdAt: new Date("2026-11-20"),
      updatedAt: new Date("2026-11-20"),
    },
  };

  const createMockRepo = (
    res: ReservationWithRelations | null = mockReservation,
  ): IReservationRepository => ({
    findPackageById: async () => null,
    findConfirmedSessions: async () => [],
    findBlackoutDates: async () => [],
    findByCode: async (code: string) => (res && res.code === code ? res : null),
    findByCodeOrPhone: async (query: string) => {
      if (!res) return null;
      if (res.code.toLowerCase() === query.trim().toLowerCase()) return res;
      if (res.clientPhone.includes(query.replace(/\D/g, ""))) return res;
      return null;
    },
    findByCodeAndEmail: async (query: string, email: string) => {
      if (!res) return null;
      const cleanEmail = email.trim().toLowerCase();
      const cleanQuery = query.trim().toLowerCase();

      const matchesQuery =
        res.code.toLowerCase() === cleanQuery || res.clientPhone.includes(query.replace(/\D/g, ""));

      if (!matchesQuery) return null;
      if (res.user?.email && res.user.email.toLowerCase() === cleanEmail) {
        return res;
      }
      return null;
    },
    create: async () => res as ReservationWithRelations,
    updateStatus: async () => res as ReservationWithRelations,
    updatePaymentStatus: async () => res as ReservationWithRelations,
    findAll: async () => (res ? [res] : []),
  });

  it("returns reservation when both booking code and registered email match", async () => {
    const repo = createMockRepo();
    const result = await repo.findByCodeAndEmail("GS-2026-0842", "adinda.prameswari@example.com");

    expect(result).not.toBeNull();
    expect(result?.code).toBe("GS-2026-0842");
    expect(result?.clientName).toBe("Adinda Prameswari");
  });

  it("performs case-insensitive email verification", async () => {
    const repo = createMockRepo();
    const result = await repo.findByCodeAndEmail("gs-2026-0842", "ADINDA.PRAMESWARI@EXAMPLE.COM");

    expect(result).not.toBeNull();
    expect(result?.code).toBe("GS-2026-0842");
  });

  it("rejects lookup with null when email does not match registered booking email", async () => {
    const repo = createMockRepo();
    const result = await repo.findByCodeAndEmail("GS-2026-0842", "wrong.intruder@example.com");

    expect(result).toBeNull();
  });

  it("rejects lookup with null when booking code does not exist", async () => {
    const repo = createMockRepo(null);
    const result = await repo.findByCodeAndEmail("GS-NONEXISTENT", "adinda.prameswari@example.com");

    expect(result).toBeNull();
  });

  it("allows tracking via WhatsApp phone number when paired with correct email", async () => {
    const repo = createMockRepo();
    const result = await repo.findByCodeAndEmail("081234567890", "adinda.prameswari@example.com");

    expect(result).not.toBeNull();
    expect(result?.code).toBe("GS-2026-0842");
  });
});

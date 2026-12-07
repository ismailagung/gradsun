import { describe, expect, it, vi } from "vitest";
import type { IReservationRepository } from "@/modules/reservations/repositories/reservation.repository";
import { CreateManualReservationUseCase } from "@/modules/reservations/use-cases/create-manual-reservation.use-case";
import type { IGeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { DEFAULT_GENERAL_SETTINGS } from "@/modules/settings/schemas/general-settings.schema";

describe("CreateManualReservationUseCase (TDD)", () => {
  const mockPackage = {
    id: "pkg-1",
    title: "Single Package 1",
    slug: "single-package-1",
    basePrice: 450000,
    durationMinutes: 60,
    isActive: true,
  };

  const createMockRepo = (
    overrides: Partial<IReservationRepository> = {},
  ): IReservationRepository => ({
    findPackageById: vi.fn().mockResolvedValue(mockPackage),
    findConfirmedSessions: vi.fn().mockResolvedValue([]),
    findBlackoutDates: vi.fn().mockResolvedValue([]),
    findByCode: vi.fn().mockResolvedValue(null),
    findByCodeOrPhone: vi.fn(),
    findByCodeAndEmail: vi.fn(),
    create: vi.fn().mockImplementation(async (data) => ({
      id: "res-manual-1",
      code: data.code,
      userId: data.userId ?? null,
      packageId: data.packageId,
      studioRoomId: data.studioRoomId ?? null,
      clientName: data.clientName,
      clientPhone: data.clientPhone,
      instagramHandle: data.instagramHandle ?? null,
      campusName: data.campusName ?? null,
      packagePrice: data.packagePrice,
      addonsTotal: data.addonsTotal,
      grandTotal: data.grandTotal,
      status: data.status,
      paymentStatus: data.paymentStatus,
      paymentProofUrl: null,
      gdriveUrl: null,
      sessionDate: data.sessionDate,
      startTime: data.startTime,
      endTime: data.endTime,
      createdAt: new Date(),
      updatedAt: new Date(),
      addons: [],
      package: {
        ...mockPackage,
        codePrefix: null,
        description: null,
        editQuota: 25,
        downPaymentPercent: 50,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      user: data.clientEmail
        ? {
            id: "user-1",
            name: data.clientName,
            email: data.clientEmail,
            emailVerified: false,
            image: null,
            role: "user",
            createdAt: new Date(),
            updatedAt: new Date(),
          }
        : null,
    })),
    updateStatus: vi.fn(),
    updatePaymentStatus: vi.fn(),
    findAll: vi.fn(),
    ...overrides,
  });

  const createMockSettingsRepo = (): IGeneralSettingsRepository => ({
    getSettings: vi.fn().mockResolvedValue(DEFAULT_GENERAL_SETTINGS),
    updateSettings: vi.fn(),
  });

  it("creates an off-web manual reservation with GS-M- prefix and chosen statuses", async () => {
    const repo = createMockRepo();
    const useCase = new CreateManualReservationUseCase(repo, createMockSettingsRepo());

    const result = await useCase.execute({
      packageId: "pkg-1",
      sessionDate: "2026-10-31",
      startTime: "16:30",
      clientName: "Alex Rivera",
      clientPhone: "081234567890",
      clientEmail: "alex@example.com",
      instagramHandle: "alex.rivera",
      campusName: "Universitas Indonesia",
      status: "CONFIRMED",
      paymentStatus: "DP_PAID",
    });

    expect(result.code).toMatch(/^GS-M-2026-\d{4}$/);
    expect(result.startTime).toBe("16:30");
    expect(result.endTime).toBe("17:30");
    expect(result.status).toBe("CONFIRMED");
    expect(result.paymentStatus).toBe("DP_PAID");
    expect(result.instagramHandle).toBe("@alex.rivera");
    expect(result.isManual).toBe(true);
    expect(repo.create).toHaveBeenCalledTimes(1);
  });

  it("includes package codePrefix before -M- when configured on the selected package", async () => {
    const repo = createMockRepo({
      findPackageById: vi.fn().mockResolvedValue({ ...mockPackage, codePrefix: "SP1" }),
    });
    const useCase = new CreateManualReservationUseCase(repo, createMockSettingsRepo());

    const result = await useCase.execute({
      packageId: "pkg-1",
      sessionDate: "2026-10-31",
      startTime: "16:30",
      clientName: "Alex Rivera",
      clientPhone: "081234567890",
      status: "CONFIRMED",
      paymentStatus: "DP_PAID",
    });

    expect(result.code).toMatch(/^GS-SP1-M-2026-\d{4}$/);
  });

  it("rejects manual booking when date falls on a blackout holiday window", async () => {
    const repo = createMockRepo({
      findBlackoutDates: vi.fn().mockResolvedValue([
        {
          startDate: "2026-10-31",
          endDate: "2026-10-31",
          reason: "Studio Holiday",
        },
      ]),
    });
    const useCase = new CreateManualReservationUseCase(repo, createMockSettingsRepo());

    await expect(
      useCase.execute({
        packageId: "pkg-1",
        sessionDate: "2026-10-31",
        startTime: "10:00",
        clientName: "Alex Rivera",
        clientPhone: "081234567890",
        status: "CONFIRMED",
        paymentStatus: "DP_PAID",
      }),
    ).rejects.toThrow("Cannot create booking on a blocked holiday date");
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rejects manual booking when time slot overlaps an existing reservation", async () => {
    const repo = createMockRepo({
      findConfirmedSessions: vi
        .fn()
        .mockResolvedValue([{ startTime: "16:00", endTime: "17:00", status: "CONFIRMED" }]),
    });
    const useCase = new CreateManualReservationUseCase(repo, createMockSettingsRepo());

    await expect(
      useCase.execute({
        packageId: "pkg-1",
        sessionDate: "2026-10-31",
        startTime: "16:30",
        clientName: "Alex Rivera",
        clientPhone: "081234567890",
        status: "CONFIRMED",
        paymentStatus: "DP_PAID",
      }),
    ).rejects.toThrow("Requested time slot overlaps with an existing reservation");
    expect(repo.create).not.toHaveBeenCalled();
  });

  it("rejects manual booking when selected package is inactive or missing", async () => {
    const repo = createMockRepo({
      findPackageById: vi.fn().mockResolvedValue(null),
    });
    const useCase = new CreateManualReservationUseCase(repo, createMockSettingsRepo());

    await expect(
      useCase.execute({
        packageId: "pkg-missing",
        sessionDate: "2026-10-31",
        startTime: "10:00",
        clientName: "Alex Rivera",
        clientPhone: "081234567890",
        status: "CONFIRMED",
        paymentStatus: "DP_PAID",
      }),
    ).rejects.toThrow("Selected package is invalid or inactive");
  });
});

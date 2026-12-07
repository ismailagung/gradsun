import { describe, expect, it, vi } from "vitest";
import type {
  IReservationRepository,
  ReservationWithRelations,
} from "@/modules/reservations/repositories/reservation.repository";
import { MAX_PAYMENT_PROOF_BYTES } from "@/modules/reservations/schemas/send-payment-proof.schema";
import { SendPaymentProofUseCase } from "@/modules/reservations/use-cases/send-payment-proof.use-case";
import type { IGeneralSettingsRepository } from "@/modules/settings/repositories/general-settings.repository";
import { DEFAULT_GENERAL_SETTINGS } from "@/modules/settings/schemas/general-settings.schema";

describe("SendPaymentProofUseCase (TDD)", () => {
  const mockReservation: ReservationWithRelations = {
    id: "res-1",
    code: "GS-2026-7777",
    userId: null,
    packageId: "pkg-1",
    studioRoomId: null,
    clientName: "Farah Nabilah",
    clientPhone: "081234567899",
    instagramHandle: "@farah.demo",
    campusName: "Universitas Indonesia",
    packagePrice: 1200000,
    addonsTotal: 0,
    grandTotal: 1200000,
    status: "PENDING_CONFIRMATION",
    paymentStatus: "UNPAID",
    paymentProofUrl: null,
    gdriveUrl: null,
    sessionDate: new Date("2026-12-20T00:00:00.000Z"),
    startTime: "09:00",
    endTime: "09:45",
    createdAt: new Date("2026-12-01T00:00:00.000Z"),
    updatedAt: new Date("2026-12-01T00:00:00.000Z"),
    addons: [],
    package: {
      id: "pkg-1",
      title: "Solo Commencement",
      slug: "solo-commencement",
      codePrefix: null,
      basePrice: 1200000,
      downPaymentPercent: 50,
      durationMinutes: 45,
      editQuota: 20,
      isActive: true,
      description: "Solo session",
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  };

  const createMockRepo = (
    overrides: Partial<IReservationRepository> = {},
  ): IReservationRepository => ({
    findPackageById: vi.fn(),
    findConfirmedSessions: vi.fn(),
    findBlackoutDates: vi.fn(),
    findByCode: vi.fn().mockResolvedValue(mockReservation),
    findByCodeOrPhone: vi.fn(),
    findByCodeAndEmail: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    updatePaymentStatus: vi.fn(),
    findAll: vi.fn(),
    ...overrides,
  });

  const mockSettingsRepo: IGeneralSettingsRepository = {
    getSettings: vi.fn().mockResolvedValue({
      ...DEFAULT_GENERAL_SETTINGS,
      orders: { ...DEFAULT_GENERAL_SETTINGS.orders, downPaymentPercent: 50 },
    }),
    updateSettings: vi.fn(),
  };

  it("forwards a valid payment proof image to Telegram without persisting to storage or DB", async () => {
    const repo = createMockRepo();
    const telegramSender = vi.fn().mockResolvedValue({ ok: true, skipped: false, messageId: 101 });
    const useCase = new SendPaymentProofUseCase(repo, mockSettingsRepo, telegramSender);

    const bytes = new Uint8Array([255, 216, 255, 224]);
    const result = await useCase.execute({
      bookingCode: "GS-2026-7777",
      fileName: "transfer-dp.jpg",
      mimeType: "image/jpeg",
      fileSize: bytes.byteLength,
      fileBytes: bytes,
    });

    expect(result).toEqual({
      bookingCode: "GS-2026-7777",
      sent: true,
      messageId: 101,
    });
    expect(telegramSender).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "GS-2026-7777",
        clientName: "Farah Nabilah",
        clientPhone: "081234567899",
        packageTitle: "Solo Commencement",
        sessionDate: "2026-12-20",
        startTime: "09:00",
        endTime: "09:45",
        dpAmount: 600000,
        fileName: "transfer-dp.jpg",
        mimeType: "image/jpeg",
        fileBytes: bytes,
      }),
    );
    expect(repo.updatePaymentStatus).not.toHaveBeenCalled();
  });

  it("throws when booking code is not found", async () => {
    const repo = createMockRepo({ findByCode: vi.fn().mockResolvedValue(null) });
    const telegramSender = vi.fn();
    const useCase = new SendPaymentProofUseCase(repo, mockSettingsRepo, telegramSender);

    await expect(
      useCase.execute({
        bookingCode: "GS-9999-0000",
        fileName: "proof.png",
        mimeType: "image/png",
        fileSize: 100,
        fileBytes: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(/Reservation not found/i);
    expect(telegramSender).not.toHaveBeenCalled();
  });

  it("throws when reservation is cancelled", async () => {
    const repo = createMockRepo({
      findByCode: vi.fn().mockResolvedValue({ ...mockReservation, status: "CANCELLED" }),
    });
    const telegramSender = vi.fn();
    const useCase = new SendPaymentProofUseCase(repo, mockSettingsRepo, telegramSender);

    await expect(
      useCase.execute({
        bookingCode: "GS-2026-7777",
        fileName: "proof.png",
        mimeType: "image/png",
        fileSize: 100,
        fileBytes: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(/cancelled/i);
  });

  it("rejects files exceeding 4 MB or unsupported MIME types", async () => {
    const repo = createMockRepo();
    const telegramSender = vi.fn();
    const useCase = new SendPaymentProofUseCase(repo, mockSettingsRepo, telegramSender);

    await expect(
      useCase.execute({
        bookingCode: "GS-2026-7777",
        fileName: "huge.jpg",
        mimeType: "image/jpeg",
        fileSize: MAX_PAYMENT_PROOF_BYTES + 1,
        fileBytes: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(/4 MB/i);

    await expect(
      useCase.execute({
        bookingCode: "GS-2026-7777",
        fileName: "doc.pdf",
        mimeType: "application/pdf",
        fileSize: 1024,
        fileBytes: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(/image/i);
  });

  it("throws when Telegram relay returns failure", async () => {
    const repo = createMockRepo();
    const telegramSender = vi
      .fn()
      .mockResolvedValue({ ok: false, skipped: false, error: "Telegram API error" });
    const useCase = new SendPaymentProofUseCase(repo, mockSettingsRepo, telegramSender);

    await expect(
      useCase.execute({
        bookingCode: "GS-2026-7777",
        fileName: "proof.webp",
        mimeType: "image/webp",
        fileSize: 512,
        fileBytes: new Uint8Array([1, 2, 3]),
      }),
    ).rejects.toThrow(/Telegram API error/i);
  });
});

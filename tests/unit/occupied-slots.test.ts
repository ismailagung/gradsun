import { describe, expect, it, vi } from "vitest";
import type {
  ConfirmedSessionInfo,
  IReservationRepository,
} from "@/modules/reservations/repositories/reservation.repository";
import { GetOccupiedSlotsUseCase } from "@/modules/reservations/use-cases/get-occupied-slots.use-case";

describe("GetOccupiedSlotsUseCase & Active Slot Blocking (TDD)", () => {
  const mockSessions: ConfirmedSessionInfo[] = [
    {
      startTime: "10:00",
      endTime: "11:00",
      status: "CONFIRMED",
    },
    {
      startTime: "14:00",
      endTime: "15:30",
      status: "PENDING_CONFIRMATION",
    },
  ];

  const createMockRepo = (
    sessions: ConfirmedSessionInfo[] = mockSessions,
  ): IReservationRepository => ({
    findPackageById: vi.fn(),
    findConfirmedSessions: vi.fn().mockResolvedValue(sessions),
    findBlackoutDates: vi.fn(),
    findByCode: vi.fn(),
    findByCodeOrPhone: vi.fn(),
    findByCodeAndEmail: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    updatePaymentStatus: vi.fn(),
    findAll: vi.fn(),
  });

  it("fetches all occupied sessions (both CONFIRMED and PENDING_CONFIRMATION) for a date", async () => {
    const repo = createMockRepo();
    const useCase = new GetOccupiedSlotsUseCase(repo);

    const result = await useCase.execute({ date: "2026-12-01" });

    expect(repo.findConfirmedSessions).toHaveBeenCalled();
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      startTime: "10:00",
      endTime: "11:00",
      status: "CONFIRMED",
    });
    expect(result[1]).toEqual({
      startTime: "14:00",
      endTime: "15:30",
      status: "PENDING_CONFIRMATION",
    });
  });

  it("returns empty array when no sessions are scheduled on that date", async () => {
    const repo = createMockRepo([]);
    const useCase = new GetOccupiedSlotsUseCase(repo);

    const result = await useCase.execute({ date: "2026-12-02" });

    expect(result).toEqual([]);
  });
});

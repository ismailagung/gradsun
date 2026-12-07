import { describe, expect, it, vi } from "vitest";
import {
  DELETE_CONFIRMATION_KEYWORD,
  isBookingDeletionAllowed,
  requiresDeleteConfirmationKeyword,
} from "@/modules/reservations/services/booking-deletion.service";
import { DeleteReservationsUseCase } from "@/modules/reservations/use-cases/delete-reservations.use-case";

describe("DeleteReservationsUseCase & booking-deletion.service (TDD)", () => {
  const cancelledRes = {
    id: "res-1",
    code: "GS-SP1-2026-1001",
    status: "CANCELLED",
    paymentStatus: "UNPAID",
  };

  const cancelledRes2 = {
    id: "res-2",
    code: "GS-SP2-2026-1002",
    status: "CANCELLED",
    paymentStatus: "DP_PAID",
  };

  const paidFullCompletedRes = {
    id: "res-3",
    code: "GS-SP1-2026-1003",
    status: "COMPLETED",
    paymentStatus: "PAID_FULL",
  };

  const activeDpOnlyRes = {
    id: "res-4",
    code: "GS-SP1-2026-1004",
    status: "CONFIRMED",
    paymentStatus: "DP_PAID",
  };

  const createMockRepo = (records = [cancelledRes, cancelledRes2, paidFullCompletedRes]) => ({
    findByCodes: vi
      .fn()
      .mockImplementation(async (codes: string[]) => records.filter((r) => codes.includes(r.code))),
    deleteByCodes: vi.fn().mockImplementation(async (codes: string[]) => codes.length),
  });

  describe("booking-deletion.service helpers", () => {
    it("allows deleting only CANCELLED or PAID_FULL bookings", () => {
      expect(isBookingDeletionAllowed("CANCELLED", "UNPAID")).toBe(true);
      expect(isBookingDeletionAllowed("COMPLETED", "PAID_FULL")).toBe(true);
      expect(isBookingDeletionAllowed("CONFIRMED", "PAID_FULL")).toBe(true);
      expect(isBookingDeletionAllowed("CONFIRMED", "DP_PAID")).toBe(false);
      expect(isBookingDeletionAllowed("PENDING_CONFIRMATION", "UNPAID")).toBe(false);
    });

    it("requires confirmation keyword HAPUS when any selected item is PAID_FULL", () => {
      expect(requiresDeleteConfirmationKeyword([cancelledRes, cancelledRes2])).toBe(false);
      expect(requiresDeleteConfirmationKeyword([paidFullCompletedRes])).toBe(true);
      expect(requiresDeleteConfirmationKeyword([cancelledRes, paidFullCompletedRes])).toBe(true);
      expect(DELETE_CONFIRMATION_KEYWORD).toBe("HAPUS");
    });
  });

  describe("DeleteReservationsUseCase", () => {
    it("deletes a single CANCELLED reservation without confirmation keyword", async () => {
      const repo = createMockRepo([cancelledRes]);
      const useCase = new DeleteReservationsUseCase(repo);

      const result = await useCase.execute({ codes: [cancelledRes.code] });

      expect(result).toEqual({
        deletedCodes: [cancelledRes.code],
        deletedCount: 1,
      });
      expect(repo.deleteByCodes).toHaveBeenCalledWith([cancelledRes.code]);
    });

    it("bulk removes multiple CANCELLED reservations without typed confirmation", async () => {
      const repo = createMockRepo([cancelledRes, cancelledRes2]);
      const useCase = new DeleteReservationsUseCase(repo);

      const result = await useCase.execute({
        codes: [cancelledRes.code, cancelledRes2.code, cancelledRes.code],
      });

      expect(result.deletedCodes).toEqual([cancelledRes.code, cancelledRes2.code]);
      expect(result.deletedCount).toBe(2);
      expect(repo.deleteByCodes).toHaveBeenCalledWith([cancelledRes.code, cancelledRes2.code]);
    });

    it("rejects deleting an active non-cancelled and non-paid-full reservation", async () => {
      const repo = createMockRepo([activeDpOnlyRes]);
      const useCase = new DeleteReservationsUseCase(repo);

      await expect(useCase.execute({ codes: [activeDpOnlyRes.code] })).rejects.toThrow(
        "Only cancelled or fully paid bookings can be deleted",
      );
      expect(repo.deleteByCodes).not.toHaveBeenCalled();
    });

    it("requires typing HAPUS when deleting a PAID_FULL reservation or mixed bulk batch", async () => {
      const repo = createMockRepo([cancelledRes, paidFullCompletedRes]);
      const useCase = new DeleteReservationsUseCase(repo);

      await expect(
        useCase.execute({ codes: [cancelledRes.code, paidFullCompletedRes.code] }),
      ).rejects.toThrow("Confirmation text 'HAPUS' is required to delete fully paid bookings");
      expect(repo.deleteByCodes).not.toHaveBeenCalled();

      await expect(
        useCase.execute({
          codes: [paidFullCompletedRes.code],
          confirmationText: "delete",
        }),
      ).rejects.toThrow("Confirmation text 'HAPUS' is required to delete fully paid bookings");

      const result = await useCase.execute({
        codes: [cancelledRes.code, paidFullCompletedRes.code],
        confirmationText: " hapus ",
      });

      expect(result.deletedCount).toBe(2);
      expect(repo.deleteByCodes).toHaveBeenCalledWith([
        cancelledRes.code,
        paidFullCompletedRes.code,
      ]);
    });

    it("throws when no matching reservations exist", async () => {
      const repo = createMockRepo([]);
      const useCase = new DeleteReservationsUseCase(repo);

      await expect(useCase.execute({ codes: ["GS-NONE-2026-0000"] })).rejects.toThrow(
        "No matching reservations found",
      );
      expect(repo.deleteByCodes).not.toHaveBeenCalled();
    });
  });
});

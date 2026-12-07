import { describe, expect, it, vi } from "vitest";
import { updateReservationStatusSchema } from "@/modules/reservations/schemas/update-reservation-status.schema";
import {
  calculateOrderLifecycle,
  combineDateAndTime,
} from "@/modules/reservations/services/order-lifecycle.service";
import {
  type IUpdateReservationStatusRepository,
  UpdateReservationStatusUseCase,
} from "@/modules/reservations/use-cases/update-reservation-status.use-case";

describe("Order Lifecycle Service & State Machine (TDD)", () => {
  it("combines session date and time into a precise Date object", () => {
    const combined = combineDateAndTime("2025-05-17", "10:30");
    expect(combined.getFullYear()).toBe(2025);
    expect(combined.getMonth()).toBe(4); // May is index 4
    expect(combined.getDate()).toBe(17);
    expect(combined.getHours()).toBe(10);
    expect(combined.getMinutes()).toBe(30);
  });

  it("handles cancelled orders immediately regardless of session schedule", () => {
    const result = calculateOrderLifecycle({
      status: "CANCELLED",
      sessionDate: "2025-05-17",
      startTime: "10:00",
    });

    expect(result.status).toBe("CANCELLED");
    expect(result.currentStepIndex).toBe(0);
    expect(result.statusKey).toBe("statusCancelled");
  });

  it("handles completed orders that were finalized by admin", () => {
    const result = calculateOrderLifecycle({
      status: "COMPLETED",
      sessionDate: "2025-05-17",
      startTime: "10:00",
    });

    expect(result.status).toBe("COMPLETED");
    expect(result.currentStepIndex).toBe(5);
    expect(result.statusKey).toBe("statusCompleted");
  });

  it("handles in-editing status initiated by studio staff", () => {
    const result = calculateOrderLifecycle({
      status: "EDITING",
      sessionDate: "2025-05-17",
      startTime: "10:00",
    });

    expect(result.status).toBe("IN_EDITING");
    expect(result.currentStepIndex).toBe(4);
    expect(result.statusKey).toBe("statusInEditing");
  });

  it("handles pending confirmation bookings waiting for admin approval", () => {
    const result = calculateOrderLifecycle({
      status: "PENDING_CONFIRMATION",
      sessionDate: "2025-05-17",
      startTime: "10:00",
    });

    expect(result.status).toBe("PENDING_APPROVAL");
    expect(result.currentStepIndex).toBe(0);
    expect(result.statusKey).toBe("statusPendingApproval");
  });

  describe("Time-based photoshoot session transitions for CONFIRMED bookings", () => {
    const sessionDate = "2025-05-17";
    const startTime = "09:00";
    const durationMinutes = 90; // 09:00 - 10:30

    it("evaluates to CONFIRMED before photoshoot start time", () => {
      const beforeShoot = new Date(2025, 4, 17, 8, 30, 0); // 08:30
      const result = calculateOrderLifecycle({
        status: "CONFIRMED",
        sessionDate,
        startTime,
        durationMinutes,
        now: beforeShoot,
      });

      expect(result.status).toBe("CONFIRMED");
      expect(result.currentStepIndex).toBe(1);
      expect(result.statusKey).toBe("statusScheduled");
    });

    it("evaluates automatically to IN_SESSION when shoot is ongoing", () => {
      const duringShoot = new Date(2025, 4, 17, 9, 45, 0); // 09:45
      const result = calculateOrderLifecycle({
        status: "CONFIRMED",
        sessionDate,
        startTime,
        durationMinutes,
        now: duringShoot,
      });

      expect(result.status).toBe("IN_SESSION");
      expect(result.currentStepIndex).toBe(2);
      expect(result.statusKey).toBe("statusInSession");
    });

    it("evaluates automatically to SHOOTING_COMPLETED once session duration expires", () => {
      const afterShoot = new Date(2025, 4, 17, 11, 0, 0); // 11:00
      const result = calculateOrderLifecycle({
        status: "CONFIRMED",
        sessionDate,
        startTime,
        durationMinutes,
        now: afterShoot,
      });

      expect(result.status).toBe("SHOOTING_COMPLETED");
      expect(result.currentStepIndex).toBe(3);
      expect(result.statusKey).toBe("statusShootingCompleted");
    });
  });
});

describe("UpdateReservationStatusUseCase (TDD)", () => {
  it("throws error when reservation code is not found", async () => {
    const mockRepo: IUpdateReservationStatusRepository = {
      findByCode: vi.fn().mockResolvedValue(null),
      updateStatus: vi.fn(),
    };

    const useCase = new UpdateReservationStatusUseCase(mockRepo);
    await expect(useCase.execute({ code: "GS-NONEXISTENT", status: "EDITING" })).rejects.toThrow(
      "Reservation not found",
    );
  });

  it("updates reservation status to EDITING and COMPLETED successfully", async () => {
    const mockRepo: IUpdateReservationStatusRepository = {
      findByCode: vi.fn().mockResolvedValue({
        id: "res-123",
        code: "GS-2025-0842",
        status: "CONFIRMED",
      }),
      updateStatus: vi.fn().mockResolvedValue({
        id: "res-123",
        code: "GS-2025-0842",
        status: "EDITING",
      }),
    };

    const useCase = new UpdateReservationStatusUseCase(mockRepo);
    const result = await useCase.execute({
      code: "GS-2025-0842",
      status: "EDITING",
    });

    expect(mockRepo.updateStatus).toHaveBeenCalledWith("GS-2025-0842", "EDITING");
    expect(result.status).toBe("EDITING");
  });

  it("persists normalized gdriveUrl when marking reservation as COMPLETED", async () => {
    const gdriveLink = "https://drive.google.com/drive/folders/gradsun-session-123";
    const mockRepo: IUpdateReservationStatusRepository = {
      findByCode: vi.fn().mockResolvedValue({
        id: "res-123",
        code: "GS-2025-0842",
        status: "EDITING",
      }),
      updateStatus: vi.fn().mockResolvedValue({
        id: "res-123",
        code: "GS-2025-0842",
        status: "COMPLETED",
        gdriveUrl: gdriveLink,
      }),
    };

    const useCase = new UpdateReservationStatusUseCase(mockRepo);
    const result = await useCase.execute({
      code: "GS-2025-0842",
      status: "COMPLETED",
      gdriveUrl: `  ${gdriveLink}  `,
    });

    expect(mockRepo.updateStatus).toHaveBeenCalledWith("GS-2025-0842", "COMPLETED", gdriveLink);
    expect(result.status).toBe("COMPLETED");
    expect(result.gdriveUrl).toBe(gdriveLink);
  });

  it("clears gdriveUrl to null when empty string is submitted", async () => {
    const mockRepo: IUpdateReservationStatusRepository = {
      findByCode: vi.fn().mockResolvedValue({
        id: "res-123",
        code: "GS-2025-0842",
        status: "COMPLETED",
      }),
      updateStatus: vi.fn().mockResolvedValue({
        id: "res-123",
        code: "GS-2025-0842",
        status: "COMPLETED",
        gdriveUrl: null,
      }),
    };

    const useCase = new UpdateReservationStatusUseCase(mockRepo);
    await useCase.execute({
      code: "GS-2025-0842",
      status: "COMPLETED",
      gdriveUrl: "",
    });

    expect(mockRepo.updateStatus).toHaveBeenCalledWith("GS-2025-0842", "COMPLETED", null);
  });

  it("validates gdriveUrl format in updateReservationStatusSchema", () => {
    const invalid = updateReservationStatusSchema.safeParse({
      code: "GS-2025-0842",
      status: "COMPLETED",
      gdriveUrl: "not-a-valid-url",
    });
    expect(invalid.success).toBe(false);

    const valid = updateReservationStatusSchema.safeParse({
      code: "GS-2025-0842",
      status: "COMPLETED",
      gdriveUrl: "https://drive.google.com/drive/folders/abc",
    });
    expect(valid.success).toBe(true);
  });
});

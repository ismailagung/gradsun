import type { BlackoutDate, StudioRoom } from "@prisma/client";
import { describe, expect, it, vi } from "vitest";
import type { IBlackoutDateRepository } from "@/modules/schedules/repositories/blackout-date.repository";
import type { IStudioRoomRepository } from "@/modules/schedules/repositories/studio-room.repository";
import type { CreateBlackoutDateInput } from "@/modules/schedules/schemas/blackout-date.schema";
import { CreateBlackoutDateUseCase } from "@/modules/schedules/use-cases/create-blackout-date.use-case";
import { DeleteBlackoutDateUseCase } from "@/modules/schedules/use-cases/delete-blackout-date.use-case";
import { GetBlackoutDatesUseCase } from "@/modules/schedules/use-cases/get-blackout-dates.use-case";
import { GetStudioRoomsUseCase } from "@/modules/schedules/use-cases/get-studio-rooms.use-case";
import { UnlockBlackoutDatesUseCase } from "@/modules/schedules/use-cases/unlock-blackout-dates.use-case";

describe("Schedules & Studios Domain Use Cases", () => {
  const mockStudioRoom: StudioRoom = {
    id: "room-uuid-1",
    name: "Studio Room A (Fine-Art)",
    description: "Equipped with vintage props and studio lighting.",
    capacity: 6,
    isActive: true,
    createdAt: new Date("2025-01-01T00:00:00Z"),
    updatedAt: new Date("2025-01-01T00:00:00Z"),
  };

  const mockBlackoutDate: BlackoutDate = {
    id: "blackout-uuid-1",
    studioRoomId: "room-uuid-1",
    startDate: new Date("2025-06-01T00:00:00Z"),
    endDate: new Date("2025-06-02T23:59:59Z"),
    reason: "Scheduled studio renovation and lighting maintenance.",
    createdAt: new Date("2025-01-01T00:00:00Z"),
    updatedAt: new Date("2025-01-01T00:00:00Z"),
  };

  const createMockStudioRoomRepository = (
    overrides: Partial<IStudioRoomRepository> = {},
  ): IStudioRoomRepository => ({
    findActiveRooms: vi.fn().mockResolvedValue([mockStudioRoom]),
    findAll: vi.fn().mockResolvedValue([mockStudioRoom]),
    findById: vi.fn().mockResolvedValue(mockStudioRoom),
    create: vi.fn().mockResolvedValue(mockStudioRoom),
    ...overrides,
  });

  const createMockBlackoutDateRepository = (
    overrides: Partial<IBlackoutDateRepository> = {},
  ): IBlackoutDateRepository => ({
    create: vi.fn().mockResolvedValue(mockBlackoutDate),
    findAll: vi.fn().mockResolvedValue([mockBlackoutDate]),
    findById: vi.fn().mockResolvedValue(mockBlackoutDate),
    delete: vi.fn().mockResolvedValue(undefined),
    findOverlapping: vi.fn().mockResolvedValue([]),
    findByRoomId: vi.fn().mockResolvedValue([mockBlackoutDate]),
    ...overrides,
  });

  describe("GetStudioRoomsUseCase", () => {
    it("returns active studio rooms with capacity and details", async () => {
      const repository = createMockStudioRoomRepository();
      const useCase = new GetStudioRoomsUseCase(repository);

      const result = await useCase.execute();

      expect(result).toEqual([mockStudioRoom]);
      expect(repository.findActiveRooms).toHaveBeenCalledTimes(1);
    });

    it("returns empty array when no studio rooms are active", async () => {
      const repository = createMockStudioRoomRepository({
        findActiveRooms: vi.fn().mockResolvedValue([]),
      });
      const useCase = new GetStudioRoomsUseCase(repository);

      const result = await useCase.execute();

      expect(result).toEqual([]);
    });
  });

  describe("CreateBlackoutDateUseCase", () => {
    const validInput: CreateBlackoutDateInput = {
      studioRoomId: "room-uuid-1",
      startDate: new Date("2025-06-01T00:00:00Z"),
      endDate: new Date("2025-06-02T23:59:59Z"),
      reason: "Scheduled studio renovation and lighting maintenance.",
    };

    it("successfully creates a blackout date with valid room and date range", async () => {
      const repository = createMockBlackoutDateRepository();
      const useCase = new CreateBlackoutDateUseCase(repository);

      const result = await useCase.execute(validInput);

      expect(result).toEqual(mockBlackoutDate);
      expect(repository.create).toHaveBeenCalledWith({
        reason: validInput.reason,
        startDate: validInput.startDate,
        endDate: validInput.endDate,
        studioRoom: {
          connect: { id: "room-uuid-1" },
        },
      });
    });

    it("supports studio-wide blackout date without room id", async () => {
      const studioWideInput: CreateBlackoutDateInput = {
        studioRoomId: null,
        startDate: new Date("2025-12-25T00:00:00Z"),
        endDate: new Date("2025-12-25T23:59:59Z"),
        reason: "Studio closed for public holiday.",
      };

      const studioWideBlackout: BlackoutDate = {
        ...mockBlackoutDate,
        studioRoomId: null,
        reason: "Studio closed for public holiday.",
      };

      const repository = createMockBlackoutDateRepository({
        create: vi.fn().mockResolvedValue(studioWideBlackout),
      });
      const useCase = new CreateBlackoutDateUseCase(repository);

      const result = await useCase.execute(studioWideInput);

      expect(result.studioRoomId).toBeNull();
      expect(repository.create).toHaveBeenCalledWith({
        reason: studioWideInput.reason,
        startDate: studioWideInput.startDate,
        endDate: studioWideInput.endDate,
        studioRoom: undefined,
      });
    });

    it("rejects blackout date creation when endDate is before startDate", async () => {
      const repository = createMockBlackoutDateRepository();
      const useCase = new CreateBlackoutDateUseCase(repository);

      const invalidInput: CreateBlackoutDateInput = {
        studioRoomId: "room-uuid-1",
        startDate: new Date("2025-06-10T00:00:00Z"),
        endDate: new Date("2025-06-05T00:00:00Z"),
        reason: "Invalid date range.",
      };

      await expect(useCase.execute(invalidInput)).rejects.toThrow(
        "End date cannot be earlier than start date",
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it("rejects blackout date creation when reason is empty", async () => {
      const repository = createMockBlackoutDateRepository();
      const useCase = new CreateBlackoutDateUseCase(repository);

      const emptyReasonInput: CreateBlackoutDateInput = {
        ...validInput,
        reason: "   ",
      };

      await expect(useCase.execute(emptyReasonInput)).rejects.toThrow(
        "Reason is required for blackout dates",
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });

  describe("GetBlackoutDatesUseCase", () => {
    it("returns serialized blackout date records sorted by startDate", async () => {
      const repository = createMockBlackoutDateRepository();
      const useCase = new GetBlackoutDatesUseCase(repository);

      const result = await useCase.execute();

      expect(repository.findAll).toHaveBeenCalledTimes(1);
      expect(result).toEqual([
        {
          id: "blackout-uuid-1",
          startDate: "2025-06-01",
          endDate: "2025-06-02",
          reason: "Scheduled studio renovation and lighting maintenance.",
        },
      ]);
    });
  });

  describe("DeleteBlackoutDateUseCase", () => {
    it("deletes an existing blackout date by id", async () => {
      const repository = createMockBlackoutDateRepository();
      const useCase = new DeleteBlackoutDateUseCase(repository);

      await useCase.execute({ id: "blackout-uuid-1" });

      expect(repository.findById).toHaveBeenCalledWith("blackout-uuid-1");
      expect(repository.delete).toHaveBeenCalledWith("blackout-uuid-1");
    });

    it("throws an error when deleting a non-existent blackout date", async () => {
      const repository = createMockBlackoutDateRepository({
        findById: vi.fn().mockResolvedValue(null),
      });
      const useCase = new DeleteBlackoutDateUseCase(repository);

      await expect(useCase.execute({ id: "missing-id" })).rejects.toThrow(
        "Blackout date not found",
      );
      expect(repository.delete).not.toHaveBeenCalled();
    });
  });

  describe("UnlockBlackoutDatesUseCase", () => {
    it("splits an existing blackout range when unlocking selected middle dates and preserves reason", async () => {
      const decBlackout: BlackoutDate = {
        id: "blk-dec",
        studioRoomId: null,
        startDate: new Date("2026-12-13T00:00:00.000Z"),
        endDate: new Date("2026-12-19T00:00:00.000Z"),
        reason: "Annual Studio Leave",
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      const split1: BlackoutDate = {
        ...decBlackout,
        id: "blk-dec-1",
        startDate: new Date("2026-12-13T00:00:00.000Z"),
        endDate: new Date("2026-12-14T00:00:00.000Z"),
      };
      const split2: BlackoutDate = {
        ...decBlackout,
        id: "blk-dec-2",
        startDate: new Date("2026-12-16T00:00:00.000Z"),
        endDate: new Date("2026-12-19T00:00:00.000Z"),
      };

      const findAllMock = vi
        .fn()
        .mockResolvedValueOnce([decBlackout])
        .mockResolvedValueOnce([split1, split2]);

      const repository = createMockBlackoutDateRepository({
        findAll: findAllMock,
      });
      const useCase = new UnlockBlackoutDatesUseCase(repository);

      const updated = await useCase.execute({ dates: ["2026-12-15"] });

      expect(repository.delete).toHaveBeenCalledWith("blk-dec");
      expect(repository.create).toHaveBeenCalledTimes(2);
      expect(updated).toEqual([
        {
          id: "blk-dec-1",
          startDate: "2026-12-13",
          endDate: "2026-12-14",
          reason: "Annual Studio Leave",
        },
        {
          id: "blk-dec-2",
          startDate: "2026-12-16",
          endDate: "2026-12-19",
          reason: "Annual Studio Leave",
        },
      ]);
    });

    it("deletes the blackout record completely when all its dates are unlocked", async () => {
      const decBlackout: BlackoutDate = {
        id: "blk-dec",
        studioRoomId: null,
        startDate: new Date("2026-12-13T00:00:00.000Z"),
        endDate: new Date("2026-12-14T00:00:00.000Z"),
        reason: "Short Break",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const findAllMock = vi.fn().mockResolvedValueOnce([decBlackout]).mockResolvedValueOnce([]);
      const repository = createMockBlackoutDateRepository({ findAll: findAllMock });
      const useCase = new UnlockBlackoutDatesUseCase(repository);

      const updated = await useCase.execute({ dates: ["2026-12-13", "2026-12-14"] });

      expect(repository.delete).toHaveBeenCalledWith("blk-dec");
      expect(repository.create).not.toHaveBeenCalled();
      expect(updated).toEqual([]);
    });
  });

  describe("Blackout Dates Storefront & Admin Settings Wiring", () => {
    it("locks blackout dates in storefront booking flow and manages them in admin settings", async () => {
      const fs = await import("node:fs");
      const path = await import("node:path");
      const packagesPageSource = fs.readFileSync(
        path.join(process.cwd(), "src/app/packages/page.tsx"),
        "utf-8",
      );
      const bookingFlowSource = fs.readFileSync(
        path.join(process.cwd(), "src/modules/reservations/components/packages-booking-flow.tsx"),
        "utf-8",
      );
      const calendarPageSource = fs.readFileSync(
        path.join(process.cwd(), "src/app/admin/calendar/page.tsx"),
        "utf-8",
      );
      const calendarManagerSource = fs.readFileSync(
        path.join(process.cwd(), "src/modules/schedules/components/admin-calendar-manager.tsx"),
        "utf-8",
      );

      expect(packagesPageSource).toContain("GetBlackoutDatesUseCase");
      expect(packagesPageSource).toContain("blackoutDates");
      expect(bookingFlowSource).toContain("isDateBlackedOut");
      expect(bookingFlowSource).toContain("blackoutDateNotice");
      expect(bookingFlowSource).not.toContain("return d < today || isDateBlackedOut");
      expect(calendarPageSource).toContain("GetBlackoutDatesUseCase");
      expect(calendarManagerSource).toContain("createBlackoutDateAction");
      expect(calendarManagerSource).toContain("deleteBlackoutDateAction");
    });
  });
});

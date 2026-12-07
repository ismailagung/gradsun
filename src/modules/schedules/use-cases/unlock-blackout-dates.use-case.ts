import type { IBlackoutDateRepository } from "../repositories/blackout-date.repository";
import type { UnlockBlackoutDatesInput } from "../schemas/unlock-blackout-dates.schema";
import { subtractDatesFromRange } from "../services/admin-calendar.service";
import type { BlackoutDateRecord } from "./get-blackout-dates.use-case";

/** Unlocks one or more YYYY-MM-DD dates by splitting or deleting overlapping blackout records. */
export class UnlockBlackoutDatesUseCase {
  constructor(private readonly repository: IBlackoutDateRepository) {}

  async execute(input: UnlockBlackoutDatesInput): Promise<BlackoutDateRecord[]> {
    const unlockSet = new Set(input.dates);
    const existingRecords = await this.repository.findAll();

    for (const record of existingRecords) {
      const recStart = record.startDate.toISOString().slice(0, 10);
      const recEnd = record.endDate.toISOString().slice(0, 10);

      const isAffected = input.dates.some((d) => recStart <= d && d <= recEnd);
      if (!isAffected) continue;

      const remainingRanges = subtractDatesFromRange(recStart, recEnd, unlockSet);
      await this.repository.delete(record.id);

      for (const range of remainingRanges) {
        await this.repository.create({
          reason: record.reason,
          startDate: new Date(`${range.startDate}T00:00:00.000Z`),
          endDate: new Date(`${range.endDate}T00:00:00.000Z`),
          studioRoom: record.studioRoomId
            ? {
                connect: { id: record.studioRoomId },
              }
            : undefined,
        });
      }
    }

    const updated = await this.repository.findAll();
    return updated.map((item) => ({
      id: item.id,
      startDate: item.startDate.toISOString().slice(0, 10),
      endDate: item.endDate.toISOString().slice(0, 10),
      reason: item.reason,
    }));
  }
}

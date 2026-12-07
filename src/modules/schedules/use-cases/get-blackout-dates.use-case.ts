import type { IBlackoutDateRepository } from "../repositories/blackout-date.repository";

export interface BlackoutDateRecord {
  id: string;
  startDate: string;
  endDate: string;
  reason: string;
}

/** Retrieves all configured blackout dates formatted as YYYY-MM-DD windows. */
export class GetBlackoutDatesUseCase {
  constructor(private readonly repository: IBlackoutDateRepository) {}

  async execute(): Promise<BlackoutDateRecord[]> {
    const records = await this.repository.findAll();
    return records.map((item) => ({
      id: item.id,
      startDate: item.startDate.toISOString().slice(0, 10),
      endDate: item.endDate.toISOString().slice(0, 10),
      reason: item.reason,
    }));
  }
}

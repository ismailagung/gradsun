import type { IReservationRepository } from "../repositories/reservation.repository";
import type { GetOccupiedSlotsInput } from "../schemas/get-occupied-slots.schema";

export interface OccupiedSlot {
  startTime: string;
  endTime: string;
  status: string;
}

export class GetOccupiedSlotsUseCase {
  constructor(private readonly repository: IReservationRepository) {}

  async execute(input: GetOccupiedSlotsInput): Promise<OccupiedSlot[]> {
    const sessionDateObj = new Date(`${input.date}T00:00:00.000Z`);
    const sessions = await this.repository.findConfirmedSessions(
      input.studioRoomId ?? null,
      sessionDateObj,
    );

    return sessions.map((s) => ({
      startTime: s.startTime,
      endTime: s.endTime,
      status: s.status ?? "PENDING_CONFIRMATION",
    }));
  }
}

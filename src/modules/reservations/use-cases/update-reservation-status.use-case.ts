import type { UpdateReservationStatusInput } from "../schemas/update-reservation-status.schema";

export interface IUpdateReservationStatusRepository {
  findByCode(code: string): Promise<{
    id: string;
    code: string;
    status: string;
  } | null>;
  updateStatus(
    code: string,
    status: string,
    gdriveUrl?: string | null,
  ): Promise<{
    id: string;
    code: string;
    status: string;
    gdriveUrl?: string | null;
  }>;
}

export class UpdateReservationStatusUseCase {
  constructor(private readonly repository: IUpdateReservationStatusRepository) {}

  async execute(input: UpdateReservationStatusInput) {
    const booking = await this.repository.findByCode(input.code);
    if (!booking) {
      throw new Error("Reservation not found");
    }

    if (booking.status === "CANCELLED" && input.status !== "CONFIRMED") {
      throw new Error("Cannot update status of a cancelled reservation");
    }

    if (input.gdriveUrl !== undefined) {
      const trimmed = input.gdriveUrl.trim();
      const normalizedUrl = trimmed === "" ? null : trimmed;
      return this.repository.updateStatus(input.code, input.status, normalizedUrl);
    }

    return this.repository.updateStatus(input.code, input.status);
  }
}

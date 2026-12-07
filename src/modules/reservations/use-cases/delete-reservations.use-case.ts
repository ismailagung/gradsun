import type { DeleteReservationsInput } from "../schemas/delete-reservations.schema";
import {
  isBookingDeletionAllowed,
  matchesDeleteConfirmationKeyword,
  requiresDeleteConfirmationKeyword,
} from "../services/booking-deletion.service";

export interface DeletableReservationRecord {
  id: string;
  code: string;
  status: string;
  paymentStatus: string;
}

export interface IDeleteReservationsRepository {
  findByCodes(codes: string[]): Promise<DeletableReservationRecord[]>;
  deleteByCodes(codes: string[]): Promise<number>;
}

export interface DeleteReservationsResult {
  deletedCodes: string[];
  deletedCount: number;
}

/**
 * Permanently deletes cancelled or fully paid booking history records.
 * Requires typing `HAPUS` whenever at least one fully paid (`PAID_FULL`) booking is included.
 */
export class DeleteReservationsUseCase {
  constructor(private readonly repository: IDeleteReservationsRepository) {}

  async execute(input: DeleteReservationsInput): Promise<DeleteReservationsResult> {
    const uniqueCodes = [...new Set(input.codes.map((c) => c.trim()).filter(Boolean))];
    if (uniqueCodes.length === 0) {
      throw new Error("Select at least one booking");
    }

    const found = await this.repository.findByCodes(uniqueCodes);
    if (found.length === 0) {
      throw new Error("No matching reservations found");
    }

    const hasIneligible = found.some(
      (record) => !isBookingDeletionAllowed(record.status, record.paymentStatus),
    );
    if (hasIneligible) {
      throw new Error("Only cancelled or fully paid bookings can be deleted");
    }

    if (
      requiresDeleteConfirmationKeyword(found) &&
      !matchesDeleteConfirmationKeyword(input.confirmationText)
    ) {
      throw new Error("Confirmation text 'HAPUS' is required to delete fully paid bookings");
    }

    const codesToDelete = found.map((record) => record.code);
    const deletedCount = await this.repository.deleteByCodes(codesToDelete);

    return {
      deletedCodes: codesToDelete,
      deletedCount,
    };
  }
}

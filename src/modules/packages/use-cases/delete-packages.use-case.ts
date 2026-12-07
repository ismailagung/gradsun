import { matchesDeleteConfirmationKeyword } from "@/common/utils/delete-confirmation";
import type { DeletePackagesInput } from "../schemas/delete-packages.schema";

export interface IDeletePackagesRepository {
  countReservationsByPackageIds(ids: string[]): Promise<number>;
  deleteByIds(ids: string[]): Promise<number>;
}

export interface DeletePackagesResult {
  deletedIds: string[];
  deletedCount: number;
}

/**
 * Permanently deletes one or more master packages after confirming `HAPUS`.
 * Guards against deleting packages still referenced by existing reservations.
 */
export class DeletePackagesUseCase {
  constructor(private readonly repository: IDeletePackagesRepository) {}

  async execute(input: DeletePackagesInput): Promise<DeletePackagesResult> {
    const uniqueIds = [...new Set(input.ids.map((id) => id.trim()).filter(Boolean))];
    if (uniqueIds.length === 0) {
      throw new Error("Select at least one package");
    }

    if (!matchesDeleteConfirmationKeyword(input.confirmationText)) {
      throw new Error("Confirmation text 'HAPUS' is required");
    }

    const linkedReservations = await this.repository.countReservationsByPackageIds(uniqueIds);
    if (linkedReservations > 0) {
      throw new Error(
        "Cannot delete package(s) linked to existing reservations. Remove or archive them instead.",
      );
    }

    const deletedCount = await this.repository.deleteByIds(uniqueIds);
    return {
      deletedIds: uniqueIds,
      deletedCount,
    };
  }
}

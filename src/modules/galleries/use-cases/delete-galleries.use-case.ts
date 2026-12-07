import { matchesDeleteConfirmationKeyword } from "@/common/utils/delete-confirmation";
import type { DeleteGalleriesInput } from "../schemas/delete-galleries.schema";

export interface IDeleteGalleriesRepository {
  deleteByIds(ids: string[]): Promise<number>;
}

export interface DeleteGalleriesResult {
  deletedIds: string[];
  deletedCount: number;
}

/**
 * Permanently deletes one or more client proofing galleries after confirming `HAPUS`.
 */
export class DeleteGalleriesUseCase {
  constructor(private readonly repository: IDeleteGalleriesRepository) {}

  async execute(input: DeleteGalleriesInput): Promise<DeleteGalleriesResult> {
    const uniqueIds = [...new Set(input.ids.map((id) => id.trim()).filter(Boolean))];
    if (uniqueIds.length === 0) {
      throw new Error("Select at least one gallery");
    }

    if (!matchesDeleteConfirmationKeyword(input.confirmationText)) {
      throw new Error("Confirmation text 'HAPUS' is required");
    }

    const deletedCount = await this.repository.deleteByIds(uniqueIds);
    return {
      deletedIds: uniqueIds,
      deletedCount,
    };
  }
}

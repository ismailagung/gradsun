import { matchesDeleteConfirmationKeyword } from "@/common/utils/delete-confirmation";
import type { DeleteCustomersInput } from "../schemas/delete-customers.schema";

export interface IDeleteCustomersRepository {
  deleteCustomersByIds(customerIds: string[]): Promise<number>;
}

export interface DeleteCustomersResult {
  deletedCustomerIds: string[];
  deletedReservationsCount: number;
}

/**
 * Permanently removes selected customers and their reservation history.
 * Always enforces typing `HAPUS` before executing deletion.
 */
export class DeleteCustomersUseCase {
  constructor(private readonly repository: IDeleteCustomersRepository) {}

  async execute(input: DeleteCustomersInput): Promise<DeleteCustomersResult> {
    const uniqueIds = [...new Set(input.customerIds.map((id) => id.trim()).filter(Boolean))];
    if (uniqueIds.length === 0) {
      throw new Error("Select at least one customer");
    }

    if (!matchesDeleteConfirmationKeyword(input.confirmationText)) {
      throw new Error("Confirmation text 'HAPUS' is required");
    }

    const deletedReservationsCount = await this.repository.deleteCustomersByIds(uniqueIds);
    return {
      deletedCustomerIds: uniqueIds,
      deletedReservationsCount,
    };
  }
}

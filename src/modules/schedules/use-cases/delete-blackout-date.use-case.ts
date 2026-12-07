import type { IBlackoutDateRepository } from "../repositories/blackout-date.repository";
import type { DeleteBlackoutDateInput } from "../schemas/delete-blackout-date.schema";

/** Removes an existing blackout date range after verifying it exists. */
export class DeleteBlackoutDateUseCase {
  constructor(private readonly repository: IBlackoutDateRepository) {}

  async execute(input: DeleteBlackoutDateInput): Promise<void> {
    const existing = await this.repository.findById(input.id);
    if (!existing) {
      throw new Error("Blackout date not found");
    }
    await this.repository.delete(input.id);
  }
}

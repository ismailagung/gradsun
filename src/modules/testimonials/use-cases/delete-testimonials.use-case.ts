import { matchesDeleteConfirmationKeyword } from "@/common/utils/delete-confirmation";
import type { ITestimonialRepository } from "../repositories/testimonial.repository";
import {
  type DeleteTestimonialsInput,
  deleteTestimonialsSchema,
} from "../schemas/moderate-testimonial.schema";
import { requiresTestimonialDeleteKeyword } from "../services/testimonial-moderation.service";

export interface DeleteTestimonialsResult {
  deletedIds: string[];
  deletedCount: number;
}

/**
 * Rejects pending submissions or permanently removes approved testimonials.
 * Deleting approved testimonials requires typing the `HAPUS` confirmation keyword.
 */
export class DeleteTestimonialsUseCase {
  constructor(private readonly repository: ITestimonialRepository) {}

  async execute(input: DeleteTestimonialsInput): Promise<DeleteTestimonialsResult> {
    const validated = deleteTestimonialsSchema.parse(input);
    const uniqueIds = [...new Set(validated.ids)];

    const found = await this.repository.findByIds(uniqueIds);
    if (found.length === 0) {
      throw new Error("No matching testimonials found");
    }

    if (
      requiresTestimonialDeleteKeyword(found) &&
      !matchesDeleteConfirmationKeyword(validated.confirmationText)
    ) {
      throw new Error("Confirmation text 'HAPUS' is required to delete approved testimonials");
    }

    const idsToDelete = found.map((record) => record.id);
    const deletedCount = await this.repository.deleteByIds(idsToDelete);

    return {
      deletedIds: idsToDelete,
      deletedCount,
    };
  }
}

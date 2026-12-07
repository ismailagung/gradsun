import type {
  ITestimonialRepository,
  TestimonialRecord,
} from "../repositories/testimonial.repository";
import {
  type SubmitTestimonialInput,
  submitTestimonialSchema,
} from "../schemas/submit-testimonial.schema";

/**
 * Validates and persists a visitor testimonial into the pending moderation queue.
 */
export class SubmitTestimonialUseCase {
  constructor(private readonly repository: ITestimonialRepository) {}

  async execute(input: SubmitTestimonialInput): Promise<TestimonialRecord> {
    if (input.website && input.website.trim().length > 0) {
      throw new Error("Spam submission detected");
    }

    const validated = submitTestimonialSchema.parse(input);
    return this.repository.createPending({
      authorName: validated.authorName,
      university: validated.university,
      comment: validated.comment,
    });
  }
}

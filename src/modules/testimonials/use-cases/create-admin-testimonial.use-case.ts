import type {
  ITestimonialRepository,
  TestimonialRecord,
} from "../repositories/testimonial.repository";
import {
  type CreateAdminTestimonialInput,
  createAdminTestimonialSchema,
} from "../schemas/create-admin-testimonial.schema";

/**
 * Allows studio admins to manually record a client testimonial directly from the moderation portal.
 */
export class CreateAdminTestimonialUseCase {
  constructor(private readonly repository: ITestimonialRepository) {}

  async execute(input: CreateAdminTestimonialInput): Promise<TestimonialRecord> {
    const validated = createAdminTestimonialSchema.parse(input);
    return this.repository.createByAdmin({
      authorName: validated.authorName,
      university: validated.university,
      comment: validated.comment,
      publishImmediately: validated.publishImmediately,
    });
  }
}

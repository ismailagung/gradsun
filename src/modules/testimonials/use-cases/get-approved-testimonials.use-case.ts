import type {
  ITestimonialRepository,
  TestimonialRecord,
} from "../repositories/testimonial.repository";

/**
 * Retrieves approved testimonials ordered for public homepage presentation.
 */
export class GetApprovedTestimonialsUseCase {
  constructor(private readonly repository: ITestimonialRepository) {}

  async execute(): Promise<TestimonialRecord[]> {
    return this.repository.findApproved();
  }
}

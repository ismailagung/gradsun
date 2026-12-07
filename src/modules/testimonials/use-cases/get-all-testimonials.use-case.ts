import type {
  ITestimonialRepository,
  TestimonialRecord,
} from "../repositories/testimonial.repository";

/**
 * Retrieves all client testimonials (both pending review and approved) for admin moderation.
 */
export class GetAllTestimonialsUseCase {
  constructor(private readonly repository: ITestimonialRepository) {}

  async execute(): Promise<TestimonialRecord[]> {
    return this.repository.findAll();
  }
}

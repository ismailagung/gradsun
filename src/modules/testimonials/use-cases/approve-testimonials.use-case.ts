import type { ITestimonialRepository } from "../repositories/testimonial.repository";
import {
  type ApproveTestimonialsInput,
  approveTestimonialsSchema,
} from "../schemas/moderate-testimonial.schema";

export interface ApproveTestimonialsResult {
  approvedIds: string[];
  approvedCount: number;
}

/**
 * Approves one or more pending testimonials so they appear on the public homepage.
 */
export class ApproveTestimonialsUseCase {
  constructor(private readonly repository: ITestimonialRepository) {}

  async execute(input: ApproveTestimonialsInput): Promise<ApproveTestimonialsResult> {
    const validated = approveTestimonialsSchema.parse(input);
    const uniqueIds = [...new Set(validated.ids)];

    const found = await this.repository.findByIds(uniqueIds);
    if (found.length === 0) {
      throw new Error("No matching testimonials found");
    }

    const idsToApprove = found.map((record) => record.id);
    const approvedCount = await this.repository.approveByIds(idsToApprove);

    return {
      approvedIds: idsToApprove,
      approvedCount,
    };
  }
}

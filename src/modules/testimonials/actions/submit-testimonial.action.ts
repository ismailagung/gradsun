"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { TestimonialRepository } from "../repositories/testimonial.repository";
import { submitTestimonialSchema } from "../schemas/submit-testimonial.schema";
import { SubmitTestimonialUseCase } from "../use-cases/submit-testimonial.use-case";

const actionClient = createSafeActionClient();

export const submitTestimonialAction = actionClient
  .schema(submitTestimonialSchema)
  .action(async ({ parsedInput }) => {
    const repository = new TestimonialRepository();
    const useCase = new SubmitTestimonialUseCase(repository);
    const created = await useCase.execute(parsedInput);

    revalidatePath("/admin/content/testimonials");

    return {
      id: created.id,
      status: created.status,
    };
  });

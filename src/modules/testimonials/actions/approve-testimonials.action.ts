"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { TestimonialRepository } from "../repositories/testimonial.repository";
import { approveTestimonialsSchema } from "../schemas/moderate-testimonial.schema";
import { ApproveTestimonialsUseCase } from "../use-cases/approve-testimonials.use-case";

const actionClient = createSafeActionClient();

export const approveTestimonialsAction = actionClient
  .schema(approveTestimonialsSchema)
  .action(async ({ parsedInput }) => {
    const repository = new TestimonialRepository();
    const useCase = new ApproveTestimonialsUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidatePath("/");
    revalidatePath("/admin/content/testimonials");

    return result;
  });

"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { TestimonialRepository } from "../repositories/testimonial.repository";
import { deleteTestimonialsSchema } from "../schemas/moderate-testimonial.schema";
import { DeleteTestimonialsUseCase } from "../use-cases/delete-testimonials.use-case";

const actionClient = createSafeActionClient();

export const deleteTestimonialsAction = actionClient
  .schema(deleteTestimonialsSchema)
  .action(async ({ parsedInput }) => {
    const repository = new TestimonialRepository();
    const useCase = new DeleteTestimonialsUseCase(repository);
    const result = await useCase.execute(parsedInput);

    revalidatePath("/");
    revalidatePath("/admin/content/testimonials");

    return result;
  });

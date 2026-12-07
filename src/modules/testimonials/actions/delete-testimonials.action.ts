"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { CACHE_TAGS } from "@/common/lib/server-cache";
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

    revalidateTag(CACHE_TAGS.testimonials);
    revalidatePath("/");
    revalidatePath("/admin/content/testimonials");

    return result;
  });

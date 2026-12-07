"use server";

import { revalidatePath } from "next/cache";
import { createSafeActionClient } from "next-safe-action";
import { TestimonialRepository } from "../repositories/testimonial.repository";
import { createAdminTestimonialSchema } from "../schemas/create-admin-testimonial.schema";
import { CreateAdminTestimonialUseCase } from "../use-cases/create-admin-testimonial.use-case";

const actionClient = createSafeActionClient();

export const createAdminTestimonialAction = actionClient
  .schema(createAdminTestimonialSchema)
  .action(async ({ parsedInput }) => {
    const repository = new TestimonialRepository();
    const useCase = new CreateAdminTestimonialUseCase(repository);
    const created = await useCase.execute(parsedInput);

    revalidatePath("/");
    revalidatePath("/admin/content/testimonials");

    return created;
  });

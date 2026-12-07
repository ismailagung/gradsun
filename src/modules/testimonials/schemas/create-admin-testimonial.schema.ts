import { z } from "zod";
import { submitTestimonialSchema } from "./submit-testimonial.schema";

export const createAdminTestimonialSchema = submitTestimonialSchema
  .pick({
    authorName: true,
    university: true,
    comment: true,
  })
  .extend({
    publishImmediately: z.boolean().default(true),
  });

export type CreateAdminTestimonialInput = z.infer<typeof createAdminTestimonialSchema>;
